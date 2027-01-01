import type { ActivityId } from "../state/useGameStore";

export type TutorialStep = "move" | "look" | "animal" | LessonId;

export type LessonId = "spot-similarity" | "animal-parade" | "missing-animal" | "forest-footprints";

/** Oliver's step-by-step help for the first four cases, shown inside each one. */
export const LESSONS: Record<LessonId, { idea: string; steps: string[] }> = {
  "spot-similarity": {
    idea: "Finding what a group has in common.",
    steps: [
      "Read the rule at the top, for example “animals that can fly”.",
      "Tap an animal, then tap the den if the rule is true for it, or the basket if not.",
      "Changed your mind? Tap a sorted animal to take it back.",
      "When every animal is sorted, press “Check my sorting”.",
    ],
  },
  "animal-parade": {
    idea: "Working out what comes next in a repeating pattern.",
    steps: [
      "Say the parade aloud from left to right.",
      "Listen for the part that repeats.",
      "Tap the animal that should come next, then tap the “?” space.",
    ],
  },
  "missing-animal": {
    idea: "Testing each example against one rule.",
    steps: [
      "Read the rule: all the animals except one follow it.",
      "Ask about each animal in turn: is the rule true for this one?",
      "Tap the one where the answer is no.",
    ],
  },
  "forest-footprints": {
    idea: "Using measurements as clues.",
    steps: [
      "Read the clues beside the print: shape, toes and length.",
      "Picture each animal’s foot. A big print needs a big animal.",
      "Tap the print, then tap the animal you think made it.",
    ],
  },
};

export const isLesson = (id: string): id is LessonId => id in LESSONS;

export const TUTORIAL_STEPS: { id: TutorialStep; title: string; how: string }[] = [
  {
    id: "move",
    title: "Walk around",
    how: "Use WASD, the arrow keys or the on-screen pad.",
  },
  { id: "look", title: "Look around", how: "Drag across the world to turn the camera." },
  {
    id: "animal",
    title: "Meet an animal",
    how: "Walk up to any animal and open its field note.",
  },
  {
    id: "spot-similarity",
    title: "Case 1: Spot the Similarity",
    how: "Follow the gold arrow and open the case.",
  },
  {
    id: "animal-parade",
    title: "Case 2: The Animal Parade",
    how: "Follow the gold arrow to the next pedestal.",
  },
  {
    id: "missing-animal",
    title: "Case 3: The Missing Animal",
    how: "It's a longer walk. The gold arrow shows the way.",
  },
  {
    id: "forest-footprints",
    title: "Case 4: Forest Footprints",
    how: "One more! Follow the gold arrow.",
  },
];

export const currentStep = (done: readonly string[]) =>
  TUTORIAL_STEPS.find((step) => !done.includes(step.id));
