import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useGameStore } from "../../state/useGameStore";
import { getTerrainHeight } from "./terrain";

/**
 * Cozy Storybook Research Centre lodge at the heart of the sanctuary.
 * Features stone foundation, cream stucco & walnut timber beams, arched oak door,
 * glowing mullioned windows, pitched terracotta roof, gentle chimney smoke,
 * brass scanner dish on the roof, and the Golden Scanner Trophy when unlocked.
 */
export function ResearchCentre() {
  const decorations = useGameStore((s) => s.decorations);
  const hasTrophy = decorations.includes("Golden Scanner Trophy");
  const dishRef = useRef<THREE.Group>(null);
  const smokeRef = useRef<THREE.Group>(null);
  const baseY = getTerrainHeight(0, 0);

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (dishRef.current) {
      dishRef.current.rotation.y = Math.sin(t * 0.55) * 0.8;
    }
    if (smokeRef.current) {
      smokeRef.current.children.forEach((puff, i) => {
        const phase = (t * 0.45 + i * 0.33) % 1;
        puff.position.y = phase * 2.2;
        puff.position.x = Math.sin(t + i) * 0.18 * phase;
        const s = 0.22 + phase * 0.38;
        puff.scale.setScalar(s * (1 - phase * 0.5));
      });
    }
  });

  return (
    <group position={[0, baseY, 0]}>
      {/* Octagonal stone terrace plinth */}
      <mesh position={[0, 0.22, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[3.9, 4.2, 0.44, 8]} />
        <meshStandardMaterial color="#a69a87" roughness={0.92} />
      </mesh>

      {/* Warm cream stucco lodge body */}
      <mesh position={[0, 1.8, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[3.05, 3.25, 2.85, 8]} />
        <meshStandardMaterial color="#f5e9cf" roughness={0.86} />
      </mesh>

      {/* Walnut timber corner posts */}
      {Array.from({ length: 8 }).map((_, i) => {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 3.05, 1.8, Math.sin(a) * 3.05]}
            rotation={[0, -a, 0]}
            castShadow
          >
            <boxGeometry args={[0.24, 2.9, 0.24]} />
            <meshStandardMaterial color="#5e3d24" roughness={0.85} />
          </mesh>
        );
      })}

      {/* Timber belt ring */}
      <mesh position={[0, 3.15, 0]} castShadow>
        <cylinderGeometry args={[3.22, 3.22, 0.22, 8]} />
        <meshStandardMaterial color="#5e3d24" roughness={0.85} />
      </mesh>

      {/* Pitched terracotta storybook roof */}
      <mesh position={[0, 4.35, 0]} castShadow>
        <coneGeometry args={[4.05, 2.25, 8]} />
        <meshStandardMaterial color="#ba5635" roughness={0.8} />
      </mesh>

      {/* Roof eaves trim */}
      <mesh position={[0, 3.26, 0]} castShadow>
        <cylinderGeometry args={[3.95, 4.05, 0.14, 8]} />
        <meshStandardMaterial color="#8c3d23" roughness={0.85} />
      </mesh>

      {/* Brass wildlife scanner turret on roof peak */}
      <group ref={dishRef} position={[0, 5.55, 0]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.16, 0.24, 0.5, 8]} />
          <meshStandardMaterial color="#c89a3b" metalness={0.6} roughness={0.32} />
        </mesh>
        <mesh position={[0, 0.35, 0.16]} rotation={[0.55, 0, 0]} castShadow>
          <cylinderGeometry args={[0.52, 0.12, 0.24, 12]} />
          <meshStandardMaterial color="#e0b95c" metalness={0.6} roughness={0.28} />
        </mesh>
        <mesh position={[0, 0.52, 0.28]}>
          <sphereGeometry args={[0.1, 10, 10]} />
          <meshStandardMaterial color="#fff2b2" emissive="#ffca4b" emissiveIntensity={0.8} />
        </mesh>
      </group>

      {/* Stone chimney with rising cozy smoke puffs */}
      <group position={[1.7, 3.9, -1.2]}>
        <mesh castShadow>
          <boxGeometry args={[0.72, 1.75, 0.72]} />
          <meshStandardMaterial color="#8f8374" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0.92, 0]}>
          <boxGeometry args={[0.88, 0.16, 0.88]} />
          <meshStandardMaterial color="#6e6457" roughness={0.95} />
        </mesh>
        <group ref={smokeRef} position={[0, 1.15, 0]}>
          {[0, 1, 2].map((i) => (
            <mesh key={i}>
              <dodecahedronGeometry args={[0.45, 0]} />
              <meshStandardMaterial color="#f7f2ea" transparent opacity={0.62} roughness={1} />
            </mesh>
          ))}
        </group>
      </group>

      {/* Arched oak front porch & doorway (facing +Z toward Oliver & player) */}
      <group position={[0, 0.44, 3.05]}>
        <mesh position={[0, 1.0, 0.1]} castShadow>
          <boxGeometry args={[1.38, 2.0, 0.28]} />
          <meshStandardMaterial color="#5c3a21" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.95, 0.22]}>
          <boxGeometry args={[1.05, 1.8, 0.12]} />
          <meshStandardMaterial color="#84522e" roughness={0.82} />
        </mesh>
        {/* Brass doorknob */}
        <mesh position={[0.32, 0.92, 0.32]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshStandardMaterial color="#dfb24b" metalness={0.7} roughness={0.25} />
        </mesh>
        {/* Porch awning */}
        <mesh position={[0, 2.2, 0.48]} rotation={[0.32, 0, 0]} castShadow>
          <boxGeometry args={[1.95, 0.16, 1.1]} />
          <meshStandardMaterial color="#ba5635" roughness={0.8} />
        </mesh>
        {/* Hanging porch lantern */}
        <mesh position={[0.8, 1.75, 0.65]}>
          <boxGeometry args={[0.24, 0.34, 0.24]} />
          <meshStandardMaterial color="#fff0bc" emissive="#ffbd4a" emissiveIntensity={0.95} />
        </mesh>
      </group>

      {/* Warm glowing storybook windows with wooden frames & flower boxes */}
      {[-Math.PI / 3, Math.PI / 3, (2 * Math.PI) / 3, -(2 * Math.PI) / 3].map((ang, i) => (
        <group
          key={i}
          position={[Math.sin(ang) * 3.05, 1.85, Math.cos(ang) * 3.05]}
          rotation={[0, ang, 0]}
        >
          <mesh>
            <boxGeometry args={[1.05, 1.05, 0.18]} />
            <meshStandardMaterial color="#5c3a21" roughness={0.85} />
          </mesh>
          <mesh position={[0, 0, 0.06]}>
            <boxGeometry args={[0.82, 0.82, 0.1]} />
            <meshStandardMaterial
              color="#ffeaad"
              emissive="#ffbe52"
              emissiveIntensity={0.55}
              roughness={0.35}
            />
          </mesh>
          {/* Mullion cross */}
          <mesh position={[0, 0, 0.12]}>
            <boxGeometry args={[0.08, 0.84, 0.05]} />
            <meshStandardMaterial color="#5c3a21" />
          </mesh>
          <mesh position={[0, 0, 0.12]}>
            <boxGeometry args={[0.84, 0.08, 0.05]} />
            <meshStandardMaterial color="#5c3a21" />
          </mesh>
          {/* Flower box */}
          <mesh position={[0, -0.62, 0.2]} castShadow>
            <boxGeometry args={[1.08, 0.22, 0.3]} />
            <meshStandardMaterial color="#7b4e2b" roughness={0.9} />
          </mesh>
          {[-0.3, 0, 0.3].map((fx, fi) => (
            <mesh key={fi} position={[fx, -0.46, 0.22]}>
              <sphereGeometry args={[0.11, 7, 7]} />
              <meshStandardMaterial color={fi === 1 ? "#f2c14e" : "#e36858"} roughness={0.8} />
            </mesh>
          ))}
        </group>
      ))}

      {/* Golden Scanner Trophy display pedestal (appears once Restore Mission is completed!) */}
      {hasTrophy && (
        <group position={[2.6, 0.44, 2.8]}>
          <mesh position={[0, 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.4, 0.5, 0.8, 8]} />
            <meshStandardMaterial color="#6d482b" roughness={0.8} />
          </mesh>
          <mesh position={[0, 1.05, 0]} castShadow>
            <octahedronGeometry args={[0.35]} />
            <meshStandardMaterial
              color="#ffd65a"
              emissive="#f5a623"
              emissiveIntensity={0.5}
              metalness={0.75}
              roughness={0.2}
            />
          </mesh>
        </group>
      )}
    </group>
  );
}
