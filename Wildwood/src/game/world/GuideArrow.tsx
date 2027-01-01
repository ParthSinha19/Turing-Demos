import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { currentStep, isLesson } from "../../data/tutorial";
import { useTutorialStore } from "../../state/useTutorialStore";
import { STATION_SITES } from "./sites";
import { getTerrainHeight } from "./terrain";

const GOLD = "#ffc53d";

function Arrowhead() {
  return (
    <mesh>
      <coneGeometry args={[0.32, 0.7, 4]} />
      <meshStandardMaterial color={GOLD} emissive={GOLD} emissiveIntensity={0.55} />
    </mesh>
  );
}

/** Points a tutorial player at the next case: a beacon over it and a pointer at their feet. */
export function GuideArrow({ getPlayerPos }: { getPlayerPos: () => THREE.Vector3 | null }) {
  const target = useTutorialStore((s) => {
    const step = s.dismissed ? undefined : currentStep(s.done);
    return step && isLesson(step.id) ? STATION_SITES[step.id] : null;
  });
  const beacon = useRef<THREE.Group>(null);
  const pointer = useRef<THREE.Group>(null);

  useFrame((state) => {
    if (!target) return;
    const [x, z] = target;
    const bob = Math.sin(state.clock.elapsedTime * 3) * 0.18;
    beacon.current?.position.set(x, getTerrainHeight(x, z) + 3.2 + bob, z);

    const p = getPlayerPos();
    if (!pointer.current || !p) return;
    const dx = x - p.x;
    const dz = z - p.z;
    const distance = Math.hypot(dx, dz);
    pointer.current.visible = distance > 4;
    const px = p.x + (dx / distance) * 1.5;
    const pz = p.z + (dz / distance) * 1.5;
    pointer.current.position.set(px, getTerrainHeight(px, pz) + 0.35, pz);
    pointer.current.rotation.y = Math.atan2(dx, dz);
  });

  if (!target) return null;
  return (
    <>
      <group ref={beacon}>
        <group rotation={[Math.PI, 0, 0]}>
          <Arrowhead />
        </group>
      </group>
      <group ref={pointer}>
        <group rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.3]}>
          <Arrowhead />
        </group>
      </group>
    </>
  );
}
