import { animalsByPrimaryHabitat, type Habitat } from "../../data/animals";
import { fixedFootprints, LODGE, OLIVER_SITE, overlaps, pondCircles, type Circle } from "./sites";
import { LANTERN_SITES, SIGNPOST_SITE, STATION_SITES } from "./sites";
import { ANIMAL_RADIUS, getAnimalSpawnPositions } from "./spawn";
import { getPathDistance, getTerrainHeight, HABITAT_CENTERS } from "./terrain";

const HABITAT_IDS: Habitat[] = ["woodland", "arctic", "rainforest", "grassland"];

/** Canopy radius of each large prop at scale 1, indexed by habitat then variant. */
const PROP_RADIUS: Record<Habitat, [number, number, number]> = {
  woodland: [1.3, 1.5, 0.9],
  arctic: [1.25, 0.85, 0.95],
  rainforest: [1.8, 1.5, 0.85],
  grassland: [2.2, 1.15, 0.6],
};
const DETAIL_RADIUS = 0.4;

export interface PlacedProp extends Circle {
  habitat: Habitat;
  y: number;
  scale: number;
  rot: number;
  variant: number;
  large: boolean;
}

// Deterministic LCG so flora layout is 100% stable between renders and matches obstacles
function createRng(seed: number) {
  let s = Math.abs(Math.floor(seed)) || 1;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function generate(): PlacedProp[] {
  const taken: Circle[] = [
    ...fixedFootprints(),
    ...HABITAT_IDS.flatMap((h) =>
      getAnimalSpawnPositions(h, animalsByPrimaryHabitat(h).length).map(([x, z]) => ({
        x,
        z,
        r: ANIMAL_RADIUS,
      })),
    ),
  ];
  const props: PlacedProp[] = [];

  HABITAT_IDS.forEach((habitat, hi) => {
    const [cx, cz] = HABITAT_CENTERS[habitat];
    const rand = createRng(1009 + hi * 977);

    const scatter = (wanted: number, large: boolean) => {
      let placed = 0;
      for (let attempt = 0; attempt < wanted * 30 && placed < wanted; attempt++) {
        const angle = rand() * Math.PI * 2;
        const dist = large ? 7.5 + rand() * 10 : 3 + rand() * 14;
        const x = cx + Math.cos(angle) * dist;
        const z = cz + Math.sin(angle) * dist;
        const scale = large ? 0.8 + rand() * 0.4 : 0.75 + rand() * 0.45;
        const variant = large ? placed % 3 : 10 + (placed % 3);
        const r = (large ? PROP_RADIUS[habitat][variant as 0 | 1 | 2] : DETAIL_RADIUS) * scale;
        const prop = { x, z, r };
        if (getPathDistance(x, z) < (large ? r + 1.1 : 1.6)) continue;
        if (taken.some((t) => overlaps(prop, t, 0.15))) continue;
        taken.push(prop);
        props.push({
          ...prop,
          habitat,
          y: getTerrainHeight(x, z),
          scale,
          rot: rand() * Math.PI * 2,
          variant,
          large,
        });
        placed++;
      }
    };

    scatter(13, true);
    scatter(18, false);
  });

  return props;
}

export const PROPS = generate();

const at = ([x, z]: [number, number], r: number): Circle => ({ x, z, r });

/** Circles the detective cannot walk into. Smaller than canopies, so trees can be brushed past. */
export function getObstacles(): Circle[] {
  return [
    LODGE,
    ...Object.values(STATION_SITES).map((s) => at(s, 1.05)),
    at(OLIVER_SITE, 0.65),
    at(SIGNPOST_SITE, 0.4),
    ...LANTERN_SITES.map((s) => at(s, 0.35)),
    ...pondCircles().map((p) => ({ ...p, r: 2.45 })),
    ...HABITAT_IDS.flatMap((h) =>
      getAnimalSpawnPositions(h, animalsByPrimaryHabitat(h).length).map((s) => at(s, 0.75)),
    ),
    ...PROPS.filter((p) => p.large).map((p) => ({ x: p.x, z: p.z, r: p.r * 0.6 })),
  ];
}

/** True when a prop stands between the camera and the detective, on the ground plane. */
export function blocksView(
  prop: Circle,
  cameraX: number,
  cameraZ: number,
  playerX: number,
  playerZ: number,
): boolean {
  const dx = playerX - cameraX;
  const dz = playerZ - cameraZ;
  const t = ((prop.x - cameraX) * dx + (prop.z - cameraZ) * dz) / (dx * dx + dz * dz || 1);
  if (t > 0.92) return false; // level with or beyond the detective
  const c = Math.max(0, t);
  return Math.hypot(prop.x - cameraX - dx * c, prop.z - cameraZ - dz * c) < prop.r + 0.3;
}

/** How far behind the detective the camera can sit before it enters a blocker. */
export function clearBoom(
  px: number,
  pz: number,
  dirX: number,
  dirZ: number,
  blockers: Circle[],
  max: number,
  min = 3,
): number {
  let boom = max;
  for (const b of blockers) {
    const ox = b.x - px;
    const oz = b.z - pz;
    const along = ox * dirX + oz * dirZ;
    const side = ox * ox + oz * oz - along * along;
    if (side >= b.r * b.r) continue;
    const entry = along - Math.sqrt(b.r * b.r - side);
    if (entry > 0) boom = Math.min(boom, entry - 0.2);
  }
  return Math.max(min, boom);
}

/** Moves a point out of any obstacle it entered, so walking slides along edges. */
export function resolveCollisions(x: number, z: number, obstacles: Circle[]): [number, number] {
  for (let pass = 0; pass < 2; pass++) {
    for (const o of obstacles) {
      const d = Math.hypot(x - o.x, z - o.z);
      if (d >= o.r) continue;
      const nx = d > 1e-6 ? (x - o.x) / d : 1;
      const nz = d > 1e-6 ? (z - o.z) / d : 0;
      x = o.x + nx * o.r;
      z = o.z + nz * o.r;
    }
  }
  return [x, z];
}
