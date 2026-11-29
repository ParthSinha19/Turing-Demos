import { useMemo } from "react";
import type { Habitat } from "../../data/animals";
import { getPathDistance, getPondCenter, getTerrainHeight } from "./terrain";

// Deterministic LCG so flora layout is 100% stable between renders and matches obstacles
function createRng(seed: number) {
  let s = Math.abs(Math.floor(seed)) || 1;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

interface PlacedProp {
  x: number;
  y: number;
  z: number;
  scale: number;
  rot: number;
  variant: number;
  blocksPlayer: boolean;
}

function generateBiomeLayout(
  habitat: Habitat,
  center: [number, number],
  radius: number,
): PlacedProp[] {
  const rand = createRng(center[0] * 31 + center[1] * 17 + habitat.length * 13);
  const [pondX, pondZ] = getPondCenter(habitat);
  const items: PlacedProp[] = [];

  // Major trees / landmarks around the clearing ring (never on paths or center pond)
  for (let i = 0; i < 18; i++) {
    const angle = (i / 18) * Math.PI * 2 + (rand() - 0.5) * 0.25;
    const dist = 7.5 + rand() * (radius - 2.5);
    const x = center[0] + Math.cos(angle) * dist;
    const z = center[1] + Math.sin(angle) * dist;
    if (getPathDistance(x, z) < 2.6 || Math.hypot(x - pondX, z - pondZ) < 4.2) continue;
    items.push({
      x,
      y: getTerrainHeight(x, z),
      z,
      scale: 0.8 + rand() * 0.5,
      rot: rand() * Math.PI * 2,
      variant: i % 3,
      blocksPlayer: true,
    });
  }

  // Small decorative flora (flowers, toadstools, grass tufts, snowdrifts — walk-through)
  for (let i = 0; i < 20; i++) {
    const angle = rand() * Math.PI * 2;
    const dist = 4.2 + rand() * (radius - 1);
    const x = center[0] + Math.cos(angle) * dist;
    const z = center[1] + Math.sin(angle) * dist;
    if (getPathDistance(x, z) < 1.9 || Math.hypot(x - pondX, z - pondZ) < 3.4) continue;
    items.push({
      x,
      y: getTerrainHeight(x, z),
      z,
      scale: 0.75 + rand() * 0.45,
      rot: rand() * Math.PI * 2,
      variant: 10 + (i % 3),
      blocksPlayer: false,
    });
  }
  return items;
}

/** Exported collision circles matching major trees/boulders in each habitat. */
export function habitatObstacles(center: [number, number], radius: number, habitat: Habitat) {
  return generateBiomeLayout(habitat, center, radius)
    .filter((p) => p.blocksPlayer)
    .map((p) => ({ x: p.x, z: p.z, r: 1.05 * Math.min(p.scale, 1.15) }));
}

function WoodlandTree({ variant }: { variant: number }) {
  if (variant === 0) {
    // Multi-tiered lush evergreen pine
    return (
      <group>
        <mesh position={[0, 0.75, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.18, 0.28, 1.5, 7]} />
          <meshStandardMaterial color="#6e472b" roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.85, 0]} castShadow>
          <coneGeometry args={[1.25, 1.6, 8]} />
          <meshStandardMaterial color="#346b3b" roughness={0.85} />
        </mesh>
        <mesh position={[0, 2.75, 0]} castShadow>
          <coneGeometry args={[0.98, 1.45, 8]} />
          <meshStandardMaterial color="#3f7d45" roughness={0.85} />
        </mesh>
        <mesh position={[0, 3.55, 0]} castShadow>
          <coneGeometry args={[0.66, 1.2, 8]} />
          <meshStandardMaterial color="#519152" roughness={0.85} />
        </mesh>
      </group>
    );
  }
  if (variant === 1) {
    // Cozy storybook rounded oak
    return (
      <group>
        <mesh position={[0, 1.0, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.22, 0.34, 2.0, 7]} />
          <meshStandardMaterial color="#69452a" roughness={0.95} />
        </mesh>
        <mesh position={[0, 2.45, 0]} castShadow>
          <dodecahedronGeometry args={[1.18, 1]} />
          <meshStandardMaterial color="#4a8240" roughness={0.88} />
        </mesh>
        <mesh position={[0.68, 2.1, 0.42]} castShadow>
          <dodecahedronGeometry args={[0.72, 1]} />
          <meshStandardMaterial color="#5d964b" roughness={0.88} />
        </mesh>
        <mesh position={[-0.65, 2.15, -0.35]} castShadow>
          <dodecahedronGeometry args={[0.75, 1]} />
          <meshStandardMaterial color="#3d7038" roughness={0.88} />
        </mesh>
      </group>
    );
  }
  // Mossy boulder
  return (
    <group>
      <mesh position={[0, 0.45, 0]} scale={[1.15, 0.72, 0.95]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.72, 0]} />
        <meshStandardMaterial color="#838982" roughness={0.95} />
      </mesh>
      <mesh position={[0.1, 0.78, 0.05]} scale={[0.95, 0.35, 0.85]}>
        <dodecahedronGeometry args={[0.55, 0]} />
        <meshStandardMaterial color="#659449" roughness={0.9} />
      </mesh>
    </group>
  );
}

function ArcticProp({ variant }: { variant: number }) {
  if (variant === 0) {
    // Snow-laden evergreen
    return (
      <group>
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.25, 1.3, 7]} />
          <meshStandardMaterial color="#5a4332" roughness={0.95} />
        </mesh>
        <mesh position={[0, 1.75, 0]} castShadow>
          <coneGeometry args={[1.2, 1.5, 8]} />
          <meshStandardMaterial color="#355e5c" roughness={0.85} />
        </mesh>
        <mesh position={[0, 2.02, 0]}>
          <coneGeometry args={[1.05, 0.95, 8]} />
          <meshStandardMaterial color="#f2f8fc" roughness={0.65} />
        </mesh>
        <mesh position={[0, 2.8, 0]} castShadow>
          <coneGeometry args={[0.85, 1.25, 8]} />
          <meshStandardMaterial color="#3e6e6b" roughness={0.85} />
        </mesh>
        <mesh position={[0, 3.05, 0]}>
          <coneGeometry args={[0.72, 0.82, 8]} />
          <meshStandardMaterial color="#ffffff" roughness={0.6} />
        </mesh>
      </group>
    );
  }
  if (variant === 1) {
    // Sculpted glacier ice crystal cluster
    return (
      <group>
        <mesh position={[0, 0.85, 0]} rotation={[0.12, 0.3, -0.08]} castShadow>
          <coneGeometry args={[0.45, 1.8, 5]} />
          <meshStandardMaterial color="#9fd8f5" roughness={0.22} metalness={0.12} />
        </mesh>
        <mesh position={[0.42, 0.55, 0.2]} rotation={[-0.18, 0.7, 0.25]} castShadow>
          <coneGeometry args={[0.32, 1.2, 5]} />
          <meshStandardMaterial color="#bfe8fc" roughness={0.2} metalness={0.1} />
        </mesh>
        <mesh position={[-0.36, 0.45, -0.18]} rotation={[0.22, -0.4, -0.22]} castShadow>
          <coneGeometry args={[0.28, 0.95, 5]} />
          <meshStandardMaterial color="#d8f2ff" roughness={0.25} />
        </mesh>
      </group>
    );
  }
  // Frosty snowdrift rock
  return (
    <mesh position={[0, 0.4, 0]} scale={[1.25, 0.65, 1.0]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.75, 1]} />
      <meshStandardMaterial color="#e3f1fa" roughness={0.75} />
    </mesh>
  );
}

function RainforestProp({ variant }: { variant: number }) {
  if (variant === 0) {
    // Curved tropical palm tree with arching fronds
    return (
      <group>
        <mesh position={[0, 0.65, 0]} rotation={[0.08, 0, 0.08]} castShadow>
          <cylinderGeometry args={[0.18, 0.25, 1.35, 7]} />
          <meshStandardMaterial color="#7d5634" roughness={0.92} />
        </mesh>
        <mesh position={[0.12, 1.9, 0.1]} rotation={[0.14, 0, 0.14]} castShadow>
          <cylinderGeometry args={[0.15, 0.18, 1.35, 7]} />
          <meshStandardMaterial color="#8a603b" roughness={0.92} />
        </mesh>
        <mesh position={[0.28, 3.05, 0.22]} rotation={[0.18, 0, 0.16]} castShadow>
          <cylinderGeometry args={[0.12, 0.15, 1.15, 7]} />
          <meshStandardMaterial color="#7d5634" roughness={0.92} />
        </mesh>
        {/* Coconuts */}
        {[0, 2.1, 4.2].map((a, i) => (
          <mesh key={i} position={[0.38 + Math.cos(a) * 0.18, 3.45, 0.28 + Math.sin(a) * 0.18]}>
            <sphereGeometry args={[0.13, 7, 7]} />
            <meshStandardMaterial color="#634022" roughness={0.9} />
          </mesh>
        ))}
        {/* 6 arching palm fronds */}
        {Array.from({ length: 6 }).map((_, i) => {
          const a = (i / 6) * Math.PI * 2;
          return (
            <group key={i} position={[0.38, 3.62, 0.28]} rotation={[0, a, 0]}>
              <mesh
                position={[0.85, 0.05, 0]}
                rotation={[0, 0, -0.35]}
                scale={[1.6, 0.1, 0.45]}
                castShadow
              >
                <sphereGeometry args={[0.6, 7, 6]} />
                <meshStandardMaterial color={i % 2 === 0 ? "#248f48" : "#2fa652"} roughness={0.8} />
              </mesh>
            </group>
          );
        })}
      </group>
    );
  }
  if (variant === 1) {
    // Broad emerald canopy tree
    return (
      <group>
        <mesh position={[0, 1.2, 0]} castShadow>
          <cylinderGeometry args={[0.2, 0.32, 2.4, 7]} />
          <meshStandardMaterial color="#5e4028" roughness={0.92} />
        </mesh>
        <mesh position={[0, 2.75, 0]} scale={[1.3, 0.85, 1.3]} castShadow>
          <dodecahedronGeometry args={[1.1, 1]} />
          <meshStandardMaterial color="#1f7a3f" roughness={0.85} />
        </mesh>
        <mesh position={[0.55, 3.2, -0.35]} scale={[0.9, 0.75, 0.9]} castShadow>
          <dodecahedronGeometry args={[0.75, 1]} />
          <meshStandardMaterial color="#2e9950" roughness={0.85} />
        </mesh>
      </group>
    );
  }
  // Mossy jungle boulder with glowing hibiscus bloom
  return (
    <group>
      <mesh position={[0, 0.42, 0]} scale={[1.1, 0.7, 0.95]} castShadow receiveShadow>
        <dodecahedronGeometry args={[0.68, 0]} />
        <meshStandardMaterial color="#5b6d5b" roughness={0.92} />
      </mesh>
      <mesh position={[0.3, 0.82, 0.2]}>
        <dodecahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial color="#f2576b" roughness={0.65} />
      </mesh>
    </group>
  );
}

function GrasslandProp({ variant }: { variant: number }) {
  if (variant === 0) {
    // Iconic flat-topped savannah acacia tree
    return (
      <group>
        <mesh position={[0, 1.05, 0]} rotation={[0.06, 0, -0.05]} castShadow>
          <cylinderGeometry args={[0.16, 0.28, 2.1, 7]} />
          <meshStandardMaterial color="#785634" roughness={0.94} />
        </mesh>
        <mesh position={[-0.45, 2.0, 0.15]} rotation={[0, 0, 0.45]} castShadow>
          <cylinderGeometry args={[0.09, 0.13, 1.15, 6]} />
          <meshStandardMaterial color="#785634" roughness={0.94} />
        </mesh>
        <mesh position={[0.45, 2.05, -0.15]} rotation={[0, 0, -0.45]} castShadow>
          <cylinderGeometry args={[0.09, 0.13, 1.1, 6]} />
          <meshStandardMaterial color="#785634" roughness={0.94} />
        </mesh>
        {/* Wide flat olive-gold umbrella canopy */}
        <mesh position={[0, 2.62, 0]} scale={[2.25, 0.42, 1.85]} castShadow>
          <dodecahedronGeometry args={[0.92, 1]} />
          <meshStandardMaterial color="#6e8c3a" roughness={0.88} />
        </mesh>
        <mesh position={[0.85, 2.48, 0.35]} scale={[1.2, 0.34, 1.1]} castShadow>
          <dodecahedronGeometry args={[0.72, 1]} />
          <meshStandardMaterial color="#7f9c42" roughness={0.88} />
        </mesh>
      </group>
    );
  }
  if (variant === 1) {
    // Warm ochre savannah boulder stack
    return (
      <group>
        <mesh position={[0, 0.45, 0]} scale={[1.35, 0.72, 1.0]} castShadow receiveShadow>
          <dodecahedronGeometry args={[0.72, 0]} />
          <meshStandardMaterial color="#c4945a" roughness={0.92} />
        </mesh>
        <mesh position={[0.45, 0.28, 0.42]} scale={[0.75, 0.55, 0.7]} castShadow>
          <dodecahedronGeometry args={[0.55, 0]} />
          <meshStandardMaterial color="#b38248" roughness={0.92} />
        </mesh>
      </group>
    );
  }
  // Tall golden savannah grass bush
  return (
    <group>
      {[-0.25, 0, 0.25].map((gx, i) => (
        <mesh
          key={i}
          position={[gx, 0.48, (i - 1) * 0.14]}
          rotation={[0.12, i * 1.2, gx * 0.6]}
          castShadow
        >
          <coneGeometry args={[0.22, 1.0, 5]} />
          <meshStandardMaterial color={i === 1 ? "#d9b44a" : "#c79e3b"} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function SmallDetail({ habitat, variant }: { habitat: Habitat; variant: number }) {
  if (habitat === "woodland") {
    if (variant === 10) {
      // Cute red-capped storybook toadstool
      return (
        <group>
          <mesh position={[0, 0.14, 0]}>
            <cylinderGeometry args={[0.07, 0.1, 0.28, 7]} />
            <meshStandardMaterial color="#f5ead4" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.2, 8, 6, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color="#d9483b" roughness={0.75} />
          </mesh>
          <mesh position={[0.08, 0.38, 0.08]}>
            <sphereGeometry args={[0.04, 6, 6]} />
            <meshStandardMaterial color="#fff8e8" />
          </mesh>
        </group>
      );
    }
    // Wildflower tuft
    return (
      <group>
        <mesh position={[0, 0.14, 0]}>
          <dodecahedronGeometry args={[0.24, 0]} />
          <meshStandardMaterial color="#4e8a43" roughness={0.9} />
        </mesh>
        <mesh position={[0.06, 0.34, 0.04]}>
          <sphereGeometry args={[0.08, 7, 7]} />
          <meshStandardMaterial color={variant === 11 ? "#f7d459" : "#f28aa8"} roughness={0.7} />
        </mesh>
      </group>
    );
  }
  if (habitat === "arctic") {
    return (
      <mesh position={[0, 0.1, 0]} scale={[1.4, 0.35, 1.1]}>
        <sphereGeometry args={[0.45, 8, 6]} />
        <meshStandardMaterial color="#f5fbff" roughness={0.75} />
      </mesh>
    );
  }
  if (habitat === "rainforest") {
    return (
      <group>
        {[0, 1.5, 3.1, 4.6].map((a, i) => (
          <mesh
            key={i}
            position={[Math.cos(a) * 0.2, 0.18, Math.sin(a) * 0.2]}
            rotation={[0.45, a, 0]}
          >
            <boxGeometry args={[0.16, 0.04, 0.42]} />
            <meshStandardMaterial color="#27994b" roughness={0.82} />
          </mesh>
        ))}
        {variant === 10 && (
          <mesh position={[0, 0.3, 0]}>
            <sphereGeometry args={[0.11, 7, 7]} />
            <meshStandardMaterial color="#ff9f2e" roughness={0.6} />
          </mesh>
        )}
      </group>
    );
  }
  // Grassland golden grass & wildflowers
  return (
    <group>
      <mesh position={[0, 0.22, 0]}>
        <coneGeometry args={[0.18, 0.48, 5]} />
        <meshStandardMaterial color="#d4ae48" roughness={0.92} />
      </mesh>
      {variant === 11 && (
        <mesh position={[0.05, 0.42, 0]}>
          <sphereGeometry args={[0.07, 6, 6]} />
          <meshStandardMaterial color="#ff8c42" />
        </mesh>
      )}
    </group>
  );
}

function BiomePond({ habitat }: { habitat: Habitat }) {
  const [px, pz] = getPondCenter(habitat);
  const py = getTerrainHeight(px, pz) + 0.04;
  const waterColor =
    habitat === "arctic"
      ? "#9ed9f7"
      : habitat === "rainforest"
        ? "#2b9e86"
        : habitat === "grassland"
          ? "#5ba8b5"
          : "#4d98b0";

  return (
    <group position={[px, py, pz]}>
      {/* Pond rim stones */}
      {Array.from({ length: 10 }).map((_, i) => {
        const a = (i / 10) * Math.PI * 2;
        return (
          <mesh
            key={i}
            position={[Math.cos(a) * 2.55, 0.08, Math.sin(a) * 2.05]}
            scale={[0.55, 0.35, 0.48]}
          >
            <dodecahedronGeometry args={[0.55, 0]} />
            <meshStandardMaterial
              color={habitat === "arctic" ? "#dceefb" : "#9c9487"}
              roughness={0.92}
            />
          </mesh>
        );
      })}
      {/* Water surface */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[1.22, 0.96, 1]} receiveShadow>
        <circleGeometry args={[2.15, 24]} />
        <meshStandardMaterial
          color={waterColor}
          roughness={habitat === "arctic" ? 0.14 : 0.22}
          metalness={0.18}
        />
      </mesh>
      {/* Lily pads for woodland & rainforest */}
      {(habitat === "woodland" || habitat === "rainforest") && (
        <>
          <mesh position={[-0.7, 0.03, 0.4]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.38, 10]} />
            <meshStandardMaterial color="#489448" roughness={0.8} />
          </mesh>
          <mesh position={[0.6, 0.03, -0.5]} rotation={[-Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.32, 10]} />
            <meshStandardMaterial color="#52a34e" roughness={0.8} />
          </mesh>
          <mesh position={[-0.65, 0.1, 0.42]}>
            <sphereGeometry args={[0.1, 7, 7]} />
            <meshStandardMaterial color="#f7a8b8" roughness={0.6} />
          </mesh>
        </>
      )}
    </group>
  );
}

export function BiomeProps({
  habitat,
  center,
  radius = 15,
}: {
  habitat: Habitat;
  center: [number, number];
  radius?: number;
}) {
  const items = useMemo(
    () => generateBiomeLayout(habitat, center, radius),
    [habitat, center, radius],
  );

  return (
    <group>
      <BiomePond habitat={habitat} />
      {items.map((item, i) => (
        <group
          key={i}
          position={[item.x, item.y, item.z]}
          rotation={[0, item.rot, 0]}
          scale={item.scale}
        >
          {item.blocksPlayer ? (
            habitat === "woodland" ? (
              <WoodlandTree variant={item.variant} />
            ) : habitat === "arctic" ? (
              <ArcticProp variant={item.variant} />
            ) : habitat === "rainforest" ? (
              <RainforestProp variant={item.variant} />
            ) : (
              <GrasslandProp variant={item.variant} />
            )
          ) : (
            <SmallDetail habitat={habitat} variant={item.variant} />
          )}
        </group>
      ))}
    </group>
  );
}
