import { useRef, type ReactNode } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Habitat } from "../../data/animals";
import { blocksView, PROPS, type PlacedProp } from "./layout";
import { GroundShade, Limb } from "./shapes";
import { getPondCenter, getTerrainHeight } from "./terrain";

/** A rounded crown built from several overlapping leaf clumps in two or three greens. */
function Crown({ y, size, colors }: { y: number; size: number; colors: [string, string, string] }) {
  const clumps: [number, number, number, number, 0 | 1 | 2][] = [
    [0, 0, 0, 1, 0],
    [0.68, -0.3, 0.38, 0.6, 1],
    [-0.66, -0.24, -0.3, 0.64, 2],
    [-0.32, -0.34, 0.62, 0.52, 1],
    [0.34, -0.2, -0.64, 0.56, 2],
    [0.1, 0.62, 0.08, 0.58, 1],
  ];
  return (
    <group position={[0, y, 0]}>
      {clumps.map(([cx, cy, cz, r, c], i) => (
        <mesh key={i} position={[cx * size, cy * size, cz * size]} castShadow receiveShadow>
          <icosahedronGeometry args={[r * size, 1]} />
          <meshStandardMaterial color={colors[c]} roughness={0.9} flatShading />
        </mesh>
      ))}
    </group>
  );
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
        <Limb from={[0, 0, 0]} to={[0, 2.1, 0]} r0={0.34} r1={0.2} color="#69452a" />
        <Limb from={[0, 1.35, 0]} to={[0.6, 2.15, 0.35]} r0={0.14} r1={0.08} color="#69452a" />
        <Limb from={[0, 1.5, 0]} to={[-0.6, 2.2, -0.3]} r0={0.14} r1={0.08} color="#69452a" />
        <Crown y={2.55} size={1.08} colors={["#4a8240", "#5d964b", "#3d7038"]} />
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

const PALM_TRUNK: [number, number, number][] = [
  [0, 0, 0],
  [0.08, 1.25, 0.06],
  [0.26, 2.45, 0.2],
  [0.52, 3.55, 0.4],
];

function RainforestProp({ variant }: { variant: number }) {
  if (variant === 0) {
    // Curved tropical palm tree with arching fronds
    return (
      <group>
        {PALM_TRUNK.slice(1).map((to, i) => (
          <Limb
            key={i}
            from={PALM_TRUNK[i]!}
            to={to}
            r0={0.25 - i * 0.04}
            r1={0.21 - i * 0.04}
            color={i % 2 ? "#8a603b" : "#7d5634"}
          />
        ))}
        <group position={PALM_TRUNK[PALM_TRUNK.length - 1]!}>
          {[0, 2.1, 4.2].map((a) => (
            <mesh key={a} position={[Math.cos(a) * 0.18, -0.1, Math.sin(a) * 0.18]} castShadow>
              <sphereGeometry args={[0.15, 8, 8]} />
              <meshStandardMaterial color="#634022" roughness={0.9} />
            </mesh>
          ))}
          {Array.from({ length: 7 }).map((_, i) => (
            <group key={i} rotation={[0, (i / 7) * Math.PI * 2, 0]}>
              {/* Each frond rises, then droops: two joined blades */}
              <mesh
                position={[0.5, 0.14, 0]}
                rotation={[0, 0, 0.28]}
                scale={[1, 0.09, 0.4]}
                castShadow
              >
                <sphereGeometry args={[0.55, 8, 6]} />
                <meshStandardMaterial color={i % 2 ? "#248f48" : "#2fa652"} roughness={0.8} />
              </mesh>
              <mesh
                position={[1.28, 0.04, 0]}
                rotation={[0, 0, -0.5]}
                scale={[1, 0.09, 0.3]}
                castShadow
              >
                <sphereGeometry args={[0.52, 8, 6]} />
                <meshStandardMaterial color={i % 2 ? "#2fa652" : "#3cb860"} roughness={0.8} />
              </mesh>
            </group>
          ))}
        </group>
      </group>
    );
  }
  if (variant === 1) {
    // Broad emerald canopy tree with buttress roots
    return (
      <group>
        <Limb from={[0, 0, 0]} to={[0, 2.5, 0]} r0={0.3} r1={0.18} color="#5e4028" />
        {[0, 2.1, 4.2].map((a) => (
          <Limb
            key={a}
            from={[Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6]}
            to={[0, 0.8, 0]}
            r0={0.1}
            r1={0.14}
            color="#5e4028"
          />
        ))}
        <Crown y={2.9} size={1.1} colors={["#1f7a3f", "#2e9950", "#17663a"]} />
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
        <Limb from={[0, 0, 0]} to={[0, 1.6, 0]} r0={0.28} r1={0.18} color="#785634" />
        <Limb from={[0, 1.45, 0]} to={[-0.9, 2.55, 0.15]} r0={0.15} r1={0.09} color="#785634" />
        <Limb from={[0, 1.5, 0]} to={[0.85, 2.5, 0.3]} r0={0.14} r1={0.09} color="#785634" />
        <Limb from={[0, 1.55, 0]} to={[0.05, 2.6, -0.2]} r0={0.13} r1={0.09} color="#785634" />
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
  // Tall golden savannah grass bush: a dense fan of curved-looking blades
  return (
    <group>
      {Array.from({ length: 22 }).map((_, i) => {
        const a = i * 2.4;
        const reach = 0.12 + (i % 4) * 0.09;
        const height = 0.65 + (i % 5) * 0.13;
        return (
          <Limb
            key={i}
            from={[Math.cos(a) * reach * 0.4, 0, Math.sin(a) * reach * 0.4]}
            to={[Math.cos(a) * reach * 1.5, height, Math.sin(a) * reach * 1.5]}
            r0={0.045}
            r1={0.005}
            color={["#d9b44a", "#c79e3b", "#e6c566"][i % 3]!}
          />
        );
      })}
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
    // Wildflower clump: three stems, each with a bloom
    const bloom = variant === 11 ? "#f7d459" : "#f28aa8";
    return (
      <group>
        <Leaves color="#4e8a43" />
        {[
          [0, 0.44, 0],
          [0.17, 0.34, 0.08],
          [-0.12, 0.3, -0.14],
        ].map(([x, y, z], i) => (
          <group key={i}>
            <Limb from={[0, 0, 0]} to={[x!, y!, z!]} r0={0.018} r1={0.014} color="#5d964b" />
            <mesh position={[x!, y!, z!]} scale={[1, 0.6, 1]}>
              <icosahedronGeometry args={[0.085, 1]} />
              <meshStandardMaterial color={bloom} roughness={0.7} />
            </mesh>
          </group>
        ))}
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
        <Leaves color="#27994b" />
        {variant === 10 && (
          <mesh position={[0, 0.3, 0]}>
            <icosahedronGeometry args={[0.12, 1]} />
            <meshStandardMaterial color="#ff9f2e" roughness={0.6} />
          </mesh>
        )}
      </group>
    );
  }
  // Grassland: a tuft of separate golden blades, some with a seed head
  return (
    <group>
      {[0, 1.3, 2.5, 3.8, 5].map((a, i) => (
        <Limb
          key={a}
          from={[Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05]}
          to={[Math.cos(a) * 0.22, 0.38 + (i % 2) * 0.16, Math.sin(a) * 0.22]}
          r0={0.035}
          r1={0.004}
          color={i % 2 ? "#e0bc55" : "#c9a23f"}
        />
      ))}
      {variant === 11 && (
        <mesh position={[0.02, 0.46, 0]}>
          <sphereGeometry args={[0.07, 8, 8]} />
          <meshStandardMaterial color="#ff8c42" />
        </mesh>
      )}
    </group>
  );
}

/** A rosette of pointed leaves lifting away from the ground. */
function Leaves({ color }: { color: string }) {
  return (
    <>
      {[0, 1.26, 2.5, 3.77, 5.03].map((a) => (
        <group key={a} rotation={[0, a, 0]}>
          <mesh position={[0.17, 0.1, 0]} rotation={[0, 0, 0.45]} scale={[1, 0.16, 0.45]}>
            <icosahedronGeometry args={[0.22, 1]} />
            <meshStandardMaterial color={color} roughness={0.82} />
          </mesh>
        </group>
      ))}
    </>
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

/** Turns a large prop see-through while it hides the detective. */
function SeeThrough({
  prop,
  getPlayerPos,
  children,
}: {
  prop: PlacedProp;
  getPlayerPos: () => THREE.Vector3 | null;
  children: ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  const faded = useRef(false);

  useFrame(({ camera }) => {
    const p = getPlayerPos();
    if (!p || !group.current) return;
    const hide = blocksView(prop, camera.position.x, camera.position.z, p.x, p.z);
    if (hide === faded.current) return;
    faded.current = hide;
    group.current.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      const material = node.material as THREE.Material;
      material.transparent = hide;
      material.opacity = hide ? 0.22 : 1;
      material.depthWrite = !hide;
      material.needsUpdate = true;
    });
  });

  return (
    <group ref={group} rotation={[0, prop.rot, 0]} scale={prop.scale}>
      {children}
    </group>
  );
}

export function BiomeProps({
  habitat,
  getPlayerPos,
}: {
  habitat: Habitat;
  getPlayerPos: () => THREE.Vector3 | null;
}) {
  return (
    <group>
      <BiomePond habitat={habitat} />
      {PROPS.filter((item) => item.habitat === habitat).map((item, i) => (
        <group key={i} position={[item.x, item.y, item.z]}>
          <GroundShade r={item.large ? item.r * 0.95 : item.r} opacity={item.large ? 0.3 : 0.2} />
          {!item.large ? (
            <group rotation={[0, item.rot, 0]} scale={item.scale}>
              <SmallDetail habitat={habitat} variant={item.variant} />
            </group>
          ) : (
            <SeeThrough prop={item} getPlayerPos={getPlayerPos}>
              {habitat === "woodland" ? (
                <WoodlandTree variant={item.variant} />
              ) : habitat === "arctic" ? (
                <ArcticProp variant={item.variant} />
              ) : habitat === "rainforest" ? (
                <RainforestProp variant={item.variant} />
              ) : (
                <GrasslandProp variant={item.variant} />
              )}
            </SeeThrough>
          )}
        </group>
      ))}
    </group>
  );
}
