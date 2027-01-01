import { useRef, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { DetectiveAvatar } from "./DetectiveAvatar";
import { getBiomeAt, getTerrainHeight } from "../world/terrain";
import { useGameStore } from "../../state/useGameStore";
import { useTutorialStore } from "../../state/useTutorialStore";
import { useWorldUi } from "../../state/useWorldUi";
import { clearBoom, resolveCollisions } from "../world/layout";
import { PLAYER_START, type Circle } from "../world/sites";

const WALK_SPEED = 5.4;
const WORLD_RADIUS = 44;

/**
 * Smooth third-person storybook detective controller:
 * - Camera-relative WASD / Arrow keys (initial yaw = Math.PI faces Oliver & Research Centre)
 * - Mouse / touch drag orbits the camera yaw
 * - Follows rolling terrain height cleanly & checks obstacle collisions
 * - Zero React re-renders per frame (positions live in refs)
 */
export function PlayerController({
  playerPosRef,
  obstacles = [],
  viewBlockers = [],
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  obstacles?: Circle[];
  viewBlockers?: Circle[];
}) {
  const { camera, gl } = useThree();
  const groupRef = useRef<THREE.Group>(null);
  const speedRef = useRef(0);
  // Math.PI faces north (-Z), looking straight at Oliver (0,0,5) and the Research Centre (0,0,0)
  const yaw = useRef(Math.PI);
  const facingYaw = useRef(Math.PI);
  const keys = useRef<Record<string, boolean>>({});
  const dragging = useRef(false);
  const lastX = useRef(0);
  const lastBiome = useRef(useGameStore.getState().currentHabitat);

  //Reusable scratch vectors to keep useFrame allocation-free
  const forwardVec = useRef(new THREE.Vector3());
  const rightVec = useRef(new THREE.Vector3());
  const moveVec = useRef(new THREE.Vector3());
  const camTargetVec = useRef(new THREE.Vector3());

  useEffect(() => {
    // Place camera cleanly behind detective on first frame
    const p = playerPosRef.current;
    p.y = getTerrainHeight(p.x, p.z);
    camera.position.set(p.x, p.y + 4.2, p.z + 6.8);
    camera.lookAt(p.x, p.y + 1.2, p.z - 2);

    const down = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      if ((e.target as HTMLElement | null)?.isContentEditable) return;
      // Browser shortcuts never deliver a keyup on macOS, which left keys stuck.
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const key = e.key.toLowerCase();
      const exploring = useGameStore.getState().scene.kind === "sanctuary";
      if (exploring && key.startsWith("arrow")) e.preventDefault();
      keys.current[key] = true;
      if (exploring && /^(w|a|s|d|arrow.*)$/.test(key)) useTutorialStore.getState().mark("move");
    };
    const up = (e: KeyboardEvent) => {
      keys.current[e.key.toLowerCase()] = false;
    };
    const blur = () => {
      keys.current = {};
      dragging.current = false;
    };

    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);

    const el = gl.domElement;
    const pd = (e: PointerEvent) => {
      if (e.button !== 0 || useGameStore.getState().scene.kind !== "sanctuary") return;
      dragging.current = true;
      lastX.current = e.clientX;
    };
    const pu = () => {
      dragging.current = false;
    };
    const pm = (e: PointerEvent) => {
      if (!dragging.current) return;
      const dx = e.clientX - lastX.current;
      lastX.current = e.clientX;
      yaw.current -= dx * 0.0055;
      if (Math.abs(dx) > 2) useTutorialStore.getState().mark("look");
    };

    el.addEventListener("pointerdown", pd);
    window.addEventListener("pointerup", pu);
    window.addEventListener("pointercancel", pu);
    window.addEventListener("pointermove", pm);

    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
      el.removeEventListener("pointerdown", pd);
      window.removeEventListener("pointerup", pu);
      window.removeEventListener("pointercancel", pu);
      window.removeEventListener("pointermove", pm);
    };
  }, [camera, gl, playerPosRef]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const p = playerPosRef.current;
    const isModalOpen =
      useGameStore.getState().scene.kind !== "sanctuary" || useWorldUi.getState().panelOpen;

    // Camera forward and screen-right vectors in XZ
    forwardVec.current.set(Math.sin(yaw.current), 0, Math.cos(yaw.current));
    rightVec.current.set(-Math.cos(yaw.current), 0, Math.sin(yaw.current));

    moveVec.current.set(0, 0, 0);
    if (!isModalOpen) {
      if (keys.current["w"] || keys.current["arrowup"]) moveVec.current.add(forwardVec.current);
      if (keys.current["s"] || keys.current["arrowdown"]) moveVec.current.sub(forwardVec.current);
      if (keys.current["a"] || keys.current["arrowleft"]) moveVec.current.sub(rightVec.current);
      if (keys.current["d"] || keys.current["arrowright"]) moveVec.current.add(rightVec.current);
    }

    if (moveVec.current.lengthSq() > 0) {
      moveVec.current.normalize();
      const targetAngle = Math.atan2(moveVec.current.x, moveVec.current.z);
      let diff = targetAngle - facingYaw.current;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      facingYaw.current += diff * Math.min(1, dt * 12);

      const step = WALK_SPEED * dt;
      const nextX = p.x + moveVec.current.x * step;
      const nextZ = p.z + moveVec.current.z * step;
      const [x, z] = resolveCollisions(nextX, nextZ, obstacles);
      const moved = Math.hypot(x - p.x, z - p.z);
      if (Math.hypot(x, z) < WORLD_RADIUS) {
        p.x = x;
        p.z = z;
      }
      // Only swing the legs if the detective is really getting somewhere.
      const target = moved > step * 0.25 ? 1 : 0;
      speedRef.current += (target - speedRef.current) * Math.min(1, dt * 10);
    } else {
      speedRef.current *= Math.exp(-10 * dt);
    }

    p.y = getTerrainHeight(p.x, p.z);

    // Update HUD biome pill only when crossing into a new biome
    const biome = getBiomeAt(p.x, p.z);
    if (biome !== lastBiome.current) {
      lastBiome.current = biome;
      useGameStore.getState().goToHabitat(biome);
    }

    if (groupRef.current) {
      groupRef.current.position.copy(p);
      groupRef.current.rotation.y = facingYaw.current;
    }

    // Smooth camera follow behind and slightly above the young detective
    const backX = -Math.sin(yaw.current);
    const backZ = -Math.cos(yaw.current);
    const boom = clearBoom(p.x, p.z, backX, backZ, viewBlockers, 6.8);
    camTargetVec.current.set(p.x + backX * boom, p.y + 4.1, p.z + backZ * boom);
    camera.position.lerp(camTargetVec.current, 1 - Math.exp(-6.5 * dt));
    camera.lookAt(p.x, p.y + 1.25, p.z);
  });

  return (
    <group
      ref={groupRef}
      position={[PLAYER_START[0], getTerrainHeight(...PLAYER_START), PLAYER_START[1]]}
      rotation={[0, Math.PI, 0]}
    >
      <DetectiveAvatar speedRef={speedRef} />
    </group>
  );
}
