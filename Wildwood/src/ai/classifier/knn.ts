// A small, transparent k-Nearest-Neighbour classifier.
// Deliberately NOT a black box: every prediction returns the neighbours it
// used and the specific features they share with the query, so the UI can
// show children exactly why the scanner guessed what it guessed.

import { encode, sharedFeatureLabels, type FeatureInput } from "./features";

export interface TrainingExample {
  id: string;
  name: string;
  label: string;
  features: FeatureInput;
}

export interface Neighbor {
  example: TrainingExample;
  distance: number;
  sharedFeatures: string[];
}

export interface Prediction {
  label: string | null;
  confidence: number; // 0-1, fraction of k neighbours agreeing
  neighbors: Neighbor[];
  conflicting: boolean; // true if neighbours disagree a lot (low confidence)
}

function euclidean(a: number[], b: number[]) {
  return Math.sqrt(a.reduce((sum, v, i) => sum + (v - (b[i] ?? 0)) ** 2, 0));
}

export function classify(query: FeatureInput, trainingSet: TrainingExample[], k = 3): Prediction {
  if (trainingSet.length === 0) {
    return { label: null, confidence: 0, neighbors: [], conflicting: false };
  }
  const qVec = encode(query);
  const scored: Neighbor[] = trainingSet
    .map((ex) => {
      const vec = encode(ex.features);
      return {
        example: ex,
        distance: euclidean(qVec, vec),
        sharedFeatures: sharedFeatureLabels(qVec, vec),
      };
    })
    .sort((a, b) => a.distance - b.distance);

  const requestedK = Number.isFinite(k) ? Math.floor(k) : 3;
  const neighborCount = Math.max(1, requestedK);
  const neighbors = scored.slice(0, Math.min(neighborCount, scored.length));
  const votes = new Map<string, number>();
  neighbors.forEach((n) => votes.set(n.example.label, (votes.get(n.example.label) ?? 0) + 1));

  let bestLabel: string | null = null;
  let bestCount = 0;
  votes.forEach((count, label) => {
    if (count > bestCount) {
      bestCount = count;
      bestLabel = label;
    }
  });

  const confidence = bestCount / neighbors.length;
  const conflicting = votes.size > 1 && confidence < 0.67;

  return { label: bestLabel, confidence, neighbors, conflicting };
}
