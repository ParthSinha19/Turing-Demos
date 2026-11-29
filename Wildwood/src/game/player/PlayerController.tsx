import { useRef, useEffect } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { DetectiveAvatar } from "./DetectiveAvatar";
import { getBiomeAt, getTerrainHeight } from "../world/terrain";
import { useGameStore } from "../../state/useGameStore";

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
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  obstacles?: { x: number; z: number; r: number }[];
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
      const key = e.key.toLowerCase();
      if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) e.preventDefault();
      keys.current[key] = true;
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
    const isModalOpen = useGameStore.getState().scene.kind !== "sanctuary";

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
      const insideBounds = Math.hypot(nextX, nextZ) < WORLD_RADIUS;
      const blocked =
        !insideBounds || obstacles.some((o) => Math.hypot(nextX - o.x, nextZ - o.z) < o.r);

      if (!blocked) {
        p.x = nextX;
        p.z = nextZ;
        speedRef.current += (1 - speedRef.current) * Math.min(1, dt * 10);
      } else {
        speedRef.current *= Math.exp(-10 * dt);
      }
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
    camTargetVec.current.set(
      p.x - Math.sin(yaw.current) * 6.8,
      p.y + 4.1,
      p.z - Math.cos(yaw.current) * 6.8,
    );
    camera.position.lerp(camTargetVec.current, 1 - Math.exp(-6.5 * dt));
    camera.lookAt(p.x, p.y + 1.25, p.z);
  });

  return (
    <group ref={groupRef} position={[0, getTerrainHeight(0, 8), 8]} rotation={[0, Math.PI, 0]}>
      <DetectiveAvatar speedRef={speedRef} />
    </group>
  );
}
