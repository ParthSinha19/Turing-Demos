import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Habitat } from "../data/animals";

export type ActivityId =
  | "spot-similarity"
  | "animal-parade"
  | "missing-animal"
  | "forest-footprints"
  | "mystery-animal"
  | "unusual-visitor"
  | "hidden-pattern"
  | "wildlife-scanner"
  | "restore-mission";

export type Scene =
  { kind: "intro" } | { kind: "sanctuary" } | { kind: "activity"; activity: ActivityId };

interface JournalEntry {
  id: string;
  label: string;
  timestamp: number;
}

/** A small flavourful badge awarded the first time each investigation is solved. */
const ACTIVITY_BADGES: Record<ActivityId, string> = {
  "spot-similarity": "Pattern Spotter",
  "animal-parade": "Sequence Sleuth",
  "missing-animal": "Odd-One-Out Expert",
  "forest-footprints": "Footprint Tracker",
  "mystery-animal": "Master Deducer",
  "unusual-visitor": "Visitor Inspector",
  "hidden-pattern": "Evidence Analyst",
  "wildlife-scanner": "Scanner Trainer",
  "restore-mission": "Wildlife Detective",
};

interface GameState {
  scene: Scene;
  currentHabitat: Habitat | "centre";
  completedActivities: ActivityId[];
  discoveredAnimals: string[];
  journal: JournalEntry[];
  badges: string[];
  decorations: string[];
  scannerTrained: boolean;
  reducedEffects: boolean;
  soundOn: boolean;
  /** Bumped every time Oliver is approached, so he can react once per approach. */
  oliverGreetings: number;

  beginAdventure: () => void;
  goToSanctuary: () => void;
  goToHabitat: (h: Habitat | "centre") => void;
  openActivity: (a: ActivityId) => void;
  closeActivity: () => void;
  completeActivity: (a: ActivityId, label: string) => void;
  discoverAnimal: (id: string) => void;
  awardBadge: (badge: string) => void;
  unlockDecoration: (deco: string) => void;
  setScannerTrained: (v: boolean) => void;
  toggleReducedEffects: () => void;
  toggleSound: () => void;
  registerOliverGreeting: () => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      scene: { kind: "intro" },
      currentHabitat: "centre",
      completedActivities: [],
      discoveredAnimals: [],
      journal: [],
      badges: [],
      decorations: [],
      scannerTrained: false,
      reducedEffects: false,
      soundOn: false,
      oliverGreetings: 0,

      beginAdventure: () => set({ scene: { kind: "sanctuary" } }),
      goToSanctuary: () => set({ scene: { kind: "sanctuary" } }),
      goToHabitat: (h) => set({ currentHabitat: h }),
      openActivity: (a) => set({ scene: { kind: "activity", activity: a } }),
      closeActivity: () => set({ scene: { kind: "sanctuary" } }),
      completeActivity: (a, label) => {
        if (get().completedActivities.includes(a)) return;
        set((s) => ({
          completedActivities: [...s.completedActivities, a],
          journal: [...s.journal, { id: a, label, timestamp: Date.now() }],
        }));
        const badge = ACTIVITY_BADGES[a];
        if (badge) get().awardBadge(badge);
      },
      discoverAnimal: (id) => {
        if (get().discoveredAnimals.includes(id)) return;
        set((s) => ({ discoveredAnimals: [...s.discoveredAnimals, id] }));
      },
      awardBadge: (badge) => {
        if (get().badges.includes(badge)) return;
        set((s) => ({ badges: [...s.badges, badge] }));
      },
      unlockDecoration: (deco) => {
        if (get().decorations.includes(deco)) return;
        set((s) => ({ decorations: [...s.decorations, deco] }));
      },
      setScannerTrained: (v) => set({ scannerTrained: v }),
      toggleReducedEffects: () => set((s) => ({ reducedEffects: !s.reducedEffects })),
      toggleSound: () => set((s) => ({ soundOn: !s.soundOn })),
      registerOliverGreeting: () => set((s) => ({ oliverGreetings: s.oliverGreetings + 1 })),
    }),
    {
      name: "wild-detectives-save",
      // `scene` is deliberately excluded: every fresh load should present the
      // storybook introduction rather than silently resuming mid-activity.
      partialize: (s) => ({
        currentHabitat: s.currentHabitat,
        completedActivities: s.completedActivities,
        discoveredAnimals: s.discoveredAnimals,
        journal: s.journal,
        badges: s.badges,
        decorations: s.decorations,
        scannerTrained: s.scannerTrained,
        reducedEffects: s.reducedEffects,
        soundOn: s.soundOn,
      }),
    },
  ),
);
