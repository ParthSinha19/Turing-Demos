import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getSoftDot } from "./shapes";
import { HABITAT_CENTERS } from "./terrain";

/**
 * Floating storybook ambient particles (golden fireflies/pollen around Woodland,
 * Grassland & Centre; gently falling snow over Arctic; emerald mist motes in
 * Rainforest) plus soft drifting low-poly clouds overhead.
 */
export function AmbientParticles({ reducedEffects }: { reducedEffects: boolean }) {
  const pollenRef = useRef<THREE.Points>(null);
  const snowRef = useRef<THREE.Points>(null);
  const cloudsRef = useRef<THREE.Group>(null);

  const { pollenGeo, snowGeo } = useMemo(() => {
    const pCount = 130;
    const pPos = new Float32Array(pCount * 3);
    const pCol = new Float32Array(pCount * 3);
    const warm = new THREE.Color("#ffe78a");
    const emerald = new THREE.Color("#a8f5c8");

    let s = 101;
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };

    for (let i = 0; i < pCount; i++) {
      const inRainforest = i >= 95;
      const cx = inRainforest ? HABITAT_CENTERS.rainforest[0] : (rand() - 0.5) * 66;
      const cz = inRainforest ? HABITAT_CENTERS.rainforest[1] : (rand() - 0.5) * 66;
      pPos[i * 3] = inRainforest ? cx + (rand() - 0.5) * 24 : cx;
      pPos[i * 3 + 1] = 0.8 + rand() * 5.2;
      pPos[i * 3 + 2] = inRainforest ? cz + (rand() - 0.5) * 24 : cz;
      const c = inRainforest ? emerald : warm;
      pCol[i * 3] = c.r;
      pCol[i * 3 + 1] = c.g;
      pCol[i * 3 + 2] = c.b;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
    pGeo.setAttribute("color", new THREE.BufferAttribute(pCol, 3));

    const sCount = 110;
    const sPos = new Float32Array(sCount * 3);
    for (let i = 0; i < sCount; i++) {
      sPos[i * 3] = HABITAT_CENTERS.arctic[0] + (rand() - 0.5) * 32;
      sPos[i * 3 + 1] = 0.5 + rand() * 12;
      sPos[i * 3 + 2] = HABITAT_CENTERS.arctic[1] + (rand() - 0.5) * 32;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute("position", new THREE.BufferAttribute(sPos, 3));

    return { pollenGeo: pGeo, snowGeo: sGeo };
  }, []);

  useEffect(() => {
    return () => {
      pollenGeo.dispose();
      snowGeo.dispose();
    };
  }, [pollenGeo, snowGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;

    if (cloudsRef.current) {
      cloudsRef.current.children.forEach((cloud, i) => {
        cloud.position.x += dt * (0.28 + (i % 3) * 0.08);
        if (cloud.position.x > 65) cloud.position.x = -65;
      });
    }

    if (reducedEffects) return;

    if (pollenRef.current) {
      const attr = pollenRef.current.geometry.attributes["position"] as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        const y = attr.getY(i) + Math.sin(t * 1.4 + i) * dt * 0.25;
        attr.setY(i, y < 0.7 ? 5.2 : y > 6.2 ? 1.0 : y);
      }
      attr.needsUpdate = true;
    }

    if (snowRef.current) {
      const attr = snowRef.current.geometry.attributes["position"] as THREE.BufferAttribute;
      for (let i = 0; i < attr.count; i++) {
        let y = attr.getY(i) - dt * (1.1 + (i % 4) * 0.2);
        const x = attr.getX(i) + Math.sin(t * 0.9 + i) * dt * 0.35;
        if (y < 0.2) y = 12;
        attr.setXY(i, x, y);
      }
      attr.needsUpdate = true;
    }
  });

  const cloudSpecs: [number, number, number, number][] = [
    [-32, 22, -24, 1.3],
    [14, 24, -30, 1.5],
    [36, 21, 8, 1.15],
    [-18, 25, 28, 1.4],
    [4, 23, -4, 1.1],
    [-45, 22, 10, 1.25],
  ];

  return (
    <group>
      {/* Fluffy storybook low-poly clouds */}
      <group ref={cloudsRef}>
        {cloudSpecs.map(([x, y, z, s], i) => (
          <group key={i} position={[x, y, z]} scale={s}>
            <mesh>
              <dodecahedronGeometry args={[2.2, 1]} />
              <meshStandardMaterial color="#fffaf0" roughness={1} />
            </mesh>
            <mesh position={[1.8, -0.3, 0.3]}>
              <dodecahedronGeometry args={[1.6, 1]} />
              <meshStandardMaterial color="#fff7e8" roughness={1} />
            </mesh>
            <mesh position={[-1.7, -0.25, -0.2]}>
              <dodecahedronGeometry args={[1.7, 1]} />
              <meshStandardMaterial color="#fff9ee" roughness={1} />
            </mesh>
          </group>
        ))}
      </group>

      {!reducedEffects && (
        <>
          <points ref={pollenRef} geometry={pollenGeo}>
            <pointsMaterial
              map={getSoftDot()}
              size={0.22}
              vertexColors
              transparent
              opacity={0.85}
              sizeAttenuation
              depthWrite={false}
            />
          </points>
          <points ref={snowRef} geometry={snowGeo}>
            <pointsMaterial
              map={getSoftDot()}
              size={0.24}
              color="#ffffff"
              transparent
              opacity={0.9}
              sizeAttenuation
              depthWrite={false}
            />
          </points>
        </>
      )}
    </group>
  );
}
