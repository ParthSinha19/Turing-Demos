import * as THREE from "three";
import type { Habitat } from "../../data/animals";

export const HABITAT_CENTERS: Record<Habitat, [number, number]> = {
  woodland: [-26, -26],
  arctic: [26, -26],
  rainforest: [-26, 26],
  grassland: [26, 26],
};

/** Exact pond centre coordinates for each habitat so flora and land animals never overlap water. */
export function getPondCenter(habitat: Habitat): [number, number] {
  const [cx, cz] = HABITAT_CENTERS[habitat];
  return [
    cx +
      (habitat === "woodland"
        ? -3.4
        : habitat === "arctic"
          ? 3.2
          : habitat === "rainforest"
            ? -3.0
            : 3.2),
    cz +
      (habitat === "woodland"
        ? -3.2
        : habitat === "arctic"
          ? -3.0
          : habitat === "rainforest"
            ? 3.2
            : 3.0),
  ];
}

export const BIOME_LABELS: Record<Habitat | "centre", string> = {
  centre: "Research Centre",
  woodland: "Whispering Woodland",
  arctic: "Frostlight Arctic",
  rainforest: "Emerald Rainforest",
  grassland: "Sunlit Grassland",
};

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Gently winding S-curve point along one of the 4 radial trails from centre (0,0)
 * to a habitat center. t in [0, 1].
 */
export function getPathPoint(habitat: Habitat, t: number): [number, number] {
  const [cx, cz] = HABITAT_CENTERS[habitat];
  const len = Math.hypot(cx, cz);
  const nx = -cz / len;
  const nz = cx / len;
  const wave = Math.sin(t * Math.PI * 2) * 2.4 * Math.sin(t * Math.PI);
  return [cx * t + nx * wave, cz * t + nz * wave];
}

/**
 * Approximate minimum distance from (x, z) to any of the four winding sanctuary paths
 * or the Research Centre cobblestone plaza.
 */
export function getPathDistance(x: number, z: number): number {
  const centreDist = Math.hypot(x, z);
  let minDist = Math.max(0, centreDist - 10.5);

  const habitats: Habitat[] = ["woodland", "arctic", "rainforest", "grassland"];
  for (const h of habitats) {
    const [cx, cz] = HABITAT_CENTERS[h];
    const lenSq = cx * cx + cz * cz;
    const proj = Math.max(0.18, Math.min(0.86, (x * cx + z * cz) / lenSq));
    const [px, pz] = getPathPoint(h, proj);
    const d = Math.hypot(x - px, z - pz);
    if (d < minDist) minDist = d;
  }
  return minDist;
}

/**
 * Gentle rolling storybook terrain height.
 * Flattens cleanly around the Research Centre plaza, habitat clearings,
 * activity stations, and winding paths so characters & props sit flush.
 */
export function getTerrainHeight(x: number, z: number): number {
  const baseHills =
    Math.sin(x * 0.065) * Math.cos(z * 0.065) * 0.85 +
    Math.sin(x * 0.12 + z * 0.09) * 0.35 +
    Math.cos(x * 0.04 - z * 0.11) * 0.45;

  // Flatten Research Centre clearing
  const distCentre = Math.hypot(x, z);
  let flatFactor = smoothstep(9.5, 16.5, distCentre);

  // Flatten each habitat core clearing (especially pond/animal area)
  for (const [cx, cz] of Object.values(HABITAT_CENTERS)) {
    const d = Math.hypot(x - cx, z - cz);
    flatFactor = Math.min(flatFactor, smoothstep(8.5, 16.5, d));
  }

  // Slightly soften along winding paths
  const pathDist = getPathDistance(x, z);
  const pathSoften = 0.25 + 0.75 * smoothstep(1.2, 4.2, pathDist);

  // Gentle rising rim beyond the habitats to frame the sanctuary like a cozy valley
  const outerRim = smoothstep(42, 66, distCentre) * 5.2;

  return baseHills * flatFactor * pathSoften + outerRim;
}

/** Returns which biome region (x, z) currently falls into. */
export function getBiomeAt(x: number, z: number): Habitat | "centre" {
  if (Math.hypot(x, z) < 15.5) return "centre";
  let best: Habitat = "woodland";
  let bestDist = Infinity;
  for (const [h, [cx, cz]] of Object.entries(HABITAT_CENTERS) as [Habitat, [number, number]][]) {
    const d = Math.hypot(x - cx, z - cz);
    if (d < bestDist) {
      bestDist = d;
      best = h;
    }
  }
  return best;
}

const COL_CENTRE = new THREE.Color("#b4c97e");
const COL_WOODLAND = new THREE.Color("#5c8a47");
const COL_WOODLAND_DARK = new THREE.Color("#456f37");
const COL_ARCTIC = new THREE.Color("#edf5fb");
const COL_ARCTIC_ICE = new THREE.Color("#d5eaf7");
const COL_RAINFOREST = new THREE.Color("#337a46");
const COL_RAINFOREST_DEEP = new THREE.Color("#255f39");
const COL_GRASSLAND = new THREE.Color("#cfa951");
const COL_GRASSLAND_WARM = new THREE.Color("#b9923d");
const COL_PATH = new THREE.Color("#d4be92");
const COL_PATH_EDGE = new THREE.Color("#c2a876");
const COL_HILLS = new THREE.Color("#6b9453");

/** Smoothly blended painterly ground vertex color for (x, z). */
export function getTerrainColor(x: number, z: number, out = new THREE.Color()): THREE.Color {
  const wCentre = 1 - smoothstep(10, 22, Math.hypot(x, z));
  const wWood =
    1 -
    smoothstep(8, 28, Math.hypot(x - HABITAT_CENTERS.woodland[0], z - HABITAT_CENTERS.woodland[1]));
  const wArctic =
    1 - smoothstep(8, 28, Math.hypot(x - HABITAT_CENTERS.arctic[0], z - HABITAT_CENTERS.arctic[1]));
  const wRain =
    1 -
    smoothstep(
      8,
      28,
      Math.hypot(x - HABITAT_CENTERS.rainforest[0], z - HABITAT_CENTERS.rainforest[1]),
    );
  const wGrass =
    1 -
    smoothstep(
      8,
      28,
      Math.hypot(x - HABITAT_CENTERS.grassland[0], z - HABITAT_CENTERS.grassland[1]),
    );

  const total = wCentre + wWood + wArctic + wRain + wGrass + 0.15;
  const n = (Math.sin(x * 0.23) * Math.cos(z * 0.21) + 1) * 0.5;

  const woodCol = COL_WOODLAND.clone().lerp(COL_WOODLAND_DARK, n * 0.55);
  const arcticCol = COL_ARCTIC.clone().lerp(COL_ARCTIC_ICE, n * 0.4);
  const rainCol = COL_RAINFOREST.clone().lerp(COL_RAINFOREST_DEEP, n * 0.55);
  const grassCol = COL_GRASSLAND.clone().lerp(COL_GRASSLAND_WARM, n * 0.45);

  const fc = wCentre / total;
  const fw = wWood / total;
  const fa = wArctic / total;
  const fr = wRain / total;
  const fg = wGrass / total;
  const fh = 0.15 / total;

  out.setRGB(
    COL_CENTRE.r * fc +
      woodCol.r * fw +
      arcticCol.r * fa +
      rainCol.r * fr +
      grassCol.r * fg +
      COL_HILLS.r * fh,
    COL_CENTRE.g * fc +
      woodCol.g * fw +
      arcticCol.g * fa +
      rainCol.g * fr +
      grassCol.g * fg +
      COL_HILLS.g * fh,
    COL_CENTRE.b * fc +
      woodCol.b * fw +
      arcticCol.b * fa +
      rainCol.b * fr +
      grassCol.b * fg +
      COL_HILLS.b * fh,
  );

  // Warm cobblestone/dirt trails
  const pDist = getPathDistance(x, z);
  const pathBlend = 1 - smoothstep(1.3, 2.8, pDist);
  if (pathBlend > 0.01) {
    const pathCol = COL_PATH.clone().lerp(COL_PATH_EDGE, n * 0.5);
    out.lerp(pathCol, pathBlend * 0.88);
  }

  return out;
}

export interface PathStone {
  x: number;
  y: number;
  z: number;
  rot: number;
  scaleX: number;
  scaleZ: number;
  shade: string;
}

/** Deterministic cobblestone stepping stones placed along the 4 trails & plaza. */
export function getPathStones(): PathStone[] {
  const stones: PathStone[] = [];
  const shades = ["#ccb99a", "#bfb094", "#d6c5a7", "#b5a184"];
  const habitats: Habitat[] = ["woodland", "arctic", "rainforest", "grassland"];

  habitats.forEach((h, hi) => {
    for (let i = 3; i <= 15; i++) {
      const t = i / 18;
      const [px, pz] = getPathPoint(h, t);
      const jitterX = Math.sin(i * 4.3 + hi * 7) * 0.45;
      const jitterZ = Math.cos(i * 3.7 + hi * 5) * 0.45;
      const x = px + jitterX;
      const z = pz + jitterZ;
      stones.push({
        x,
        y: getTerrainHeight(x, z) + 0.03,
        z,
        rot: (i * 1.1 + hi) % Math.PI,
        scaleX: 0.48 + ((i + hi) % 3) * 0.14,
        scaleZ: 0.36 + ((i * 2 + hi) % 3) * 0.12,
        shade: shades[(i + hi) % shades.length]!,
      });
    }
  });

  // Ring of stones around the Research Centre plaza
  const trail = stones.length;
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * Math.PI * 2;
    const r = 9.2 + (i % 2) * 0.55;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    stones.push({
      x,
      y: getTerrainHeight(x, z) + 0.03,
      z,
      rot: a + 0.4,
      scaleX: 0.55,
      scaleZ: 0.4,
      shade: shades[i % shades.length]!,
    });
  }
  // Where a trail crosses the ring, keep the ring stone so two never intersect.
  const ring = stones.slice(trail);
  return [
    ...stones
      .slice(0, trail)
      .filter((s) => ring.every((r) => Math.hypot(s.x - r.x, s.z - r.z) > 1.4)),
    ...ring,
  ];
}

/** Subtle painterly brush-stroke canvas texture so terrain feels warm & storybook. */
export function createPainterlyTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f4f2ec";
    ctx.fillRect(0, 0, 256, 256);
    // Deterministic soft watercolor dabs
    let s = 42;
    const rand = () => {
      s = (s * 9301 + 49297) % 233280;
      return s / 233280;
    };
    for (let i = 0; i < 420; i++) {
      const x = rand() * 256;
      const y = rand() * 256;
      const r = 4 + rand() * 14;
      const v = Math.floor(224 + rand() * 28);
      ctx.fillStyle = `rgba(${v}, ${v - 2}, ${v - 6}, 0.16)`;
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.65, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
