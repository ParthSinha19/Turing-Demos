import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { Animal } from "../../data/animals";
import { AnimalModel } from "../animals/AnimalModel";
import { useGameStore } from "../../state/useGameStore";

/** Builds a detective-flavoured clue sentence from the animal's own data fields. */
function buildClue(animal: Animal): string {
  const parts = [
    `I'm covered in ${animal.covering}`,
    `I'm a ${animal.diet}`,
    `I get around by ${animal.movement[0]}`,
  ];
  if (animal.footprint) {
    parts.push(
      `my footprint has ${animal.footprint.toes} toes and is about ${animal.footprint.sizeCm}cm long — handy evidence for Forest Footprints`,
    );
  }
  return `Psst, detective — here's a clue: ${parts.join(", ")}. Jot that down, it might crack a case!`;
}

/**
 * An animal placed in the sanctuary that reacts when the player approaches,
 * auto-logs into the Detective Journal on approach, and opens a cozy
 * field-guide card on click with a choice between a fun fact and a clue
 * that feeds directly into the sanctuary's investigations.
 */
export function InteractableAnimal({
  animal,
  position,
  getPlayerPos,
}: {
  animal: Animal;
  position: [number, number, number];
  getPlayerPos: () => THREE.Vector3 | null;
}) {
  const [near, setNear] = useState(false);
  const [showFact, setShowFact] = useState(false);
  const [note, setNote] = useState<"fact" | "clue">("fact");
  const nearRef = useRef(false);
  const discoveredRef = useRef(false);
  const popUntilRef = useRef(0);
  const discoverAnimal = useGameStore((s) => s.discoverAnimal);
  const modalOpen = useGameStore((s) => s.scene.kind !== "sanctuary");
  const group = useRef<THREE.Group>(null);
  const modelGroup = useRef<THREE.Group>(null);

  useFrame((state) => {
    const p = getPlayerPos();
    const t = state.clock.elapsedTime;

    // A little "notice" bounce the moment the player arrives, so the animal
    // feels alive and aware rather than a static prop.
    if (modelGroup.current) {
      const remaining = popUntilRef.current - t;
      const bounce = remaining > 0 ? Math.max(0, Math.sin(remaining * 14)) * 0.12 : 0;
      modelGroup.current.scale.setScalar(1 + bounce);
    }

    if (!p) return;
    const d = Math.hypot(p.x - position[0], p.z - position[2]);
    const isNear = d < 3.4;
    if (isNear !== nearRef.current) {
      nearRef.current = isNear;
      setNear(isNear);
      if (isNear) popUntilRef.current = t + 0.45;
    }
    if (isNear && !discoveredRef.current) {
      discoveredRef.current = true;
      discoverAnimal(animal.id);
    }
  });

  return (
    <group ref={group} position={position}>
      <group
        ref={modelGroup}
        onClick={(e) => {
          e.stopPropagation();
          if (!nearRef.current) return;
          discoverAnimal(animal.id);
          setNote("fact");
          setShowFact((v) => !v);
        }}
      >
        <AnimalModel animal={animal} />
      </group>
      {/* Keep <Html> mounted to avoid React 19 + Drei synchronous root unmount warnings */}
      <Html center position={[0, showFact ? 2.45 : 2.1, 0]} zIndexRange={[5, 0]}>
        <div style={{ display: modalOpen || (!near && !showFact) ? "none" : "block" }}>
          {showFact ? (
            <div className="wd-speech-card">
              <strong>{animal.name}</strong>
              <p>{note === "fact" ? animal.funFact : buildClue(animal)}</p>
              <div className="wd-dialogue-options">
                <button
                  type="button"
                  className={`wd-dialogue-chip ${note === "fact" ? "active" : ""}`}
                  onClick={() => setNote("fact")}
                >
                  Fun fact
                </button>
                <button
                  type="button"
                  className={`wd-dialogue-chip ${note === "clue" ? "active" : ""}`}
                  onClick={() => setNote("clue")}
                >
                  Give me a clue
                </button>
              </div>
              <button
                className="wd-btn wd-btn-brass"
                style={{ marginTop: 10, padding: "5px 14px", fontSize: 12.5 }}
                onClick={() => setShowFact(false)}
              >
                Close Note
              </button>
            </div>
          ) : (
            <div className="wd-prompt-chip">🔍 {animal.name} — click to inspect</div>
          )}
        </div>
      </Html>
    </group>
  );
}
