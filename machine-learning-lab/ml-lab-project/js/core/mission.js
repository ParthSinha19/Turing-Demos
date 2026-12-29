// Mission state and rules. DOM-free so whole missions can be played in tests.
import { partition, corrupt, runExperiment, fillRow } from './experiment.js';
import { trainKnn, neighbours } from '../ml/knn.js';

export function newProgress() {
  return { briefed: false, discovered: false, explored: {}, hypothesis: '', prep: null, trainedSig: '', testedSig: '', runs: [], cases: [], notes: {}, sealed: null, done: false, crateOpen: false };
}

export function defaultPrep(mission, level, parts) {
  return {
    include: level === 'junior' ? [] : level === 'senior' ? null : parts.box.map((r) => r.id),
    labels: {}, removed: [], features: mission.start.slice(), model: 'tree',
    depth: level === 'senior' ? 4 : 6, k: 5, missing: 'drop', testFraction: 0.25,
  };
}

export function partsFor(mission, rows, prep) {
  return corrupt(mission, partition(mission, rows, prep && prep.testFraction));
}

/** Senior missions include every training candidate unless removed. */
export function resolved(prep, parts) {
  return prep.include === null ? { ...prep, include: parts.box.map((r) => r.id) } : prep;
}

export const signature = (prep) => JSON.stringify([
  prep.include && prep.include.slice().sort(), Object.entries(prep.labels).sort(), prep.removed.slice().sort(),
  prep.features.slice().sort(), prep.model, prep.model === 'tree' ? prep.depth : prep.k, prep.missing, prep.testFraction,
]);

export function experiment(mission, data, prep) {
  const parts = partsFor(mission, data.rows, prep);
  return { parts, original: originalLabels(data.rows), ...runExperiment(mission, parts, resolved(prep, parts), data.spec.columns) };
}

export function goalMet(mission, run) {
  return mission.goal <= 1 ? run.accuracy >= mission.goal - 1e-9 : run.correct >= mission.goal;
}

export function goalText(mission, testCount) {
  if (mission.goal <= 1) return `at least ${Math.round(mission.goal * 100)}% correct on unseen examples`;
  return `get ${mission.goal} of the ${testCount || 'surprise'} surprise ones right`;
}

/** What changed between two preparations, in plain words. */
export function changes(before, after, columns) {
  if (!before) return ['First experiment'];
  const label = (n) => (columns.find((c) => c.name === n) || { label: n }).label;
  const out = [];
  const added = after.features.filter((f) => !before.features.includes(f));
  const dropped = before.features.filter((f) => !after.features.includes(f));
  if (added.length) out.push(`Added clue: ${added.map(label).join(', ')}`);
  if (dropped.length) out.push(`Removed clue: ${dropped.map(label).join(', ')}`);
  if (before.include && after.include) {
    const more = after.include.filter((i) => !before.include.includes(i)).length;
    const less = before.include.filter((i) => !after.include.includes(i)).length;
    if (more) out.push(`Added ${more} example${more > 1 ? 's' : ''}`);
    if (less) out.push(`Took out ${less} example${less > 1 ? 's' : ''}`);
  }
  const relabelled = new Set([...Object.keys(before.labels), ...Object.keys(after.labels)]);
  const n = [...relabelled].filter((id) => before.labels[id] !== after.labels[id] && (!before.include || before.include.includes(id))).length;
  if (n) out.push(`Changed ${n} label${n > 1 ? 's' : ''}`);
  if (before.removed.length !== after.removed.length) out.push(`Rows removed: ${before.removed.length} → ${after.removed.length}`);
  if (before.model !== after.model) out.push(`Model: ${after.model === 'knn' ? 'nearest neighbours' : 'decision tree'}`);
  else if (after.model === 'tree' && before.depth !== after.depth) out.push(`Tree depth ${before.depth} → ${after.depth}`);
  else if (after.model === 'knn' && before.k !== after.k) out.push(`k ${before.k} → ${after.k}`);
  if (before.missing !== after.missing) out.push(`Missing values: ${after.missing === 'drop' ? 'drop rows' : 'fill with typical value'}`);
  if (before.testFraction !== after.testFraction) out.push(`Test share → ${Math.round(after.testFraction * 100)}% (different test set!)`);
  return out.length ? out : ['No change'];
}

/** Adds a finished test to the log. Returns discovery ids earned. */
export function recordRun(mission, progress, result, data) {
  const sig = signature(progress.prep);
  if (progress.testedSig === sig) return [];
  const prev = progress.runs[progress.runs.length - 1];
  const prep = JSON.parse(JSON.stringify(progress.prep));
  const t = result.test;
  const run = {
    n: progress.runs.length + 1, prep, correct: t.correct, total: t.total, accuracy: t.accuracy,
    trainAccuracy: result.onTraining.accuracy, examples: result.rows.length,
    features: prep.features.slice(), model: prep.model === 'knn' ? `${result.model.k}-nearest neighbours` : `decision tree (depth ${result.model.depth}, ${result.model.leaves} leaves)`,
    perClass: t.perClass, matrix: t.matrix, mistakes: t.predictions.filter((p) => p.actual !== p.predicted),
    changes: changes(prev && prev.prep, prep, data.spec.columns),
  };
  progress.runs.push(run);
  progress.testedSig = sig;
  const found = ['first', 'unseen'];
  if (run.trainAccuracy - run.accuracy > 0.15 && run.total >= 8) found.push('overfit');
  if (prev && prev.total === run.total) {
    if (run.correct > prev.correct) found.push('better');
    if (run.correct < prev.correct) found.push('worse');
    if (run.features.slice().sort().join() !== prev.features.slice().sort().join() && run.correct !== prev.correct) found.push('clueChange');
  }
  return found;
}

export function canSubmit(mission, progress) {
  const reasons = [];
  if (!progress.runs.length) reasons.push('Test your model');
  if (!progress.cases.length) reasons.push('Solve one case in the Investigation Room');
  if (progress.runs.length < 2) reasons.push('Change something and test again');
  if (progress.runs.length >= 2 && progress.runs.length < 3 && !progress.runs.some((r) => goalMet(mission, r))) {
    reasons.push('Reach the goal, or try one more experiment');
  }
  return { ok: !reasons.length, reasons };
}

export const CAUSES = {
  unseen: 'It never learned from one like this',
  few: 'Too few examples of the right kind',
  label: 'A training example has the wrong label',
  clues: 'The chosen clues can’t tell them apart',
};

/** Checks a child's theory about one test example against the real training data. */
export function diagnose(cause, result, testRow) {
  const { rows, features, fill } = result;
  const row = fillRow(testRow, features, fill);
  const same = (a, b) => features.every((f) => (f.type === 'number' ? Math.abs(a[f.name] - b[f.name]) <= (Math.abs(b[f.name]) * 0.1 || 0.5) : a[f.name] === b[f.name]));
  const trueLabel = (r) => result.original.get(r.id);
  const near = neighbours(trainKnn(rows, features, { k: 5 }), row, Math.min(5, rows.length)).map((n) => n.row);
  const count = (l) => rows.filter((r) => r.label === l).length;
  const most = Math.max(...[...new Set(rows.map((r) => r.label))].map(count));
  const mine = count(testRow.label);
  const wrong = near.filter((r) => r.label !== trueLabel(r));
  const twins = rows.filter((r) => r.label !== testRow.label && features.every((f) => r[f.name] === row[f.name]));
  const facts = {
    unseen: [!rows.some((r) => r.label === testRow.label && same(r, row)), 'no training example of the right kind had matching clues', 'some training examples of the right kind did have matching clues'],
    few: [mine < 3 || mine <= most / 2, `there were only ${mine} “${testRow.label}” examples, against ${most} of the biggest kind`, `there were ${mine} “${testRow.label}” examples, which is a fair share`],
    label: [wrong.length > 0, `${wrong.length} of the most similar training examples carry a wrong label`, 'the most similar training examples all have correct labels'],
    clues: [twins.length > 0, `${twins.length} training example(s) with a different label have exactly the same clues`, 'no training example with a different label shares all its clues'],
  };
  const [supported, yes, no] = facts[cause];
  return { supported, text: supported ? `The evidence supports this: ${yes}.` : `The evidence does not support this: ${no}.`, near, wrongIds: wrong.map((r) => r.id) };
}

export const originalLabels = (rows) => new Map(rows.map((r) => [r.id, r.label]));
