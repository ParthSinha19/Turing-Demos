// The single pipeline: prepare -> train -> test. Everything the game reports comes from here.
import { trainTree, walkTree, countLeaves, treeDepth } from '../ml/tree.js';
import { trainKnn, predictKnn } from '../ml/knn.js';
import { evaluate } from '../ml/metrics.js';
import { stratifiedSplit } from '../ml/split.js';

export const SEED = 20260;

/**
 * Splits a dataset for a mission.
 *  box    – examples the researcher starts with (may contain recording errors)
 *  crate  – extra examples that can be collected later
 *  test   – never used for training
 *  sealed – opened only once, at submission
 */
export function partition(mission, rows, testFraction = mission.testFraction || 0.25) {
  if (!mission.auto) {
    const pick = (pool) => rows.filter((r) => r.pool === pool);
    return { box: pick('box'), crate: pick('crate'), test: pick('test'), sealed: pick('sealed') };
  }
  const sealedSplit = stratifiedSplit(rows, mission.auto.sealed, SEED);
  const testSplit = stratifiedSplit(sealedSplit.rest, testFraction, SEED + 1);
  return { box: testSplit.rest, crate: [], test: testSplit.held, sealed: sealedSplit.held };
}

/** Copies the training candidates and adds the mission's deliberate recording errors. */
export function corrupt(mission, parts) {
  const box = parts.box.map((r) => ({ ...r }));
  const faults = mission.faults || {};
  const random = stratifiedSplit(box, 0.5, SEED + 7).held; // a repeatable spread of rows
  let i = 0;
  const next = () => random[(i += 3) % random.length];
  const used = new Set();
  const take = () => { let r = next(); while (used.has(r.id)) r = next(); used.add(r.id); return r; };
  const labels = mission.labels;
  for (let n = 0; n < (faults.mislabel || 0); n++) {
    const r = take();
    r.label = labels[(labels.indexOf(r.label) + 1) % labels.length];
    r.fault = 'mislabel';
  }
  for (let n = 0; n < (faults.missing || 0); n++) {
    const r = take();
    r[faults.feature] = null;
    r.fault = 'missing';
  }
  for (let n = 0; n < (faults.outlier || 0); n++) {
    const r = take();
    r[faults.feature] = Math.round(r[faults.feature] * 100) / 10;
    r.fault = 'outlier';
  }
  return { ...parts, box };
}

export function median(values) {
  const s = values.slice().sort((a, b) => a - b);
  return s.length ? (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2 : 0;
}

export function mode(values) {
  const c = {};
  values.forEach((v) => (c[v] = (c[v] || 0) + 1));
  return Object.keys(c).sort((a, b) => c[b] - c[a])[0];
}

const isMissing = (v) => v === null || v === undefined || v === '';

/**
 * prep: { include: [ids], labels: {id: label}, removed: [ids], fixes: {id: {feature: value}},
 *         features: [names], model: 'tree'|'knn', depth, k, missing: 'drop'|'median' }
 */
export function trainingRows(parts, prep, features) {
  const pool = [...parts.box, ...parts.crate];
  const include = new Set(prep.include);
  const removed = new Set(prep.removed || []);
  let rows = pool
    .filter((r) => include.has(r.id) && !removed.has(r.id))
    .map((r) => ({ ...r, ...(prep.fixes || {})[r.id], label: (prep.labels || {})[r.id] ?? r.label }))
    .filter((r) => r.label);
  const fill = {};
  for (const f of features) {
    const known = rows.map((r) => r[f.name]).filter((v) => !isMissing(v));
    fill[f.name] = f.type === 'number' ? median(known) : mode(known);
  }
  if ((prep.missing || 'drop') === 'drop') rows = rows.filter((r) => features.every((f) => !isMissing(r[f.name])));
  else rows = rows.map((r) => fillRow(r, features, fill));
  return { rows, fill };
}

export function fillRow(row, features, fill) {
  const out = { ...row };
  for (const f of features) if (isMissing(out[f.name])) out[f.name] = fill[f.name];
  return out;
}

export function train(rows, features, prep) {
  if (prep.model === 'knn') {
    const k = Math.min(prep.k || 3, rows.length);
    return { type: 'knn', knn: trainKnn(rows, features, { k }), k };
  }
  const tree = trainTree(rows, features, { maxDepth: prep.depth || 5 });
  return { type: 'tree', tree, leaves: countLeaves(tree), depth: treeDepth(tree) };
}

export function predict(model, row, features, fill) {
  const full = fillRow(row, features, fill);
  if (model.type === 'knn') return { predicted: predictKnn(model.knn, full).label };
  return { predicted: walkTree(model.tree, full).label };
}

export function score(model, rows, features, fill, labels) {
  const predictions = rows.map((r) => ({ id: r.id, actual: r.label, ...predict(model, r, features, fill) }));
  return { ...evaluate(predictions, labels), predictions };
}

/** Why can't this config be trained? Returns a child-friendly message, or null. */
export function problemWith(rows, features) {
  if (!features.length) return 'Choose at least one clue for Dot to look at.';
  if (rows.length < 2) return 'Dot needs at least two examples.';
  if (new Set(rows.map((r) => r.label)).size < 2) return 'Dot needs examples of at least two different kinds.';
  return null;
}

export function runExperiment(mission, parts, prep, columns) {
  const features = columns.filter((c) => prep.features.includes(c.name));
  const { rows, fill } = trainingRows(parts, prep, features);
  const problem = problemWith(rows, features);
  if (problem) return { problem };
  const model = train(rows, features, prep);
  return {
    model, features, fill, rows,
    test: score(model, parts.test, features, fill, mission.labels),
    onTraining: score(model, rows, features, fill, mission.labels),
  };
}
