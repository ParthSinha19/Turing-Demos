import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { useGameStore, type ActivityId } from "../../state/useGameStore";
import { GroundShade } from "../world/shapes";

/**
 * Handcrafted storybook wooden field-research pedestal with brass trim,
 * floating compass crystal (turns glowing emerald when completed), and
 * clickable parchment station plaque.
 */
export function ActivityStation({
  position,
  activity,
  title,
  icon,
  getPlayerPos,
}: {
  position: [number, number, number];
  activity: ActivityId;
  title: string;
  icon: string;
  getPlayerPos: () => THREE.Vector3 | null;
}) {
  const [near, setNear] = useState(false);
  const [inRange, setInRange] = useState(false);
  const nearRef = useRef(false);
  const labelRef = useRef<HTMLDivElement>(null);
  const rangeRef = useRef(false);
  const openActivity = useGameStore((s) => s.openActivity);
  const completed = useGameStore((s) => s.completedActivities.includes(activity));
  const modalOpen = useGameStore((s) => s.scene.kind !== "sanctuary");
  const gemRef = useRef<THREE.Group>(null);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (gemRef.current) {
      gemRef.current.rotation.y = t * 0.9;
      gemRef.current.position.y = 1.48 + Math.sin(t * 2.2) * 0.1;
    }
    const p = getPlayerPos();
    if (!p) return;
    const d = Math.hypot(p.x - position[0], p.z - position[2]);
    const isNear = d < 3.4;
    if (isNear !== nearRef.current) {
      nearRef.current = isNear;
      setNear(isNear);
    }
    const isInRange = d < 13;
    if (labelRef.current) labelRef.current.dataset["distance"] = d.toFixed(2);
    if (isInRange !== rangeRef.current) {
      rangeRef.current = isInRange;
      setInRange(isInRange);
    }
  });

  return (
    <group
      position={position}
      onClick={(e) => {
        e.stopPropagation();
        if (!nearRef.current) return;
        openActivity(activity);
      }}
    >
      <GroundShade r={1.35} />
      {/* Stone & carved timber pedestal base */}
      <mesh position={[0, 0.12, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.92, 1.05, 0.24, 8]} />
        <meshStandardMaterial color="#9e9280" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.62, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.52, 0.65, 0.8, 8]} />
        <meshStandardMaterial color="#6e472a" roughness={0.86} />
      </mesh>
      {/* Brass top rim */}
      <mesh position={[0, 1.04, 0]} castShadow>
        <cylinderGeometry args={[0.64, 0.58, 0.1, 8]} />
        <meshStandardMaterial
          color={completed ? "#57a86e" : "#dfb24b"}
          metalness={0.55}
          roughness={0.32}
        />
      </mesh>

      {/* Floating brass-ringed investigation beacon */}
      <group ref={gemRef} position={[0, 1.48, 0]}>
        <mesh castShadow>
          <octahedronGeometry args={[0.32]} />
          <meshStandardMaterial
            color={completed ? "#7ae09b" : "#fff1b8"}
            emissive={completed ? "#2d9e57" : "#f5b83d"}
            emissiveIntensity={0.65}
            roughness={0.22}
          />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.42, 0.032, 8, 18]} />
          <meshStandardMaterial color="#e0b548" metalness={0.75} roughness={0.25} />
        </mesh>
      </group>

      {/* Keep <Html> mounted to avoid React 19 + Drei synchronous root unmount warnings */}
      <Html center position={[0, 2.35, 0]} zIndexRange={[5, 0]}>
        <div
          ref={labelRef}
          data-wd-label
          className="flex flex-col items-center gap-1.5"
          style={{ display: modalOpen || !inRange ? "none" : "flex" }}
        >
          {near && (
            <button
              className="wd-btn wd-btn-brass"
              style={{ whiteSpace: "nowrap", fontSize: 13, padding: "6px 14px" }}
              onClick={() => openActivity(activity)}
            >
              Open Investigation
            </button>
          )}
          <div className={`wd-station-label ${completed ? "completed" : ""}`}>
            <span>{icon}</span>
            <span>{title}</span>
            {completed && <span>✓</span>}
          </div>
        </div>
      </Html>
    </group>
  );
}
