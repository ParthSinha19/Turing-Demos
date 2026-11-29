import { useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import { useGameStore } from "../state/useGameStore";
import { ACTIVITY_META, ACTIVITY_ORDER } from "../data/activityMeta";

type Topic = "mystery" | "tips" | "about" | null;

/** Picks Oliver's greeting based on how far through the investigation the player is. */
function useOliverGreeting() {
  const completed = useGameStore((s) => s.completedActivities);
  const scannerTrained = useGameStore((s) => s.scannerTrained);

  return useMemo(() => {
    const done = new Set(completed);
    const restored = done.has("restore-mission");
    const nextUp = ACTIVITY_ORDER.find((id) => !done.has(id));

    if (restored) {
      return "You did it — the Wildlife Scanner is purring away again! The whole sanctuary owes you one, detective.";
    }
    if (scannerTrained && !done.has("restore-mission")) {
      return "The scanner's trained up nicely — head back and let's put it to work restoring the sanctuary's records!";
    }
    if (completed.length === 0) {
      return "Welcome, detective! Our scanner's gone wonky — explore the sanctuary, meet the animals, and let's investigate some patterns together.";
    }
    if (completed.length >= 7) {
      return "You've cracked every pattern puzzle in the sanctuary! Time to put that scanner through its paces.";
    }
    if (nextUp) {
      return `Great progress, detective — ${completed.length} case${completed.length === 1 ? "" : "s"} solved! Why not try ${ACTIVITY_META[nextUp].title} next?`;
    }
    return "Keep exploring, detective — there's always another clue in the woods.";
  }, [completed, scannerTrained]);
}

function useOliverTip() {
  const completed = useGameStore((s) => s.completedActivities);
  return useMemo(() => {
    const done = new Set(completed);
    const nextUp = ACTIVITY_ORDER.find((id) => !done.has(id));
    if (!nextUp)
      return "You've tried everything — go give a few animals a visit, they love a chat!";
    const meta = ACTIVITY_META[nextUp];
    return `Look for the ${meta.icon} marker to find ${meta.title} — it's the next unsolved case waiting for you.`;
  }, [completed]);
}

/**
 * Oliver the Detective Owl — perched on a carved wooden stump near the Research Centre.
 * Detailed storybook owl with feathery ear tufts, heart-shaped facial disc, big golden eyes,
 * round brass spectacles, miniature deerstalker detective hat, crimson bow tie,
 * and warm parchment speech bubble. His dialogue is contextual to the player's progress,
 * and he offers a short menu of follow-up topics once approached.
 */
export function Oliver({
  position,
  getPlayerPos,
}: {
  position: [number, number, number];
  getPlayerPos: () => THREE.Vector3 | null;
}) {
  const headRef = useRef<THREE.Group>(null);
  const owlRef = useRef<THREE.Group>(null);
  const leftWingRef = useRef<THREE.Mesh>(null);
  const rightWingRef = useRef<THREE.Mesh>(null);
  const [near, setNear] = useState(false);
  const [talking, setTalking] = useState(false);
  const [topic, setTopic] = useState<Topic>(null);
  const nearRef = useRef(false);
  const reactUntilRef = useRef(0);
  const modalOpen = useGameStore((s) => s.scene.kind !== "sanctuary");
  const registerOliverGreeting = useGameStore((s) => s.registerOliverGreeting);
  const greeting = useOliverGreeting();
  const tip = useOliverTip();

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    if (owlRef.current) {
      owlRef.current.position.y = 0.68 + Math.sin(t * 2.0) * 0.025;
    }
    const reacting = t < reactUntilRef.current;
    const reactPulse = reacting ? Math.sin((reactUntilRef.current - t) * 40) * 0.22 : 0;
    if (headRef.current) {
      headRef.current.rotation.y = Math.sin(t * 0.75) * 0.32 + (reacting ? 0.3 : 0);
      headRef.current.rotation.z = Math.sin(t * 1.15) * 0.07 + reactPulse;
    }
    const ruffle = Math.sin(t * (reacting ? 9 : 2.2)) * (reacting ? 0.22 : 0.08);
    if (leftWingRef.current) leftWingRef.current.rotation.z = 0.18 + ruffle;
    if (rightWingRef.current) rightWingRef.current.rotation.z = -0.18 - ruffle;

    const p = getPlayerPos();
    if (!p) return;
    const d = Math.hypot(p.x - position[0], p.z - position[2]);
    const isNear = d < 4.0;
    if (isNear !== nearRef.current) {
      nearRef.current = isNear;
      setNear(isNear);
      if (isNear) {
        // A little startled flutter + head-snap the moment the player arrives.
        reactUntilRef.current = t + 0.5;
        registerOliverGreeting();
      } else {
        setTalking(false);
        setTopic(null);
      }
    }
  });

  const topicLine: Record<Exclude<Topic, null>, string> = {
    mystery:
      "Here's the case: the Wildlife Scanner used to recognise every animal in the sanctuary by sight. Now it's guessing wrong constantly. I think it forgot how to spot patterns — footprints, features, families — so we're re-teaching it, one investigation at a time.",
    tips: tip,
    about:
      "Me? I'm just an old owl with sharp eyes and a love of a good mystery. I've watched over this sanctuary for years — ask any fox or otter, they'll vouch for me. Mostly.",
  };

  return (
    <group position={position} rotation={[0, -0.35, 0]}>
      {/* Carved wooden perch stump */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.42, 0.52, 0.68, 9]} />
        <meshStandardMaterial color="#6e472a" roughness={0.92} />
      </mesh>
      <mesh position={[0, 0.69, 0]} receiveShadow>
        <cylinderGeometry args={[0.4, 0.4, 0.05, 9]} />
        <meshStandardMaterial color="#b38756" roughness={0.85} />
      </mesh>

      {/* Oliver the Detective Owl */}
      <group
        ref={owlRef}
        position={[0, 0.68, 0]}
        scale={1.18}
        onClick={(e) => {
          e.stopPropagation();
          setTalking((v) => !v);
          setTopic(null);
        }}
      >
        {/* Talons */}
        {[-0.14, 0.14].map((tx, i) => (
          <mesh key={i} position={[tx, 0.05, 0.08]}>
            <boxGeometry args={[0.12, 0.07, 0.18]} />
            <meshStandardMaterial color="#dfa038" roughness={0.7} />
          </mesh>
        ))}

        {/* Plump feathered body */}
        <mesh position={[0, 0.48, 0]} castShadow>
          <capsuleGeometry args={[0.34, 0.36, 8, 12]} />
          <meshStandardMaterial color="#87603e" roughness={0.85} />
        </mesh>

        {/* Warm cream belly plumage */}
        <mesh position={[0, 0.44, 0.19]} scale={[0.84, 0.9, 0.55]}>
          <sphereGeometry args={[0.31, 10, 10]} />
          <meshStandardMaterial color="#f5e7cb" roughness={0.88} />
        </mesh>

        {/* Tiny crimson detective bow tie */}
        <group position={[0, 0.72, 0.32]}>
          <mesh position={[-0.08, 0, 0]} rotation={[0, 0, 0.2]}>
            <coneGeometry args={[0.07, 0.14, 4]} />
            <meshStandardMaterial color="#b83b32" roughness={0.75} />
          </mesh>
          <mesh position={[0.08, 0, 0]} rotation={[0, 0, -0.2]}>
            <coneGeometry args={[0.07, 0.14, 4]} />
            <meshStandardMaterial color="#b83b32" roughness={0.75} />
          </mesh>
          <mesh>
            <sphereGeometry args={[0.04, 7, 7]} />
            <meshStandardMaterial color="#962b23" />
          </mesh>
        </group>

        {/* Folded feathered wings */}
        <mesh
          ref={leftWingRef}
          position={[-0.36, 0.48, -0.02]}
          scale={[0.38, 1.05, 0.72]}
          castShadow
        >
          <sphereGeometry args={[0.32, 8, 8]} />
          <meshStandardMaterial color="#6e4b2e" roughness={0.85} />
        </mesh>
        <mesh
          ref={rightWingRef}
          position={[0.36, 0.48, -0.02]}
          scale={[0.38, 1.05, 0.72]}
          castShadow
        >
          <sphereGeometry args={[0.32, 8, 8]} />
          <meshStandardMaterial color="#6e4b2e" roughness={0.85} />
        </mesh>

        {/* Head with golden eyes, round brass spectacles & miniature detective hat */}
        <group ref={headRef} position={[0, 0.96, 0.04]}>
          <mesh castShadow>
            <sphereGeometry args={[0.3, 14, 14]} />
            <meshStandardMaterial color="#87603e" roughness={0.82} />
          </mesh>
          {/* Cream facial discs */}
          {[-0.11, 0.11].map((dx, i) => (
            <mesh key={i} position={[dx, 0.01, 0.21]} scale={[1, 1, 0.45]}>
              <sphereGeometry args={[0.14, 10, 10]} />
              <meshStandardMaterial color="#f5e9d0" roughness={0.85} />
            </mesh>
          ))}
          {/* Ear tufts */}
          <mesh position={[-0.2, 0.26, 0.02]} rotation={[0, 0, 0.35]} castShadow>
            <coneGeometry args={[0.075, 0.2, 6]} />
            <meshStandardMaterial color="#6e4b2e" roughness={0.85} />
          </mesh>
          <mesh position={[0.2, 0.26, 0.02]} rotation={[0, 0, -0.35]} castShadow>
            <coneGeometry args={[0.075, 0.2, 6]} />
            <meshStandardMaterial color="#6e4b2e" roughness={0.85} />
          </mesh>
          {/* Big golden owl eyes + round brass spectacles */}
          {[-0.12, 0.12].map((ex, i) => (
            <group key={i} position={[ex, 0.03, 0.26]}>
              <mesh>
                <sphereGeometry args={[0.072, 10, 10]} />
                <meshStandardMaterial color="#f0a82e" roughness={0.25} />
              </mesh>
              <mesh position={[0, 0, 0.045]}>
                <sphereGeometry args={[0.042, 8, 8]} />
                <meshStandardMaterial color="#181412" roughness={0.12} />
              </mesh>
              <mesh position={[0.016, 0.02, 0.075]}>
                <sphereGeometry args={[0.015, 6, 6]} />
                <meshStandardMaterial color="#ffffff" emissive="#ffffff" emissiveIntensity={0.5} />
              </mesh>
              {/* Brass spectacle rim */}
              <mesh position={[0, 0, 0.065]}>
                <torusGeometry args={[0.095, 0.015, 8, 18]} />
                <meshStandardMaterial color="#e0b548" metalness={0.75} roughness={0.25} />
              </mesh>
            </group>
          ))}
          {/* Spectacles bridge */}
          <mesh position={[0, 0.04, 0.325]}>
            <boxGeometry args={[0.08, 0.018, 0.018]} />
            <meshStandardMaterial color="#e0b548" metalness={0.75} roughness={0.25} />
          </mesh>
          {/* Curved beak */}
          <mesh position={[0, -0.06, 0.3]} rotation={[Math.PI / 2 + 0.25, 0, 0]}>
            <coneGeometry args={[0.06, 0.14, 6]} />
            <meshStandardMaterial color="#e69d2c" roughness={0.5} />
          </mesh>
          {/* Miniature Detective Deerstalker Hat */}
          <group position={[0, 0.24, 0]} rotation={[0.06, 0, -0.08]}>
            <mesh castShadow>
              <sphereGeometry args={[0.21, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
              <meshStandardMaterial color="#6e5032" roughness={0.85} />
            </mesh>
            <mesh position={[0, 0.01, 0.18]} rotation={[0.15, 0, 0]}>
              <cylinderGeometry args={[0.13, 0.15, 0.03, 8]} />
              <meshStandardMaterial color="#593f26" roughness={0.88} />
            </mesh>
            <mesh position={[0, 0.01, -0.17]} rotation={[-0.15, 0, 0]}>
              <cylinderGeometry args={[0.12, 0.14, 0.03, 8]} />
              <meshStandardMaterial color="#593f26" roughness={0.88} />
            </mesh>
          </group>
        </group>
      </group>

      {/* Keep <Html> mounted to avoid React 19 + Drei synchronous root unmount warnings */}
      <Html center position={[0.25, 3.1, 0]} zIndexRange={[12, 6]}>
        <div
          className="wd-speech-card"
          style={{ display: !modalOpen && (near || talking) ? "block" : "none" }}
        >
          <strong>Oliver the Detective Owl</strong>
          <p>{topic ? topicLine[topic] : greeting}</p>
          {talking && (
            <div className="wd-dialogue-options">
              <button
                type="button"
                className={`wd-dialogue-chip ${topic === "mystery" ? "active" : ""}`}
                onClick={() => setTopic("mystery")}
              >
                What&apos;s the mystery?
              </button>
              <button
                type="button"
                className={`wd-dialogue-chip ${topic === "tips" ? "active" : ""}`}
                onClick={() => setTopic("tips")}
              >
                Any tips?
              </button>
              <button
                type="button"
                className={`wd-dialogue-chip ${topic === "about" ? "active" : ""}`}
                onClick={() => setTopic("about")}
              >
                Tell me about yourself
              </button>
            </div>
          )}
        </div>
      </Html>
    </group>
  );
}
