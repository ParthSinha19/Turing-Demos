import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Animal } from "../../data/animals";

const SIZE_SCALE: Record<Animal["size"], number> = {
  small: 0.72,
  medium: 1.0,
  large: 1.38,
};

/** Cute glossy storybook eye with white sclera, dark pupil, and bright catchlight. */
function StorybookEyes({
  y,
  z,
  spread = 0.12,
  scale = 1,
  irisColor = "#1f1916",
}: {
  y: number;
  z: number;
  spread?: number;
  scale?: number;
  irisColor?: string;
}) {
  return (
    <>
      {[-spread, spread].map((x, i) => (
        <group key={i} position={[x, y, z]} scale={scale}>
          <mesh>
            <sphereGeometry args={[0.056, 8, 8]} />
            <meshStandardMaterial color="#fffdf7" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.032]}>
            <sphereGeometry args={[0.038, 8, 8]} />
            <meshStandardMaterial color={irisColor} roughness={0.12} />
          </mesh>
          <mesh position={[0.014, 0.016, 0.062]}>
            <sphereGeometry args={[0.013, 6, 6]} />
            <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.45} />
          </mesh>
        </group>
      ))}
    </>
  );
}

/**
 * Charming, expressive storybook low-poly animal models tailored per species.
 * Every animal has distinct silhouette, glossy eyes, snout/beak/trunk, ears/wings/tail,
 * and lively idle animations (breathing bob, ear twitches, tail wags, wing flaps).
 */
export function AnimalModel({ animal, animated = true }: { animal: Animal; animated?: boolean }) {
  const rootRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Group>(null);
  const rightWingRef = useRef<THREE.Group>(null);
  const leftEarRef = useRef<THREE.Mesh>(null);
  const rightEarRef = useRef<THREE.Mesh>(null);
  const seed = useRef((animal.id.charCodeAt(0) * 1.7 + animal.name.length) % 10);

  useFrame((state) => {
    if (!animated) return;
    const t = state.clock.elapsedTime + seed.current;

    if (rootRef.current) {
      const isHopper = animal.movement.includes("hopping");
      const isFlyer = animal.movement.includes("flying");
      const isWaddler = animal.movement.includes("waddling");
      const bob = isHopper
        ? Math.pow(Math.max(0, Math.sin(t * 3.2)), 2) * 0.24
        : isFlyer
          ? Math.sin(t * 2.6) * 0.14 + 0.28
          : Math.sin(t * 2.4) * 0.032;
      rootRef.current.position.y = bob;
      rootRef.current.rotation.z = isWaddler ? Math.sin(t * 3.5) * 0.08 : 0;
    }

    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.9) * 0.22;
      headRef.current.rotation.z = Math.sin(t * 1.3 + 1) * 0.06;
    }

    if (tailRef.current) {
      tailRef.current.rotation.y = Math.sin(t * 4.2) * 0.28;
    }

    // Occasional lively ear twitch
    const twitch = Math.pow(Math.max(0, Math.sin(t * 1.8)), 14) * 0.28;
    if (leftEarRef.current) leftEarRef.current.rotation.z = 0.15 + twitch;
    if (rightEarRef.current) rightEarRef.current.rotation.z = -0.15 - twitch * 0.5;

    if (leftWingRef.current && rightWingRef.current) {
      const flap = animal.movement.includes("flying")
        ? Math.sin(t * 8.5) * 0.55
        : Math.sin(t * 2.2) * 0.12;
      leftWingRef.current.rotation.z = 0.28 + flap;
      rightWingRef.current.rotation.z = -0.28 - flap;
    }
  });

  const scale = SIZE_SCALE[animal.size];
  const id = animal.id;

  // Special silhouettes for birds, seal, frog, elephant, giraffe, lion, zebra, rabbit, hedgehog, fox, etc.
  if (id === "penguin" || id === "parrot" || id === "toucan" || id === "owl") {
    const isPenguin = id === "penguin";
    const isToucan = id === "toucan";
    const isParrot = id === "parrot";
    return (
      <group ref={rootRef} scale={scale}>
        {/* Plump upright bird torso */}
        <mesh position={[0, 0.52, 0]} castShadow>
          <capsuleGeometry args={[0.3, 0.38, 8, 12]} />
          <meshStandardMaterial color={animal.color} roughness={0.78} />
        </mesh>
        {/* Cozy pale belly patch */}
        <mesh position={[0, 0.48, 0.18]} scale={[0.78, 0.92, 0.58]}>
          <sphereGeometry args={[0.28, 10, 10]} />
          <meshStandardMaterial
            color={isParrot ? "#f5d742" : animal.accentColor}
            roughness={0.82}
          />
        </mesh>
        {/* Feet */}
        {[-0.12, 0.12].map((fx, i) => (
          <mesh key={i} position={[fx, 0.06, 0.08]} castShadow>
            <boxGeometry args={[0.14, 0.08, 0.22]} />
            <meshStandardMaterial color="#e89a35" roughness={0.75} />
          </mesh>
        ))}
        {/* Animated wings */}
        <group ref={leftWingRef} position={[-0.29, 0.58, 0]}>
          <mesh position={[-0.1, -0.08, 0]} scale={[0.38, 1.0, 0.65]} castShadow>
            <sphereGeometry args={[0.28, 8, 8]} />
            <meshStandardMaterial
              color={isParrot ? animal.accentColor : animal.color}
              roughness={0.8}
            />
          </mesh>
        </group>
        <group ref={rightWingRef} position={[0.29, 0.58, 0]}>
          <mesh position={[0.1, -0.08, 0]} scale={[0.38, 1.0, 0.65]} castShadow>
            <sphereGeometry args={[0.28, 8, 8]} />
            <meshStandardMaterial
              color={isParrot ? animal.accentColor : animal.color}
              roughness={0.8}
            />
          </mesh>
        </group>
        {/* Tail feathers */}
        <mesh position={[0, 0.28, -0.32]} rotation={[-0.55, 0, 0]} castShadow>
          <coneGeometry args={[0.12, 0.36, 6]} />
          <meshStandardMaterial color={isParrot ? "#3498db" : animal.color} roughness={0.8} />
        </mesh>
        {/* Head */}
        <group ref={headRef} position={[0, 0.96, 0.04]}>
          <mesh castShadow>
            <sphereGeometry args={[0.25, 12, 12]} />
            <meshStandardMaterial color={animal.color} roughness={0.76} />
          </mesh>
          {isParrot && (
            <mesh position={[0, 0.24, 0.04]} rotation={[-0.25, 0, 0]}>
              <coneGeometry args={[0.07, 0.18, 6]} />
              <meshStandardMaterial color="#e74c3c" roughness={0.7} />
            </mesh>
          )}
          <StorybookEyes
            y={0.04}
            z={0.19}
            spread={0.11}
            irisColor={id === "owl" ? "#d68d1e" : "#1f1916"}
          />
          {/* Distinct Beak */}
          <mesh
            position={[0, -0.03, isToucan ? 0.36 : 0.25]}
            rotation={[Math.PI / 2, 0, 0]}
            castShadow
          >
            <coneGeometry args={[isToucan ? 0.11 : 0.075, isToucan ? 0.44 : 0.2, 7]} />
            <meshStandardMaterial
              color={isToucan ? "#f59e0b" : isPenguin ? "#f39c12" : "#e8a838"}
              roughness={0.5}
            />
          </mesh>
          {isToucan && (
            <mesh position={[0, -0.03, 0.56]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.055, 0.1, 7]} />
              <meshStandardMaterial color="#e74c3c" roughness={0.5} />
            </mesh>
          )}
        </group>
      </group>
    );
  }

  if (id === "frog") {
    return (
      <group ref={rootRef} scale={scale}>
        {/* Squat round amphibian body */}
        <mesh position={[0, 0.26, 0]} scale={[1.15, 0.72, 1.1]} castShadow>
          <sphereGeometry args={[0.34, 12, 10]} />
          <meshStandardMaterial color={animal.color} roughness={0.38} />
        </mesh>
        {/* Golden belly */}
        <mesh position={[0, 0.18, 0.12]} scale={[0.9, 0.48, 0.85]}>
          <sphereGeometry args={[0.28, 10, 8]} />
          <meshStandardMaterial color={animal.accentColor} roughness={0.45} />
        </mesh>
        {/* Big perched frog eyes */}
        {[-0.17, 0.17].map((ex, i) => (
          <group key={i} position={[ex, 0.48, 0.2]}>
            <mesh castShadow>
              <sphereGeometry args={[0.11, 10, 10]} />
              <meshStandardMaterial color={animal.color} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0.02, 0.08]}>
              <sphereGeometry args={[0.06, 8, 8]} />
              <meshStandardMaterial color="#fff8c9" roughness={0.2} />
            </mesh>
            <mesh position={[0, 0.02, 0.12]}>
              <sphereGeometry args={[0.036, 8, 8]} />
              <meshStandardMaterial color="#181818" roughness={0.1} />
            </mesh>
          </group>
        ))}
        {/* Folded hopping hind legs & webbed feet */}
        {[-0.32, 0.32].map((lx, i) => (
          <group key={i} position={[lx, 0.16, -0.14]}>
            <mesh scale={[0.65, 0.7, 1.15]} castShadow>
              <sphereGeometry args={[0.2, 8, 8]} />
              <meshStandardMaterial color="#1e944e" roughness={0.4} />
            </mesh>
            <mesh position={[lx * 0.2, -0.12, 0.16]}>
              <boxGeometry args={[0.18, 0.04, 0.22]} />
              <meshStandardMaterial color={animal.accentColor} roughness={0.5} />
            </mesh>
          </group>
        ))}
      </group>
    );
  }

  if (id === "seal") {
    return (
      <group ref={rootRef} scale={scale}>
        {/* Streamlined reclining seal body */}
        <mesh position={[0, 0.3, 0]} rotation={[Math.PI / 2 - 0.18, 0, 0]} castShadow>
          <capsuleGeometry args={[0.3, 0.65, 8, 12]} />
          <meshStandardMaterial color={animal.color} roughness={0.48} />
        </mesh>
        {/* Flippers */}
        {[-0.34, 0.34].map((fx, i) => (
          <mesh
            key={i}
            position={[fx, 0.14, 0.2]}
            rotation={[0.1, fx > 0 ? -0.5 : 0.5, fx > 0 ? -0.25 : 0.25]}
            castShadow
          >
            <boxGeometry args={[0.32, 0.07, 0.18]} />
            <meshStandardMaterial color="#4e5563" roughness={0.5} />
          </mesh>
        ))}
        {/* Split tail fin */}
        <group ref={tailRef} position={[0, 0.16, -0.58]}>
          <mesh position={[-0.12, 0, -0.12]} rotation={[0, 0.3, 0]}>
            <boxGeometry args={[0.18, 0.06, 0.32]} />
            <meshStandardMaterial color="#4e5563" roughness={0.5} />
          </mesh>
          <mesh position={[0.12, 0, -0.12]} rotation={[0, -0.3, 0]}>
            <boxGeometry args={[0.18, 0.06, 0.32]} />
            <meshStandardMaterial color="#4e5563" roughness={0.5} />
          </mesh>
        </group>
        {/* Cute seal head & whiskered muzzle */}
        <group ref={headRef} position={[0, 0.58, 0.48]}>
          <mesh castShadow>
            <sphereGeometry args={[0.24, 12, 12]} />
            <meshStandardMaterial color={animal.color} roughness={0.45} />
          </mesh>
          <mesh position={[0, -0.05, 0.2]}>
            <sphereGeometry args={[0.11, 8, 8]} />
            <meshStandardMaterial color={animal.accentColor} roughness={0.55} />
          </mesh>
          <mesh position={[0, -0.01, 0.29]}>
            <sphereGeometry args={[0.042, 7, 7]} />
            <meshStandardMaterial color="#1f1e22" roughness={0.2} />
          </mesh>
          <StorybookEyes y={0.05} z={0.18} spread={0.11} />
        </group>
      </group>
    );
  }

  // Quadruped mammals — tailored traits per species!
  const isGiraffe = id === "giraffe";
  const isElephant = id === "elephant";
  const isLion = id === "lion";
  const isZebra = id === "zebra";
  const isDeer = id === "deer";
  const isRabbit = id === "rabbit";
  const isHedgehog = id === "hedgehog";
  const isFox = id === "fox" || id === "arctic-fox";
  const isSquirrel = id === "squirrel";
  const isBear = id === "polar-bear";
  const isMonkey = id === "monkey";

  const legHeight = isGiraffe ? 0.72 : isDeer || isZebra ? 0.52 : isHedgehog ? 0.16 : 0.38;
  const bodyY = legHeight + (isElephant ? 0.42 : 0.26);
  const bodyRadius = isElephant ? 0.44 : isBear ? 0.38 : isHedgehog ? 0.34 : 0.28;
  const bodyLength = isElephant ? 0.56 : isHedgehog ? 0.28 : 0.54;
  const headY = isGiraffe
    ? bodyY + 1.12
    : isDeer
      ? bodyY + 0.56
      : isElephant
        ? bodyY + 0.2
        : bodyY + 0.34;
  const headZ = isGiraffe ? 0.52 : isHedgehog ? 0.36 : 0.48;

  return (
    <group ref={rootRef} scale={scale}>
      {/* Legs */}
      {[-0.18, 0.18].map((lx, si) =>
        [0.28, -0.28].map((lz, fi) => (
          <mesh
            key={`${si}-${fi}`}
            position={[lx * (isElephant ? 1.3 : 1), legHeight / 2, lz * (isHedgehog ? 0.65 : 1)]}
            castShadow
          >
            <cylinderGeometry
              args={[isElephant ? 0.11 : 0.065, isElephant ? 0.12 : 0.055, legHeight, 8]}
            />
            <meshStandardMaterial
              color={isZebra ? "#f6f6f2" : isFox ? "#3d2b22" : animal.color}
              roughness={0.82}
            />
          </mesh>
        )),
      )}

      {/* Body */}
      <mesh position={[0, bodyY, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <capsuleGeometry args={[bodyRadius, bodyLength, 8, 12]} />
        <meshStandardMaterial color={isZebra ? "#f8f7f2" : animal.color} roughness={0.82} />
      </mesh>

      {/* Zebra stripes */}
      {isZebra &&
        [-0.22, -0.05, 0.12, 0.28].map((sz, i) => (
          <mesh key={i} position={[0, bodyY + 0.02, sz]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[bodyRadius + 0.012, bodyRadius + 0.012, 0.08, 12]} />
            <meshStandardMaterial color="#1f1e22" roughness={0.8} />
          </mesh>
        ))}

      {/* Giraffe spots + tall neck */}
      {isGiraffe && (
        <>
          <mesh position={[0, bodyY + 0.55, 0.36]} rotation={[0.25, 0, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.18, 1.05, 8]} />
            <meshStandardMaterial color={animal.color} roughness={0.8} />
          </mesh>
          {(
            [
              [-0.24, bodyY + 0.05, 0.1],
              [0.24, bodyY + 0.08, -0.1],
              [0.14, bodyY + 0.45, 0.34],
              [-0.12, bodyY + 0.72, 0.42],
            ] as [number, number, number][]
          ).map(([sx, sy, sz], i) => (
            <mesh key={i} position={[sx, sy, sz]}>
              <sphereGeometry args={[0.09, 7, 7]} />
              <meshStandardMaterial color={animal.accentColor} roughness={0.85} />
            </mesh>
          ))}
        </>
      )}

      {/* Deer graceful neck */}
      {isDeer && (
        <mesh position={[0, bodyY + 0.28, 0.35]} rotation={[0.3, 0, 0]} castShadow>
          <cylinderGeometry args={[0.11, 0.15, 0.48, 8]} />
          <meshStandardMaterial color={animal.color} roughness={0.82} />
        </mesh>
      )}

      {/* Hedgehog cozy spine shell */}
      {isHedgehog && (
        <group position={[0, bodyY + 0.08, -0.06]}>
          <mesh scale={[1.1, 0.92, 1.15]} castShadow>
            <dodecahedronGeometry args={[0.35, 0]} />
            <meshStandardMaterial color="#594a3e" roughness={0.95} flatShading />
          </mesh>
        </group>
      )}

      {/* Head & species features */}
      <group ref={headRef} position={[0, headY, headZ]}>
        {/* Lion lush storybook mane */}
        {isLion && (
          <mesh position={[0, 0.02, -0.08]} scale={[1.15, 1.15, 0.72]} castShadow>
            <dodecahedronGeometry args={[0.38, 1]} />
            <meshStandardMaterial color={animal.accentColor} roughness={0.9} />
          </mesh>
        )}

        <mesh castShadow>
          <sphereGeometry args={[isElephant ? 0.33 : 0.24, 12, 12]} />
          <meshStandardMaterial
            color={isZebra ? "#f8f7f2" : isHedgehog ? animal.accentColor : animal.color}
            roughness={0.78}
          />
        </mesh>

        <StorybookEyes y={0.05} z={isElephant ? 0.26 : 0.19} spread={isElephant ? 0.16 : 0.11} />

        {/* Snout / Trunk */}
        {isElephant ? (
          <group position={[0, -0.06, 0.3]}>
            <mesh rotation={[0.35, 0, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.065, 0.45, 8]} />
              <meshStandardMaterial color={animal.color} roughness={0.82} />
            </mesh>
            <mesh position={[0, -0.26, 0.14]} rotation={[-0.35, 0, 0]} castShadow>
              <cylinderGeometry args={[0.065, 0.05, 0.24, 8]} />
              <meshStandardMaterial color={animal.color} roughness={0.82} />
            </mesh>
            {/* Cute ivory tusks */}
            {[-0.14, 0.14].map((tx, i) => (
              <mesh key={i} position={[tx, -0.1, 0.1]} rotation={[0.9, tx > 0 ? 0.2 : -0.2, 0]}>
                <coneGeometry args={[0.036, 0.22, 6]} />
                <meshStandardMaterial color="#fcf7e8" roughness={0.4} />
              </mesh>
            ))}
          </group>
        ) : (
          <group position={[0, -0.04, 0.22]}>
            <mesh scale={isFox ? [0.85, 0.72, 1.35] : [1, 0.82, 1]}>
              <sphereGeometry args={[0.115, 8, 8]} />
              <meshStandardMaterial
                color={isZebra ? "#2b2a2f" : animal.accentColor}
                roughness={0.78}
              />
            </mesh>
            {/* Cute button nose */}
            <mesh position={[0, 0.03, isFox ? 0.14 : 0.1]}>
              <sphereGeometry args={[0.042, 7, 7]} />
              <meshStandardMaterial color={isRabbit ? "#f291a3" : "#221d1a"} roughness={0.25} />
            </mesh>
          </group>
        )}

        {/* Ears (with twitch animation!) */}
        {isElephant ? (
          <>
            <mesh
              ref={leftEarRef}
              position={[-0.34, 0.04, -0.04]}
              rotation={[0, 0.35, 0.15]}
              scale={[0.14, 0.9, 0.75]}
              castShadow
            >
              <sphereGeometry args={[0.38, 10, 10]} />
              <meshStandardMaterial color={animal.color} roughness={0.85} />
            </mesh>
            <mesh
              ref={rightEarRef}
              position={[0.34, 0.04, -0.04]}
              rotation={[0, -0.35, -0.15]}
              scale={[0.14, 0.9, 0.75]}
              castShadow
            >
              <sphereGeometry args={[0.38, 10, 10]} />
              <meshStandardMaterial color={animal.color} roughness={0.85} />
            </mesh>
          </>
        ) : isRabbit ? (
          <>
            <mesh
              ref={leftEarRef}
              position={[-0.1, 0.35, -0.02]}
              rotation={[-0.12, 0, 0.15]}
              castShadow
            >
              <capsuleGeometry args={[0.055, 0.3, 6, 8]} />
              <meshStandardMaterial color={animal.color} roughness={0.82} />
            </mesh>
            <mesh
              ref={rightEarRef}
              position={[0.1, 0.35, -0.02]}
              rotation={[-0.12, 0, -0.15]}
              castShadow
            >
              <capsuleGeometry args={[0.055, 0.3, 6, 8]} />
              <meshStandardMaterial color={animal.color} roughness={0.82} />
            </mesh>
          </>
        ) : isBear || isMonkey || isLion ? (
          <>
            <mesh ref={leftEarRef} position={[-0.19, 0.17, 0]} castShadow>
              <sphereGeometry args={[0.085, 8, 8]} />
              <meshStandardMaterial color={animal.color} roughness={0.82} />
            </mesh>
            <mesh ref={rightEarRef} position={[0.19, 0.17, 0]} castShadow>
              <sphereGeometry args={[0.085, 8, 8]} />
              <meshStandardMaterial color={animal.color} roughness={0.82} />
            </mesh>
          </>
        ) : (
          <>
            <mesh
              ref={leftEarRef}
              position={[-0.13, 0.24, -0.02]}
              rotation={[0, 0, 0.15]}
              castShadow
            >
              <coneGeometry args={[0.075, 0.2, 6]} />
              <meshStandardMaterial color={isZebra ? "#222" : animal.color} roughness={0.8} />
            </mesh>
            <mesh
              ref={rightEarRef}
              position={[0.13, 0.24, -0.02]}
              rotation={[0, 0, -0.15]}
              castShadow
            >
              <coneGeometry args={[0.075, 0.2, 6]} />
              <meshStandardMaterial color={isZebra ? "#222" : animal.color} roughness={0.8} />
            </mesh>
          </>
        )}

        {/* Deer antlers */}
        {isDeer && (
          <>
            {[-0.12, 0.12].map((ax, i) => (
              <group key={i} position={[ax, 0.25, -0.04]} rotation={[0, 0, ax > 0 ? -0.3 : 0.3]}>
                <mesh position={[0, 0.16, 0]} castShadow>
                  <cylinderGeometry args={[0.022, 0.032, 0.34, 6]} />
                  <meshStandardMaterial color="#d4be9a" roughness={0.8} />
                </mesh>
                <mesh
                  position={[ax > 0 ? 0.07 : -0.07, 0.22, 0.04]}
                  rotation={[0.3, 0, ax > 0 ? -0.6 : 0.6]}
                >
                  <cylinderGeometry args={[0.016, 0.022, 0.18, 6]} />
                  <meshStandardMaterial color="#d4be9a" roughness={0.8} />
                </mesh>
              </group>
            ))}
          </>
        )}

        {/* Giraffe ossicones */}
        {isGiraffe &&
          [-0.08, 0.08].map((ox, i) => (
            <mesh key={i} position={[ox, 0.26, -0.02]}>
              <cylinderGeometry args={[0.025, 0.03, 0.16, 6]} />
              <meshStandardMaterial color={animal.accentColor} />
            </mesh>
          ))}
      </group>

      {/* Distinct Tails (with gentle wag!) */}
      <group ref={tailRef} position={[0, bodyY + 0.05, -0.48]}>
        {isRabbit || isBear || isDeer ? (
          <mesh castShadow>
            <sphereGeometry args={[0.12, 8, 8]} />
            <meshStandardMaterial color={animal.accentColor} roughness={0.9} />
          </mesh>
        ) : isSquirrel ? (
          <group position={[0, 0.18, -0.14]} rotation={[-0.65, 0, 0]}>
            <mesh scale={[0.75, 1.35, 0.85]} castShadow>
              <sphereGeometry args={[0.26, 10, 10]} />
              <meshStandardMaterial color={animal.color} roughness={0.85} />
            </mesh>
          </group>
        ) : isFox ? (
          <group rotation={[0.85, 0, 0]}>
            <mesh position={[0, -0.16, 0]} castShadow>
              <capsuleGeometry args={[0.12, 0.36, 6, 8]} />
              <meshStandardMaterial color={animal.color} roughness={0.85} />
            </mesh>
            <mesh position={[0, -0.4, 0]}>
              <coneGeometry args={[0.11, 0.2, 8]} />
              <meshStandardMaterial color={animal.accentColor} roughness={0.85} />
            </mesh>
          </group>
        ) : isMonkey ? (
          <mesh position={[0, 0.18, -0.18]} rotation={[0.7, 0, 0]}>
            <torusGeometry args={[0.24, 0.04, 6, 12, Math.PI * 1.4]} />
            <meshStandardMaterial color={animal.color} roughness={0.85} />
          </mesh>
        ) : !isHedgehog ? (
          <group rotation={[0.6, 0, 0]}>
            <mesh position={[0, -0.18, 0]}>
              <cylinderGeometry args={[0.032, 0.028, 0.36, 6]} />
              <meshStandardMaterial color={isZebra ? "#222" : animal.color} />
            </mesh>
            <mesh position={[0, -0.38, 0]}>
              <sphereGeometry args={[0.07, 7, 7]} />
              <meshStandardMaterial color={isLion ? animal.accentColor : "#2b2520"} />
            </mesh>
          </group>
        ) : null}
      </group>
    </group>
  );
}
