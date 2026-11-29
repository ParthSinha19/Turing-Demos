import type { ActivityId } from "../state/useGameStore";

export interface ActivityMeta {
  title: string;
  icon: string;
}

/** Single source of truth for every investigation's display title & icon. */
export const ACTIVITY_META: Record<ActivityId, ActivityMeta> = {
  "spot-similarity": { title: "Spot the Similarity", icon: "🧩" },
  "animal-parade": { title: "The Animal Parade", icon: "🦓" },
  "missing-animal": { title: "The Missing Animal", icon: "❓" },
  "forest-footprints": { title: "Forest Footprints", icon: "🐾" },
  "mystery-animal": { title: "The Mystery Animal", icon: "🕵️" },
  "unusual-visitor": { title: "The Unusual Visitor", icon: "🦋" },
  "hidden-pattern": { title: "Discover the Hidden Pattern", icon: "🧠" },
  "wildlife-scanner": { title: "Oliver's Wildlife Scanner", icon: "📡" },
  "restore-mission": { title: "Restore the Scanner", icon: "🏆" },
};

/** Suggested play order, used for Oliver's "what should I do next?" hints. */
export const ACTIVITY_ORDER: ActivityId[] = [
  "spot-similarity",
  "animal-parade",
  "missing-animal",
  "forest-footprints",
  "mystery-animal",
  "unusual-visitor",
  "hidden-pattern",
  "wildlife-scanner",
  "restore-mission",
];
