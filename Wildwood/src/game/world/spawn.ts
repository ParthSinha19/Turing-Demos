import type { Habitat } from "../../data/animals";
import { HABITAT_CENTERS, getPondCenter } from "./terrain";

/**
 * Deterministic, habitat-specific ground positions for the sanctuary animals.
 * The first habitat listed on an animal is its single world-spawn habitat, so
 * callers can pass that habitat's roster length without creating duplicates.
 */
export function getAnimalSpawnPositions(habitat: Habitat, count: number): [number, number][] {
  const center = HABITAT_CENTERS[habitat];
  const [pondX, pondZ] = getPondCenter(habitat);
  const safeCount = Math.max(0, Math.floor(Number.isFinite(count) ? count : 0));
  const points: [number, number][] = [];

  for (let i = 0; i < safeCount; i++) {
    const angle = (i / safeCount) * Math.PI * 2 + 0.35;
    const distance = 4.6 + (i % 3) * 2.1;
    let x = center[0] + Math.cos(angle) * distance;
    let z = center[1] + Math.sin(angle) * distance;

    // Keep animals just outside the pond shoreline.
    const pondDistance = Math.hypot(x - pondX, z - pondZ);
    if (pondDistance < 3.4) {
      const pushAngle = Math.atan2(z - pondZ, x - pondX);
      x = pondX + Math.cos(pushAngle) * 3.8;
      z = pondZ + Math.sin(pushAngle) * 3.8;
    }

    points.push([x, z]);
  }

  return points;
}
