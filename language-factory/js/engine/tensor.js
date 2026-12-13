// Tiny, dependency-free linear algebra helpers. Matrices are arrays of rows (number[][]).
// Everything is deterministic so animations can show the *real* numbers.

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function zeros(r, c) {
  return Array.from({ length: r }, () => new Array(c).fill(0));
}

export function randMatrix(r, c, rng, scale = 1) {
  return Array.from({ length: r }, () => Array.from({ length: c }, () => (rng() * 2 - 1) * scale));
}

export function identity(n) {
  const m = zeros(n, n);
  for (let i = 0; i < n; i++) m[i][i] = 1;
  return m;
}

export function transpose(m) {
  return m[0].map((_, j) => m.map((row) => row[j]));
}

export function matmul(a, b) {
  const n = a.length, k = b.length, p = b[0].length;
  const out = zeros(n, p);
  for (let i = 0; i < n; i++)
    for (let x = 0; x < k; x++) {
      const v = a[i][x];
      for (let j = 0; j < p; j++) out[i][j] += v * b[x][j];
    }
  return out;
}

export function add(a, b) {
  return a.map((row, i) => row.map((v, j) => v + b[i][j]));
}

export function scale(a, s) {
  return a.map((row) => row.map((v) => v * s));
}

export function addBias(a, bias) {
  return a.map((row) => row.map((v, j) => v + bias[j]));
}

export function relu(a) {
  return a.map((row) => row.map((v) => (v > 0 ? v : 0)));
}

export function dot(u, v) {
  let s = 0;
  for (let i = 0; i < u.length; i++) s += u[i] * v[i];
  return s;
}

export function norm(v) {
  return Math.sqrt(dot(v, v));
}

export function cosine(u, v) {
  const d = norm(u) * norm(v);
  return d === 0 ? 0 : dot(u, v) / d;
}

/** Numerically stable softmax over one row. -Infinity entries get weight exactly 0. */
export function softmaxRow(row, temperature = 1) {
  const t = Number.isFinite(temperature) && temperature > 0 ? temperature : 1;
  const m = Math.max(...row);
  if (m === -Infinity) return row.map(() => 0);
  const e = row.map((v) => (v === -Infinity ? 0 : Math.exp((v - m) / t)));
  const s = e.reduce((x, y) => x + y, 0);
  return e.map((v) => v / s);
}

export function softmax(m, temperature = 1) {
  return m.map((row) => softmaxRow(row, temperature));
}

export function layerNorm(m, gain = null, bias = null, eps = 1e-5) {
  return m.map((row) => {
    const mean = row.reduce((x, y) => x + y, 0) / row.length;
    const variance = row.reduce((x, y) => x + (y - mean) * (y - mean), 0) / row.length;
    const inv = 1 / Math.sqrt(variance + eps);
    return row.map((v, j) => ((v - mean) * inv) * (gain ? gain[j] : 1) + (bias ? bias[j] : 0));
  });
}

export function concatCols(mats) {
  return mats[0].map((_, i) => mats.reduce((acc, m) => acc.concat(m[i]), []));
}

export function sliceCols(m, from, to) {
  return m.map((row) => row.slice(from, to));
}

export function argmax(v) {
  let best = 0;
  for (let i = 1; i < v.length; i++) if (v[i] > v[best]) best = i;
  return best;
}

export function round(m, d = 2) {
  const f = 10 ** d;
  if (typeof m === 'number') return Math.round(m * f) / f;
  return m.map((x) => round(x, d));
}
