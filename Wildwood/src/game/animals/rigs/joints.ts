import type { MutableRefObject } from "react";
import type * as THREE from "three";
import type { Animal } from "../../../data/animals";

/** Handles to the parts a rig wants animated. Rigs fill in only what they have. */
export interface Joints {
  torso?: THREE.Group | null;
  neck?: THREE.Group | null;
  head?: THREE.Group | null;
  legs: (THREE.Group | null)[];
  knees: (THREE.Group | null)[];
  tail: (THREE.Group | null)[];
  ears: (THREE.Group | null)[];
  eyes: (THREE.Group | null)[];
  wings: (THREE.Group | null)[];
  /** Species-only movement, such as a trunk or a throat pouch. */
  extra?: (time: number, pace: number, graze: number, step: number) => void;
}

export interface RigProps {
  animal: Animal;
  joints: MutableRefObject<Joints>;
}
