import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

/**
 * Adorable young detective explorer character:
 * - Warm belted khaki trench coat with collar & brass buttons
 * - Crimson explorer scarf & field satchel backpack
 * - Classic brown deerstalker detective hat
 * - Expressive face with glossy eyes & rosy cheeks
 * - Gleaming brass magnifying glass held in the right hand
 * - Animated walking/running swing driven by speedRef (zero React re-renders)
 */
export function DetectiveAvatar({ speedRef }: { speedRef: React.MutableRefObject<number> }) {
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const phase = useRef(0);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const speed = speedRef.current; // 0..1 normalized
    const t = state.clock.elapsedTime;

    if (speed > 0.05) {
      phase.current += dt * (8 + speed * 4);
    }

    const swing = Math.sin(phase.current) * 0.65 * speed;
    const bounce = Math.abs(Math.sin(phase.current)) * 0.09 * speed + Math.sin(t * 2.4) * 0.015;

    if (bodyRef.current) {
      bodyRef.current.position.y = bounce;
      bodyRef.current.rotation.z = Math.sin(phase.current) * 0.05 * speed;
    }
    if (leftLegRef.current) leftLegRef.current.rotation.x = swing;
    if (rightLegRef.current) rightLegRef.current.rotation.x = -swing;
    if (leftArmRef.current) leftArmRef.current.rotation.x = -swing * 0.85;
    if (rightArmRef.current) {
      // Right arm holds magnifying glass slightly forward
      rightArmRef.current.rotation.x = -0.35 + swing * 0.55;
    }
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 1.1) * 0.08 * (1 - speed);
    }
  });

  return (
    <group ref={bodyRef}>
      {/* Boots & Legs */}
      <group ref={leftLegRef} position={[-0.14, 0.42, 0]}>
        <mesh position={[0, -0.16, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.08, 0.3, 8]} />
          <meshStandardMaterial color="#4e4037" roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.34, 0.05]} castShadow>
          <boxGeometry args={[0.17, 0.14, 0.24]} />
          <meshStandardMaterial color="#5c3921" roughness={0.8} />
        </mesh>
      </group>

      <group ref={rightLegRef} position={[0.14, 0.42, 0]}>
        <mesh position={[0, -0.16, 0]} castShadow>
          <cylinderGeometry args={[0.085, 0.08, 0.3, 8]} />
          <meshStandardMaterial color="#4e4037" roughness={0.85} />
        </mesh>
        <mesh position={[0, -0.34, 0.05]} castShadow>
          <boxGeometry args={[0.17, 0.14, 0.24]} />
          <meshStandardMaterial color="#5c3921" roughness={0.8} />
        </mesh>
      </group>

      {/* Trench coat skirt / torso */}
      <mesh position={[0, 0.78, 0]} castShadow>
        <cylinderGeometry args={[0.25, 0.36, 0.78, 10]} />
        <meshStandardMaterial color="#c9a26b" roughness={0.82} />
      </mesh>

      {/* Leather coat belt & brass buckle */}
      <mesh position={[0, 0.72, 0]} castShadow>
        <cylinderGeometry args={[0.315, 0.325, 0.09, 10]} />
        <meshStandardMaterial color="#694225" roughness={0.75} />
      </mesh>
      <mesh position={[0, 0.72, 0.31]}>
        <boxGeometry args={[0.13, 0.11, 0.04]} />
        <meshStandardMaterial color="#e0b84c" metalness={0.65} roughness={0.28} />
      </mesh>

      {/* Brass coat buttons */}
      {[0.92, 0.56].map((by, i) => (
        <mesh key={i} position={[0.06, by, 0.31 - (by - 0.56) * 0.15]}>
          <sphereGeometry args={[0.032, 7, 7]} />
          <meshStandardMaterial color="#dfb347" metalness={0.65} roughness={0.3} />
        </mesh>
      ))}

      {/* Cozy crimson explorer scarf */}
      <mesh position={[0, 1.15, 0]} castShadow>
        <torusGeometry args={[0.21, 0.07, 8, 16]} />
        <meshStandardMaterial color="#c44536" roughness={0.85} />
      </mesh>
      <mesh position={[-0.14, 0.98, 0.22]} rotation={[0.15, 0, 0.18]} castShadow>
        <boxGeometry args={[0.12, 0.28, 0.06]} />
        <meshStandardMaterial color="#c44536" roughness={0.85} />
      </mesh>

      {/* Leather field backpack */}
      <group position={[0, 0.88, -0.32]}>
        <mesh castShadow>
          <boxGeometry args={[0.38, 0.42, 0.2]} />
          <meshStandardMaterial color="#7b4f2c" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.13, -0.04]}>
          <boxGeometry args={[0.4, 0.14, 0.16]} />
          <meshStandardMaterial color="#613c1f" roughness={0.82} />
        </mesh>
        <mesh position={[0, 0.05, -0.11]}>
          <boxGeometry args={[0.08, 0.08, 0.03]} />
          <meshStandardMaterial color="#dfb347" metalness={0.65} roughness={0.3} />
        </mesh>
      </group>

      {/* Left Arm */}
      <group ref={leftArmRef} position={[-0.31, 1.05, 0]}>
        <mesh position={[0, -0.18, 0]} rotation={[0, 0, 0.16]} castShadow>
          <capsuleGeometry args={[0.075, 0.26, 6, 8]} />
          <meshStandardMaterial color="#c9a26b" roughness={0.82} />
        </mesh>
        <mesh position={[-0.04, -0.36, 0]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshStandardMaterial color="#fbd3b0" roughness={0.75} />
        </mesh>
      </group>

      {/* Right Arm + Brass Magnifying Glass */}
      <group ref={rightArmRef} position={[0.31, 1.05, 0]}>
        <mesh position={[0, -0.18, 0]} rotation={[0, 0, -0.16]} castShadow>
          <capsuleGeometry args={[0.075, 0.26, 6, 8]} />
          <meshStandardMaterial color="#c9a26b" roughness={0.82} />
        </mesh>
        <mesh position={[0.04, -0.36, 0.02]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshStandardMaterial color="#fbd3b0" roughness={0.75} />
        </mesh>
        {/* Magnifying Glass */}
        <group position={[0.06, -0.38, 0.22]} rotation={[0.85, 0.2, 0]}>
          <mesh position={[0, -0.12, 0]} castShadow>
            <cylinderGeometry args={[0.025, 0.03, 0.22, 8]} />
            <meshStandardMaterial color="#5c381f" roughness={0.75} />
          </mesh>
          <mesh position={[0, 0.12, 0]} castShadow>
            <torusGeometry args={[0.14, 0.026, 8, 16]} />
            <meshStandardMaterial color="#e0b548" metalness={0.75} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.125, 0.125, 0.015, 14]} />
            <meshStandardMaterial
              color="#cceeff"
              transparent
              opacity={0.55}
              roughness={0.1}
              metalness={0.2}
            />
          </mesh>
        </group>
      </group>

      {/* Head + Expressive Face + Deerstalker Detective Hat */}
      <group ref={headRef} position={[0, 1.4, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.27, 14, 14]} />
          <meshStandardMaterial color="#fbd3b0" roughness={0.72} />
        </mesh>
        {/* Hair tufts */}
        <mesh position={[0, 0.04, -0.12]}>
          <sphereGeometry args={[0.25, 12, 10]} />
          <meshStandardMaterial color="#613b22" roughness={0.85} />
        </mesh>
        {/* Glossy Eyes with white sparkle */}
        {[-0.095, 0.095].map((ex, i) => (
          <group key={i} position={[ex, 0.02, 0.23]}>
            <mesh>
              <sphereGeometry args={[0.046, 8, 8]} />
              <meshStandardMaterial color="#211a16" roughness={0.15} />
            </mesh>
            <mesh position={[0.016, 0.018, 0.035]}>
              <sphereGeometry args={[0.014, 6, 6]} />
              <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.4} />
            </mesh>
          </group>
        ))}
        {/* Rosy cheeks */}
        <mesh position={[-0.15, -0.04, 0.2]}>
          <sphereGeometry args={[0.042, 7, 7]} />
          <meshStandardMaterial color="#f29b91" roughness={0.9} />
        </mesh>
        <mesh position={[0.15, -0.04, 0.2]}>
          <sphereGeometry args={[0.042, 7, 7]} />
          <meshStandardMaterial color="#f29b91" roughness={0.9} />
        </mesh>

        {/* Classic Deerstalker Detective Hat */}
        <group position={[0, 0.17, 0]}>
          <mesh castShadow>
            <sphereGeometry args={[0.28, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color="#7d5c3b" roughness={0.88} />
          </mesh>
          {/* Hat band */}
          <mesh position={[0, 0.02, 0]}>
            <cylinderGeometry args={[0.285, 0.285, 0.05, 12]} />
            <meshStandardMaterial color="#4a331f" roughness={0.85} />
          </mesh>
          {/* Front & back brims */}
          <mesh position={[0, 0.01, 0.24]} rotation={[0.16, 0, 0]} castShadow>
            <cylinderGeometry args={[0.18, 0.2, 0.035, 10]} />
            <meshStandardMaterial color="#694b2f" roughness={0.88} />
          </mesh>
          <mesh position={[0, 0.01, -0.22]} rotation={[-0.16, 0, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.19, 0.035, 10]} />
            <meshStandardMaterial color="#694b2f" roughness={0.88} />
          </mesh>
          {/* Top hat button */}
          <mesh position={[0, 0.28, 0]}>
            <sphereGeometry args={[0.04, 7, 7]} />
            <meshStandardMaterial color="#4a331f" />
          </mesh>
        </group>
      </group>
    </group>
  );
}
