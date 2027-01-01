import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { Html } from "@react-three/drei";
import * as THREE from "three";
import type { Animal } from "../../data/animals";
import { AnimalModel, type Focus } from "../animals/AnimalModel";
import { speciesOf } from "../animals/species";
import { useGameStore } from "../../state/useGameStore";
import { useWorldUi } from "../../state/useWorldUi";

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
  const showFact = useWorldUi((s) => s.noteAnimal === animal.id);
  const openNote = useWorldUi((s) => s.openNote);
  const closeNote = useWorldUi((s) => s.closeNote);
  const nearRef = useRef(false);
  const labelRef = useRef<HTMLDivElement>(null);
  const discoveredRef = useRef(false);
  const focusRef = useRef<Focus>({ near: false, angle: 0 });
  const discoverAnimal = useGameStore((s) => s.discoverAnimal);
  const modalOpen = useGameStore((s) => s.scene.kind !== "sanctuary");

  useFrame(() => {
    const p = getPlayerPos();
    if (!p) return;
    const d = Math.hypot(p.x - position[0], p.z - position[2]);
    if (labelRef.current) labelRef.current.dataset["distance"] = d.toFixed(2);
    const isNear = d < 3.4;
    focusRef.current.near = isNear;
    focusRef.current.angle = Math.atan2(p.x - position[0], p.z - position[2]);
    if (isNear !== nearRef.current) {
      nearRef.current = isNear;
      setNear(isNear);
      if (!isNear) closeNote(animal.id);
    }
    if (isNear && !discoveredRef.current) {
      discoveredRef.current = true;
      discoverAnimal(animal.id);
    }
  });

  return (
    <group position={position}>
      <group
        onClick={(e) => {
          e.stopPropagation();
          if (!nearRef.current) return;
          discoverAnimal(animal.id);
          openNote(showFact ? null : animal.id);
        }}
      >
        <AnimalModel animal={animal} focus={focusRef} />
      </group>
      {/* Keep <Html> mounted to avoid React 19 + Drei synchronous root unmount warnings */}
      <Html
        center
        position={[0, speciesOf(animal.id).height * speciesOf(animal.id).scale + 0.5, 0]}
        zIndexRange={[5, 0]}
      >
        <div
          ref={labelRef}
          data-wd-label
          style={{ display: modalOpen || !near || showFact ? "none" : "block" }}
        >
          <button type="button" className="wd-prompt-chip" onClick={() => openNote(animal.id)}>
            🔍 {animal.name} — click to inspect
          </button>
        </div>
      </Html>
    </group>
  );
}
