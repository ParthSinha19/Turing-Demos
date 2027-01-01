import { useEffect, useMemo } from "react";
import * as THREE from "three";
import {
  createPainterlyTexture,
  getPathStones,
  getTerrainColor,
  getTerrainHeight,
  HABITAT_CENTERS,
} from "./terrain";
import { GroundShade } from "./shapes";
import { LANTERN_SITES, SIGNPOST_SITE } from "./sites";

const SIGN_BOARDS = [
  { habitat: "woodland", color: "#4e7a40" },
  { habitat: "arctic", color: "#7daec9" },
  { habitat: "rainforest", color: "#2e7d52" },
  { habitat: "grassland", color: "#c99c3e" },
] as const;

/**
 * Continuous gently rolling storybook terrain with vertex-blended biome colors,
 * painterly surface texture, winding cobblestone stepping stones, and a wooden
 * crossroads signpost near the Research Centre.
 */
export function TerrainMesh() {
  const { geometry, texture, stones } = useMemo(() => {
    const geo = new THREE.PlaneGeometry(144, 144, 108, 108);
    geo.rotateX(-Math.PI / 2);

    const pos = geo.attributes["position"] as THREE.BufferAttribute;
    const colors = new Float32Array(pos.count * 3);
    const tmp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const y = getTerrainHeight(x, z);
      pos.setY(i, y);
      getTerrainColor(x, z, tmp);
      colors[i * 3] = tmp.r;
      colors[i * 3 + 1] = tmp.g;
      colors[i * 3 + 2] = tmp.b;
    }

    geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    return {
      geometry: geo,
      texture: createPainterlyTexture(),
      stones: getPathStones(),
    };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      texture.dispose();
    };
  }, [geometry, texture]);

  const [sx, sz] = SIGNPOST_SITE;

  return (
    <group>
      {/* Continuous rolling vertex-colored terrain */}
      <mesh geometry={geometry} receiveShadow>
        <meshStandardMaterial vertexColors map={texture} roughness={0.94} metalness={0.02} />
      </mesh>

      {/* Cobblestone stepping stones along winding paths */}
      {stones.map((s, i) => (
        <mesh
          key={i}
          position={[s.x, s.y, s.z]}
          rotation={[0, s.rot, 0]}
          scale={[s.scaleX, 0.12, s.scaleZ]}
          receiveShadow
        >
          <cylinderGeometry args={[0.9, 1.0, 1, 7]} />
          <meshStandardMaterial color={s.shade} roughness={0.95} />
        </mesh>
      ))}

      {/* Cozy wooden crossroads signpost near centre */}
      <group position={[sx, getTerrainHeight(sx, sz), sz]}>
        <GroundShade r={0.55} />
        <mesh position={[0, 1.2, 0]} castShadow>
          <cylinderGeometry args={[0.1, 0.13, 2.4, 8]} />
          <meshStandardMaterial color="#6d482b" roughness={0.9} />
        </mesh>
        <mesh position={[0, 2.46, 0]} castShadow>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshStandardMaterial color="#c99a3c" roughness={0.4} metalness={0.5} />
        </mesh>
        {SIGN_BOARDS.map(({ habitat, color }, i) => {
          const [hx, hz] = HABITAT_CENTERS[habitat];
          return (
            <group
              key={habitat}
              position={[0, 2.12 - i * 0.3, 0]}
              rotation={[0, Math.atan2(-(hz - sz), hx - sx), 0]}
            >
              <mesh position={[0.52, 0, 0]} castShadow>
                <boxGeometry args={[0.95, 0.22, 0.09]} />
                <meshStandardMaterial color={color} roughness={0.85} />
              </mesh>
              {/* Pointed tip */}
              <mesh position={[1.08, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 0.45]}>
                <coneGeometry args={[0.135, 0.18, 4]} />
                <meshStandardMaterial color={color} roughness={0.85} />
              </mesh>
            </group>
          );
        })}
      </group>

      {/* Trailhead warm brass-and-wood garden lanterns */}
      {LANTERN_SITES.map(([lx, lz], i) => {
        const ly = getTerrainHeight(lx, lz);
        return (
          <group key={i} position={[lx, ly, lz]}>
            <GroundShade r={0.45} />
            <mesh position={[0, 0.95, 0]} castShadow>
              <cylinderGeometry args={[0.08, 0.11, 1.9, 7]} />
              <meshStandardMaterial color="#5d3d24" roughness={0.9} />
            </mesh>
            <mesh position={[0, 1.95, 0]}>
              <cylinderGeometry args={[0.2, 0.16, 0.36, 6]} />
              <meshStandardMaterial
                color="#ffefc2"
                emissive="#ffbe55"
                emissiveIntensity={0.85}
                roughness={0.3}
              />
            </mesh>
            <mesh position={[0, 2.2, 0]} castShadow>
              <coneGeometry args={[0.28, 0.22, 6]} />
              <meshStandardMaterial color="#4a311e" roughness={0.7} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}
