import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseCSV, toRows } from '../js/core/data.js';
import { partition, corrupt, trainingRows } from '../js/core/experiment.js';
import { newProgress, defaultPrep, partsFor, experiment, recordRun, canSubmit, diagnose, CAUSES, goalMet, signature } from '../js/core/mission.js';
import { trainTree, walkTree } from '../js/ml/tree.js';
import { kmeans } from '../js/ml/kmeans.js';
import { MISSIONS, PRACTICE } from '../js/content/missions.js';
import { MISSION_NOTES } from '../js/content/teacher.js';

const root = new URL('../', import.meta.url);
const manifest = JSON.parse(readFileSync(new URL('datasets/dataset-manifest.json', root)));
const load = (id) => {
  if (id === 'practice') return PRACTICE.data;
  const spec = manifest.datasets.find((d) => d.id === id);
  return { spec, rows: toRows(parseCSV(readFileSync(new URL(spec.assetPath, root), 'utf8')), spec) };
};
const levelOf = (m) => m.level;
const all = [...MISSIONS, PRACTICE.mission];

/** A diligent child: every example, true labels, then the given features. */
function ideal(mission, data, features) {
  const level = levelOf(mission);
  const prep = defaultPrep(mission, level, partsFor(mission, data.rows));
  const parts = partsFor(mission, data.rows, prep);
  const truth = new Map(data.rows.map((r) => [r.id, r.label]));
  const pool = [...parts.box, ...parts.crate];
  if (level !== 'senior') prep.include = pool.map((r) => r.id);
  for (const r of pool) if (level === 'junior' || r.fault === 'mislabel') prep.labels[r.id] = truth.get(r.id);
  if (level === 'senior') prep.removed = parts.box.filter((r) => r.fault === 'outlier').map((r) => r.id);
  prep.features = features;
  return prep;
}

function subsets(list) {
  return list.reduce((acc, f) => acc.concat(acc.map((s) => [...s, f])), [[]]).filter((s) => s.length);
}

test('every dataset loads, matches its manifest and every mission is consistent', () => {
  for (const spec of manifest.datasets) assert.ok(load(spec.id).rows.length > 10, spec.id);
  assert.equal(load('iris').rows.length, 150);
  assert.equal(load('penguins').rows.length, 344);
  for (const m of all) {
    const data = load(m.dataset);
    const names = data.spec.columns.map((c) => c.name);
    for (const f of [...m.features, ...m.start]) assert.ok(names.includes(f), `${m.id}: ${f}`);
    for (const r of data.rows) assert.ok(m.labels.includes(r.label), `${m.id}: unexpected label ${r.label}`);
    if (m.id !== 'practice') assert.ok(MISSION_NOTES[m.id], `teacher note for ${m.id}`);
  }
});

test('training never contains test or sealed examples', () => {
  for (const m of all) {
    const data = load(m.dataset);
    for (const fraction of [0.2, 0.25, 0.3, 0.4]) {
      const parts = corrupt(m, partition(m, data.rows, fraction));
      const held = new Set([...parts.test, ...parts.sealed].map((r) => r.id));
      assert.ok(parts.test.length >= 4, m.id);
      assert.ok([...parts.box, ...parts.crate].every((r) => !held.has(r.id)), m.id);
      // Even if a child's saved list named a test row, it cannot get in.
      const sneaky = { include: data.rows.map((r) => r.id), labels: {}, removed: [] };
      assert.ok(trainingRows(parts, sneaky, []).rows.every((r) => !held.has(r.id)), m.id);
    }
    const original = load(m.dataset).rows;
    const parts = partsFor(m, original);
    assert.ok(parts.test.every((r) => !r.fault), `${m.id}: test rows are never altered`);
  }
});

test('every mission goal can be reached with good preparation', () => {
  for (const m of all) {
    const data = load(m.dataset);
    let best = null;
    for (const features of subsets(m.features)) {
      const prep = ideal(m, data, features);
      for (const depth of [3, 4, 6]) {
        const res = experiment(m, data, { ...prep, depth });
        if (res.problem) continue;
        if (!best || res.test.accuracy > best.test.accuracy) best = res;
      }
    }
    assert.ok(goalMet(m, best.test), `${m.id}: best is ${best.test.correct}/${best.test.total}`);
  }
});

test('a first, careless attempt leaves something to investigate in Years 1-5', () => {
  for (const m of all.filter((q) => q.level !== 'senior')) {
    const data = load(m.dataset);
    const prep = defaultPrep(m, m.level, partsFor(m, data.rows));
    const parts = partsFor(m, data.rows, prep);
    if (m.level === 'junior') {
      prep.include = parts.box.map((r) => r.id);
      parts.box.forEach((r) => (prep.labels[r.id] = r.label));
    }
    if (!prep.features.length) prep.features = m.features.slice(0, 2);
    const res = experiment(m, data, prep);
    assert.ok(res.test.correct < res.test.total, `${m.id}: ${res.test.correct}/${res.test.total}`);
  }
});

test('selected features really change the model', () => {
  const m = MISSIONS.find((q) => q.id === 's-iris');
  const data = load('iris');
  const sepals = experiment(m, data, ideal(m, data, ['sepal_width_cm']));
  const petals = experiment(m, data, ideal(m, data, ['petal_width_cm']));
  assert.ok(petals.test.accuracy > sepals.test.accuracy);
  assert.equal(petals.model.tree.feature, 'petal_width_cm');
});

test('a full mission: test, investigate, improve, submit', () => {
  const m = MISSIONS.find((q) => q.id === 'j-fruit');
  const data = load('fruit');
  const progress = newProgress();
  progress.prep = defaultPrep(m, 'junior', partsFor(m, data.rows));
  const box = partsFor(m, data.rows, progress.prep).box;
  progress.prep.include = box.map((r) => r.id);
  box.forEach((r) => (progress.prep.labels[r.id] = r.label));
  let res = experiment(m, data, progress.prep);
  assert.ok(recordRun(m, progress, res, data).includes('first'));
  assert.deepEqual(recordRun(m, progress, res, data), [], 'the same experiment is not logged twice');
  assert.equal(canSubmit(m, progress).ok, false);
  const wrong = res.test.predictions.find((p) => p.actual !== p.predicted);
  const row = res.parts.test.find((r) => r.id === wrong.id);
  for (const cause of Object.keys(CAUSES)) assert.equal(typeof diagnose(cause, res, row).supported, 'boolean');
  assert.equal(diagnose('unseen', res, row).supported, true);
  assert.equal(diagnose('label', res, row).supported, false);
  progress.cases.push({});
  progress.prep = ideal(m, data, m.features);
  res = experiment(m, data, progress.prep);
  assert.ok(recordRun(m, progress, res, data).includes('better'));
  assert.equal(canSubmit(m, progress).ok, true, canSubmit(m, progress).reasons.join());
  assert.match(progress.runs[1].changes.join(), /Added 8 examples/);
  assert.equal(progress.testedSig, signature(progress.prep));
});

test('mislabelled training data is found by the evidence check', () => {
  const m = MISSIONS.find((q) => q.id === 'r-census');
  const data = load('animals');
  const prep = ideal(m, data, ['covering', 'habitat']);
  prep.labels = {};
  const res = experiment(m, data, prep);
  assert.ok(res.parts.test.some((row) => diagnose('label', res, row).supported));
});

test('overfitting is visible on the noisy sensor data', () => {
  const m = MISSIONS.find((q) => q.id === 's-sensors');
  const data = load('sensors');
  const res = experiment(m, data, { ...ideal(m, data, m.features), model: 'knn', k: 1 });
  assert.ok(res.onTraining.accuracy - res.test.accuracy > 0.2);
});

test('missing values: dropping and filling both work on penguins', () => {
  const m = MISSIONS.find((q) => q.id === 's-final');
  const data = load('penguins');
  const prep = ideal(m, data, ['flipper_length_mm', 'bill_length_mm', 'sex']);
  const drop = experiment(m, data, prep), fill = experiment(m, data, { ...prep, missing: 'median' });
  assert.ok(fill.rows.length > drop.rows.length);
  assert.ok(fill.rows.every((r) => r.sex));
  assert.equal(drop.test.total, fill.test.total);
});

test('tree handles category splits and unseen values', () => {
  const rows = [{ id: 1, c: 'red', label: 'a' }, { id: 2, c: 'blue', label: 'b' }];
  const tree = trainTree(rows, [{ name: 'c', type: 'category' }]);
  assert.equal(walkTree(tree, { c: 'red' }).label, 'a');
  assert.ok(['a', 'b'].includes(walkTree(tree, { c: 'mauve' }).label));
});

test('k-means never reads labels and is repeatable', () => {
  const rows = load('iris').rows;
  const feats = ['petal_length_cm', 'petal_width_cm'];
  const a = kmeans(rows, feats, 3);
  const b = kmeans(rows.map((r) => ({ ...r, label: 'x' })), feats, 3);
  assert.deepEqual(a.assignments, b.assignments);
  assert.equal(new Set(a.assignments).size, 3);
  assert.ok(kmeans(rows, feats, 4).inertia < a.inertia);
});
