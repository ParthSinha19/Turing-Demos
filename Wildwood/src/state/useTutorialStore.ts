import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { TutorialStep } from "../data/tutorial";

interface TutorialState {
  done: TutorialStep[];
  dismissed: boolean;
  /** True when walking through again, so earlier progress doesn't tick steps off. */
  replay: boolean;
  mark: (step: TutorialStep) => void;
  dismiss: () => void;
  restart: () => void;
}

export const useTutorialStore = create<TutorialState>()(
  persist(
    (set) => ({
      done: [],
      dismissed: false,
      replay: false,
      mark: (step) => set((s) => (s.done.includes(step) ? s : { done: [...s.done, step] })),
      dismiss: () => set({ dismissed: true }),
      restart: () => set({ done: [], dismissed: false, replay: true }),
    }),
    { name: "wild-detectives-tutorial" },
  ),
);
