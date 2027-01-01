/**
 * What an animal is doing at a given moment. Pure maths on a clock, so the same
 * time always gives the same pose and tests can check it without a renderer.
 */
export interface Pose {
  x: number;
  z: number;
  heading: number;
  /** Step cycle angle, advanced by distance walked so feet don't skate. */
  step: number;
  /** 0 standing still, 1 at full pace. */
  pace: number;
  /** 0 head up, 1 fully lowered to feed. */
  graze: number;
  /** Head turn while looking around, in radians. */
  look: number;
}

export const CYCLE = 11;
const WALK_SHARE = 0.32;

const hash = (a: number, b: number) => {
  const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

export const smooth = (u: number) => {
  const c = Math.max(0, Math.min(1, u));
  return c * c * (3 - 2 * c);
};

export function mixAngle(a: number, b: number, t: number): number {
  const diff = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + diff * t;
}

function waypoint(seed: number, k: number, roam: number): [number, number] {
  const angle = hash(seed, k) * Math.PI * 2;
  const r = roam * (0.35 + 0.65 * hash(k, seed));
  return [Math.cos(angle) * r, Math.sin(angle) * r];
}

const headingOf = (seed: number, k: number, roam: number) => {
  const [ax, az] = waypoint(seed, k, roam);
  const [bx, bz] = waypoint(seed, k + 1, roam);
  return Math.atan2(bx - ax, bz - az);
};

/** Eye openness: 1 open, near 0 mid-blink. */
export function blink(time: number, seed: number): number {
  const beat = (time + seed * 1.7) % (3.2 + hash(seed, 5) * 2);
  return beat < 0.16 ? Math.max(0.08, Math.abs(beat - 0.08) / 0.08) : 1;
}

export function poseAt(time: number, seed: number, roam: number, stride: number): Pose {
  const local = time / CYCLE + hash(seed, 3);
  const k = Math.floor(local);
  const u = local - k;
  const [ax, az] = waypoint(seed, k, roam);
  const [bx, bz] = waypoint(seed, k + 1, roam);
  const length = Math.hypot(bx - ax, bz - az);
  const walking = roam > 0 && u < WALK_SHARE;
  const w = u / WALK_SHARE;
  const progress = roam > 0 ? smooth(w) : 0;

  // After arriving: feed for a while, then lift the head and look about.
  const rest = (u - WALK_SHARE) / (1 - WALK_SHARE);
  const feeds = hash(seed + 9, k) > 0.35;
  const graze = feeds && rest > 0 ? smooth(rest / 0.12) * smooth((0.6 - rest) / 0.12) : 0;
  const look = rest > 0.6 ? Math.sin((rest - 0.6) * 16) * 0.45 * smooth((1 - rest) / 0.1) : 0;

  return {
    x: ax + (bx - ax) * progress,
    z: az + (bz - az) * progress,
    heading: mixAngle(headingOf(seed, k - 1, roam), headingOf(seed, k, roam), smooth(u / 0.1)),
    step: ((length * progress) / stride) * Math.PI * 2,
    pace: walking ? Math.min(1, 4 * w * (1 - w)) : 0,
    graze,
    look,
  };
}
