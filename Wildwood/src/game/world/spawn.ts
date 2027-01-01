import type { Habitat } from "../../data/animals";
import { fixedFootprints, overlaps } from "./sites";
import { HABITAT_CENTERS } from "./terrain";

/** Ground an animal needs, whatever its species. */
export const ANIMAL_RADIUS = 1.25;

/**
 * Deterministic, habitat-specific ground positions for the sanctuary animals.
 * The first habitat listed on an animal is its single world-spawn habitat, so
 * callers can pass that habitat's roster length without creating duplicates.
 */
export function getAnimalSpawnPositions(habitat: Habitat, count: number): [number, number][] {
  const [cx, cz] = HABITAT_CENTERS[habitat];
  const safeCount = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  const fixed = fixedFootprints();
  const points: [number, number][] = [];

  for (let i = 0; i < safeCount; i++) {
    const angle = (i / safeCount) * Math.PI * 2 + 0.35;
    const distance = 5 + (i % 3) * 1.8;

    // Start at the ideal spot, then fan outwards until nothing is in the way.
    for (let attempt = 0; attempt < 120; attempt++) {
      const swing = (attempt % 2 ? 1 : -1) * Math.ceil((attempt % 12) / 2) * 0.17;
      const reach = distance + Math.floor(attempt / 12) * 0.5;
      const x = cx + Math.cos(angle + swing) * reach;
      const z = cz + Math.sin(angle + swing) * reach;
      const spot = { x, z, r: ANIMAL_RADIUS };
      const clear =
        fixed.every((f) => !overlaps(spot, f)) &&
        points.every(([px, pz]) => Math.hypot(x - px, z - pz) > 4.6);
      if (clear || attempt === 119) {
        points.push([x, z]);
        break;
      }
    }
  }

  return points;
}
