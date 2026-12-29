// Seeded, stratified splitting so that every run is repeatable and fair to compare.
export function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(list, random) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Takes `fraction` of each label into `held`; the rest stay in `rest`. */
export function stratifiedSplit(rows, fraction, seed) {
  const random = rng(seed);
  const rest = [], held = [];
  for (const label of [...new Set(rows.map((r) => r.label))].sort()) {
    const group = shuffle(rows.filter((r) => r.label === label), random);
    const n = Math.max(1, Math.round(group.length * fraction));
    held.push(...group.slice(0, n));
    rest.push(...group.slice(n));
  }
  return { rest, held };
}
