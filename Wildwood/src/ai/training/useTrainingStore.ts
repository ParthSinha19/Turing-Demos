import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ANIMALS } from "../../data/animals";
import { animalToFeatureInput } from "../classifier/features";
import type { TrainingExample } from "../classifier/knn";

function defaultExamples(): TrainingExample[] {
  return ANIMALS.map((a) => ({
    id: a.id,
    name: a.name,
    label: a.animalGroup,
    features: animalToFeatureInput(a),
  }));
}

interface TrainingState {
  examples: TrainingExample[];
  resetToDefault: () => void;
  removeExample: (id: string) => void;
  relabelExample: (id: string, label: string) => void;
  addExample: (ex: TrainingExample) => void;
}

export const useTrainingStore = create<TrainingState>()(
  persist(
    (set) => ({
      examples: defaultExamples(),
      resetToDefault: () => set({ examples: defaultExamples() }),
      removeExample: (id) => set((s) => ({ examples: s.examples.filter((e) => e.id !== id) })),
      relabelExample: (id, label) =>
        set((s) => ({ examples: s.examples.map((e) => (e.id === id ? { ...e, label } : e)) })),
      addExample: (ex) =>
        set((s) => {
          const duplicateId = s.examples.some((example) => example.id === ex.id);
          const id = duplicateId ? `${ex.id}-${s.examples.length + 1}` : ex.id;
          return { examples: [...s.examples, { ...ex, id }] };
        }),
    }),
    { name: "wild-detectives-training" },
  ),
);
