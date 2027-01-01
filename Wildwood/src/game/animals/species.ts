import { ANIMAL_RADIUS } from "../world/spawn";

/** Body proportions and habits for each resident. Units are before `scale`. */
export type Rig = "quadruped" | "bird" | "frog" | "seal";
export type Coat = "fur" | "zebra" | "giraffe" | "skin" | "feathers";

export interface Species {
  rig: Rig;
  coat: Coat;
  scale: number;
  /** Furthest any body part reaches from the animal's centre. */
  reach: number;
  /** Top of the head, for placing the name label. */
  height: number;
  /** Distance covered by one full step cycle. */
  stride: number;
  gait: "walk" | "hop" | "waddle" | "none";
  /** How far the neck drops to feed, in radians. */
  graze: number;
}

const s = (spec: Species) => spec;

// prettier-ignore
export const SPECIES: Record<string, Species> = {
  fox:          s({ rig: "quadruped", coat: "fur", scale: 0.82, reach: 1.1, height: 1.2, stride: 0.5, gait: "walk", graze: 0.7 }),
  "arctic-fox": s({ rig: "quadruped", coat: "fur", scale: 0.68, reach: 1.1, height: 1.2, stride: 0.45, gait: "walk", graze: 0.7 }),
  rabbit:       s({ rig: "quadruped", coat: "fur", scale: 0.74, reach: 0.65, height: 1.15, stride: 0.5, gait: "hop", graze: 0.5 }),
  deer:         s({ rig: "quadruped", coat: "fur", scale: 0.96, reach: 1.05, height: 2.0, stride: 0.75, gait: "walk", graze: 1.75 }),
  hedgehog:     s({ rig: "quadruped", coat: "fur", scale: 0.72, reach: 0.7, height: 0.7, stride: 0.22, gait: "walk", graze: 0.25 }),
  squirrel:     s({ rig: "quadruped", coat: "fur", scale: 0.74, reach: 0.9, height: 1.3, stride: 0.35, gait: "hop", graze: 0.6 }),
  "polar-bear": s({ rig: "quadruped", coat: "fur", scale: 0.98, reach: 1.15, height: 1.45, stride: 0.8, gait: "walk", graze: 0.6 }),
  monkey:       s({ rig: "quadruped", coat: "fur", scale: 0.86, reach: 1.05, height: 1.4, stride: 0.45, gait: "walk", graze: 0.7 }),
  zebra:        s({ rig: "quadruped", coat: "zebra", scale: 0.98, reach: 1.1, height: 1.9, stride: 0.8, gait: "walk", graze: 1.7 }),
  giraffe:      s({ rig: "quadruped", coat: "giraffe", scale: 1.0, reach: 1.15, height: 2.85, stride: 1.0, gait: "walk", graze: 0.95 }),
  elephant:     s({ rig: "quadruped", coat: "skin", scale: 0.92, reach: 1.3, height: 1.8, stride: 0.8, gait: "walk", graze: 0.3 }),
  lion:         s({ rig: "quadruped", coat: "fur", scale: 0.94, reach: 1.15, height: 1.6, stride: 0.75, gait: "walk", graze: 0.55 }),
  penguin:      s({ rig: "bird", coat: "feathers", scale: 0.95, reach: 0.5, height: 1.3, stride: 0.26, gait: "waddle", graze: 0.35 }),
  parrot:       s({ rig: "bird", coat: "feathers", scale: 0.75, reach: 0.8, height: 1.3, stride: 0.3, gait: "hop", graze: 0.5 }),
  toucan:       s({ rig: "bird", coat: "feathers", scale: 0.88, reach: 0.8, height: 1.3, stride: 0.3, gait: "hop", graze: 0.45 }),
  owl:          s({ rig: "bird", coat: "feathers", scale: 0.9, reach: 0.65, height: 1.35, stride: 0.2, gait: "none", graze: 0 }),
  frog:         s({ rig: "frog", coat: "skin", scale: 0.8, reach: 0.65, height: 0.7, stride: 0.55, gait: "hop", graze: 0 }),
  seal:         s({ rig: "seal", coat: "fur", scale: 1.0, reach: 1.1, height: 1.15, stride: 0.4, gait: "walk", graze: 0.3 }),
};

export const speciesOf = (id: string): Species => SPECIES[id] ?? SPECIES["fox"]!;

/** How far an animal may wander without leaving its own patch of ground. */
export const roamRadius = (id: string) => {
  const s = speciesOf(id);
  return Math.max(0, Math.min(0.55, ANIMAL_RADIUS - s.reach * s.scale));
};
