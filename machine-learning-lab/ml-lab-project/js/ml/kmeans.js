// k-means with standardised numbers and deterministic farthest-point starting centres.
// Labels are never read here. `history` keeps every step so it can be replayed.
const dist = (a, b) => a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0);

export function standardise(rows, features) {
  const means = [], sds = [];
  for (const f of features) {
    const mean = rows.reduce((s, r) => s + r[f], 0) / rows.length;
    means.push(mean);
    sds.push(Math.sqrt(rows.reduce((s, r) => s + (r[f] - mean) ** 2, 0) / rows.length) || 1);
  }
  return { matrix: rows.map((r) => features.map((f, j) => (r[f] - means[j]) / sds[j])), means, sds };
}

export function kmeans(rows, features, k) {
  const { matrix, means, sds } = standardise(rows, features);
  const centres = [matrix[Math.floor(matrix.length * 0.17)].slice()];
  while (centres.length < k) {
    let best = 0, far = -1;
    matrix.forEach((p, i) => {
      const d = Math.min(...centres.map((c) => dist(p, c)));
      if (d > far) { far = d; best = i; }
    });
    centres.push(matrix[best].slice());
  }
  const real = (c) => c.map((v, j) => v * sds[j] + means[j]);
  let assignments = new Array(matrix.length).fill(-1);
  const history = [{ assignments: assignments.slice(), centres: centres.map(real) }];
  for (let iter = 0; iter < 60; iter++) {
    const next = matrix.map((p) => centres.reduce((bi, c, j) => (dist(p, c) < dist(p, centres[bi]) ? j : bi), 0));
    const changed = next.some((v, i) => v !== assignments[i]);
    assignments = next;
    if (!changed) break;
    centres.forEach((c, j) => {
      const mine = matrix.filter((_, i) => assignments[i] === j);
      if (mine.length) centres[j] = c.map((_, d) => mine.reduce((s, p) => s + p[d], 0) / mine.length);
    });
    history.push({ assignments: assignments.slice(), centres: centres.map(real) });
  }
  const inertia = matrix.reduce((s, p, i) => s + dist(p, centres[assignments[i]]), 0);
  return { assignments, centres: centres.map(real), inertia, history, iterations: history.length - 1 };
}
