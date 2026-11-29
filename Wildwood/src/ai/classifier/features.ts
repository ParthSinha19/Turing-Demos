// Feature encoding shared by the classifier and the scanner UI.
// Every dimension is explainable in plain English — no opaque embeddings —
// so the scanner can show a child exactly why it made a prediction.

import type { Animal, Covering, Diet, Habitat, Movement } from "../../data/animals";

export interface FeatureInput {
  legs: number; // 0, 2, 4, 6
  covering: Covering;
  diet: Diet;
  movement: Movement[];
  habitat: Habitat[];
}

export const FEATURE_LABELS = [
  "legs: 0",
  "legs: 2",
  "legs: 4",
  "covering: fur",
  "covering: feathers",
  "covering: scales",
  "covering: smooth skin",
  "diet: herbivore",
  "diet: carnivore",
  "diet: omnivore",
  "moves: walking/running",
  "moves: hopping",
  "moves: flying",
  "moves: swimming",
  "moves: climbing",
  "habitat: woodland",
  "habitat: arctic",
  "habitat: rainforest",
  "habitat: grassland",
] as const;

export function encode(input: FeatureInput): number[] {
  const m = input.movement;
  const h = input.habitat;
  return [
    input.legs === 0 ? 1 : 0,
    input.legs === 2 ? 1 : 0,
    input.legs >= 4 ? 1 : 0,
    input.covering === "fur" ? 1 : 0,
    input.covering === "feathers" ? 1 : 0,
    input.covering === "scales" ? 1 : 0,
    input.covering === "smooth-skin" ? 1 : 0,
    input.diet === "herbivore" ? 1 : 0,
    input.diet === "carnivore" ? 1 : 0,
    input.diet === "omnivore" ? 1 : 0,
    m.includes("walking") || m.includes("running") ? 1 : 0,
    m.includes("hopping") ? 1 : 0,
    m.includes("flying") ? 1 : 0,
    m.includes("swimming") ? 1 : 0,
    m.includes("climbing") ? 1 : 0,
    h.includes("woodland") ? 1 : 0,
    h.includes("arctic") ? 1 : 0,
    h.includes("rainforest") ? 1 : 0,
    h.includes("grassland") ? 1 : 0,
  ];
}

export function animalToFeatureInput(a: Animal): FeatureInput {
  return {
    legs: a.legs,
    covering: a.covering,
    diet: a.diet,
    movement: a.movement,
    habitat: a.habitat,
  };
}

export function sharedFeatureLabels(a: number[], b: number[]): string[] {
  const shared: string[] = [];
  a.forEach((v, i) => {
    const label = FEATURE_LABELS[i];
    if (v === 1 && b[i] === 1 && label) shared.push(label);
  });
  return shared;
}
