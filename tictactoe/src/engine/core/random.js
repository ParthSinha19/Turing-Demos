/** Small deterministic PRNG. The same seed produces the same sequence. */
export function createRng(seed = 1) {
  let state = normalizeSeed(seed);
  return function rng() {
    state += 0x6D2B79F5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed >>> 0;
  const text = String(seed ?? '1');
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function pickRandom(items, rng = Math.random) {
  if (!items.length) return null;
  const index = Math.min(items.length - 1, Math.floor(rng() * items.length));
  return items[index];
}
