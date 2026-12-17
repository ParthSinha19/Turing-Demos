import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Simulator,
  ComparisonEngine,
  createRandomBot,
  createCycleBot,
  createAssistedBot
} from '../src/engine/index.js';

test('runs repeatable bot series and produces valid rates', () => {
  const simulator = new Simulator({ seed: 20 });
  const result = simulator.runSeries({
    botAFactory: () => createRandomBot(),
    botBFactory: () => createCycleBot(),
    matches: 12,
    bestOf: 3
  });
  assert.equal(result.matches, 12);
  assert.equal(result.results.length, 12);
  assert.ok(Math.abs(result.rates.aWinRate + result.rates.bWinRate + result.rates.drawRate - 1) < 1e-9);
});

test('evaluates move frequency and prediction accuracy', () => {
  const simulator = new Simulator({ seed: 7 });
  const report = simulator.evaluateBot({
    botFactory: () => createAssistedBot({ template: 'frequencyScout', id: 'candidate' }),
    opponents: [{ name: 'Cycle', factory: () => createCycleBot() }],
    matchesPerOpponent: 8,
    bestOf: 5
  });
  assert.equal(report.totalMatches, 8);
  assert.ok(report.opponents[0].rounds > 0);
  assert.equal(Object.keys(report.opponents[0].moveFrequencies).length, 3);
});

test('compares multiple bot versions in a tournament table', () => {
  const comparison = new ComparisonEngine({ seed: 11 });
  const result = comparison.compare({
    versions: [
      { id: 'random', name: 'Random', factory: () => createRandomBot() },
      { id: 'cycle', name: 'Cycle', factory: () => createCycleBot() }
    ],
    matchesPerPair: 4,
    bestOf: 3
  });
  assert.equal(result.standings.length, 2);
  assert.equal(result.matchups.length, 1);
});


test('async evaluator reports match rates, all move frequencies and prediction accuracy', async () => {
  const simulator = new Simulator({ seed: 18 });
  const report = await simulator.evaluateBotAsync({
    botFactory: () => createAssistedBot({ template: 'frequencyScout', id: 'candidate-bot' }),
    opponents: [{ name: 'Cycle', factory: () => createCycleBot() }],
    matchesPerOpponent: 6,
    bestOf: 3
  });
  assert.equal(report.totalMatches, 6);
  assert.equal(report.opponents[0].matches, 6);
  assert.equal(Object.values(report.opponents[0].moveFrequencies).reduce((a, b) => a + b, 0), report.opponents[0].rounds);
  assert.ok(report.opponents[0].predictionCount > 0);
  assert.ok(report.opponents[0].predictionAccuracy >= 0 && report.opponents[0].predictionAccuracy <= 1);
});

test('async round-robin comparison supports multiple saved bot versions', async () => {
  const comparison = new ComparisonEngine({ seed: 3 });
  const result = await comparison.compareAsync({
    versions: [
      { id: 'version-1', name: 'My Bot v1', factory: () => createRandomBot() },
      { id: 'version-2', name: 'My Bot v2', factory: () => createCycleBot() }
    ],
    matchesPerPair: 4,
    bestOf: 3
  });
  assert.equal(result.standings.length, 2);
  assert.equal(result.matchups.length, 1);
  assert.equal(result.standings.reduce((sum, entry) => sum + entry.matches, 0), 8);
});
