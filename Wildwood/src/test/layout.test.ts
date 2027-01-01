import { describe, expect, it } from "vitest";
import { pickVisible } from "../utils/declutter";
import { animalsByPrimaryHabitat } from "../data/animals";
import {
  blocksView,
  clearBoom,
  getObstacles,
  PROPS,
  resolveCollisions,
} from "../game/world/layout";
import { fixedFootprints, overlaps, PLAYER_START, STATION_SITES } from "../game/world/sites";
import { ANIMAL_RADIUS, getAnimalSpawnPositions } from "../game/world/spawn";

const HABITATS = ["woodland", "arctic", "rainforest", "grassland"] as const;
const animals = HABITATS.flatMap((h) =>
  getAnimalSpawnPositions(h, animalsByPrimaryHabitat(h).length).map(([x, z]) => ({
    x,
    z,
    r: ANIMAL_RADIUS,
  })),
);

describe("sanctuary layout", () => {
  it("never lets scenery, animals or landmarks share ground", () => {
    const things = [...animals, ...PROPS];
    const fixed = fixedFootprints();
    const clashes: string[] = [];
    things.forEach((a, i) => {
      for (const b of [...things.slice(i + 1), ...fixed]) {
        if (overlaps(a, b)) clashes.push(`${a.x.toFixed(1)},${a.z.toFixed(1)}`);
      }
    });
    expect(clashes).toEqual([]);
  });

  it("still dresses every habitat with plenty of trees", () => {
    for (const h of HABITATS) {
      expect(PROPS.filter((p) => p.habitat === h && p.large).length).toBeGreaterThanOrEqual(9);
    }
  });

  it("keeps the start and every station and animal reachable", () => {
    const obstacles = getObstacles();
    const free = (x: number, z: number) =>
      obstacles.every((o) => Math.hypot(x - o.x, z - o.z) >= o.r);
    expect(free(...PLAYER_START)).toBe(true);
    const targets = [...Object.values(STATION_SITES).map(([x, z]) => ({ x, z })), ...animals];
    for (const t of targets) {
      const ring = Array.from({ length: 24 }, (_, i) => (i / 24) * Math.PI * 2);
      expect(ring.some((a) => free(t.x + Math.cos(a) * 2.4, t.z + Math.sin(a) * 2.4))).toBe(true);
    }
  });

  it("only fades props that stand between camera and detective", () => {
    const tree = { x: 0, z: 3, r: 1 };
    expect(blocksView(tree, 0, 7, 0, 0)).toBe(true);
    expect(blocksView(tree, 0, -7, 0, 0)).toBe(false);
    expect(blocksView({ ...tree, x: 5 }, 0, 7, 0, 0)).toBe(false);
  });

  it("slides the player around obstacles and pulls the camera in front of them", () => {
    const rock = [{ x: 0, z: 0, r: 2 }];
    const [x, z] = resolveCollisions(1, 1, rock);
    expect(Math.hypot(x, z)).toBeCloseTo(2);
    expect(clearBoom(0, 6, 0, -1, rock, 6.8)).toBeCloseTo(3.8);
    expect(clearBoom(0, 6, 0, 1, rock, 6.8)).toBe(6.8);
  });
});

describe("world labels", () => {
  const box = (left: number, top: number) => ({ left, top, right: left + 100, bottom: top + 30 });

  it("keeps the nearest of two overlapping labels and stays clear of the HUD", () => {
    const near = { priority: 2, rect: box(0, 100) };
    const far = { priority: 9, rect: box(50, 110) };
    const underHud = { priority: 1, rect: box(400, 0) };
    const shown = pickVisible([far, near, underHud], [box(390, 10)]);
    expect([...shown]).toEqual([near]);
  });
});
