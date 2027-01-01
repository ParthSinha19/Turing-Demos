import type { ActivityId } from "../../state/useGameStore";
import { getPondCenter, HABITAT_CENTERS } from "./terrain";

/** A circle of ground that something occupies. */
export interface Circle {
  x: number;
  z: number;
  r: number;
}

const { woodland, arctic, rainforest, grassland } = HABITAT_CENTERS;

export const STATION_SITES: Record<ActivityId, [number, number]> = {
  "spot-similarity": [-5.6, 1.5],
  "animal-parade": [5.6, 1.5],
  "wildlife-scanner": [-3.4, -6],
  "restore-mission": [3.4, -6],
  "missing-animal": [woodland[0], woodland[1] + 9.5],
  "forest-footprints": [woodland[0] + 9.5, woodland[1]],
  "mystery-animal": [arctic[0], arctic[1] + 9.5],
  "unusual-visitor": [rainforest[0] + 9.5, rainforest[1]],
  "hidden-pattern": [grassland[0], grassland[1] - 9.5],
};

export const OLIVER_SITE: [number, number] = [2.2, 5.6];
export const SIGNPOST_SITE: [number, number] = [-7, 7];
export const LANTERN_SITES: [number, number][] = [
  [-10, -10],
  [10, -10],
  [-10, 10],
  [10, 10],
];
export const PLAYER_START: [number, number] = [0, 8.5];

const circle = ([x, z]: [number, number], r: number): Circle => ({ x, z, r });

export const LODGE: Circle = { x: 0, z: 0, r: 4.35 };

export const pondCircles = (): Circle[] =>
  (["woodland", "arctic", "rainforest", "grassland"] as const).map((h) =>
    circle(getPondCenter(h), 2.9),
  );

/** Everything hand-placed. Animals and scenery are fitted around these. */
export const fixedFootprints = (): Circle[] => [
  LODGE,
  ...Object.values(STATION_SITES).map((s) => circle(s, 1.15)),
  circle(OLIVER_SITE, 0.7),
  circle(SIGNPOST_SITE, 1.2),
  ...LANTERN_SITES.map((s) => circle(s, 0.35)),
  ...pondCircles(),
];

export const overlaps = (a: Circle, b: Circle, gap = 0) =>
  Math.hypot(a.x - b.x, a.z - b.z) < a.r + b.r + gap;
