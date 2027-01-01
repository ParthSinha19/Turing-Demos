import { describe, expect, it } from "vitest";
import { ANIMALS } from "../data/animals";
import { blink, CYCLE, poseAt } from "../game/animals/motion";
import { roamRadius, SPECIES, speciesOf } from "../game/animals/species";
import { ANIMAL_RADIUS } from "../game/world/spawn";

describe("animal movement", () => {
  it("has a body plan for every resident", () => {
    expect(ANIMALS.filter((a) => !SPECIES[a.id])).toEqual([]);
  });

  it("never carries an animal off its own patch of ground", () => {
    for (const animal of ANIMALS) {
      const s = speciesOf(animal.id);
      const roam = roamRadius(animal.id);
      // Large animals may already fill their patch, in which case they stay put.
      for (let t = 0; t < CYCLE * 6; t += 0.25) {
        const p = poseAt(t, 500, roam, s.stride);
        expect(Math.hypot(p.x, p.z)).toBeLessThanOrEqual(roam + 1e-9);
      }
      expect(s.reach * s.scale + roam).toBeLessThanOrEqual(
        Math.max(ANIMAL_RADIUS, s.reach * s.scale),
      );
    }
  });

  it("walks without jumping and stands still while it feeds", () => {
    let last = poseAt(0, 42, 0.5, 0.5);
    for (let t = 1 / 60; t < CYCLE * 4; t += 1 / 60) {
      const p = poseAt(t, 42, 0.5, 0.5);
      expect(Math.hypot(p.x - last.x, p.z - last.z)).toBeLessThan(0.03);
      expect(Math.abs(Math.sin(p.heading - last.heading))).toBeLessThan(0.6);
      if (p.graze > 0.1) expect(p.pace).toBe(0);
      last = p;
    }
  });
});

describe("blinking", () => {
  it("keeps going on real time, even while an animal has stopped to watch", () => {
    const lids = Array.from({ length: 600 }, (_, i) => blink(i / 60, 42));
    expect(Math.min(...lids)).toBeLessThan(0.3);
    expect(lids.filter((v) => v === 1).length).toBeGreaterThan(500);
  });
});
