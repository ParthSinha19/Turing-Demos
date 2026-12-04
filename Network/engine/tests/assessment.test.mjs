import test from 'node:test';
import assert from 'node:assert/strict';
import { AssessmentTracker, EngineEventBus } from '../dist/index.js';

test('assessment captures attempts, hints, mistakes and completion evidence', () => {
  let now = 1000;
  const bus = new EngineEventBus('session-1', 'run-1', () => now);
  const events = [];
  bus.subscribe((event) => events.push(event));
  const tracker = new AssessmentTracker('session-1', 'level-1', bus, () => now);
  tracker.recordAttempt();
  tracker.recordDecision('wrong-turn', false);
  tracker.recordDecision('wrong-turn', false);
  tracker.recordHintUsed();
  tracker.recordAlgorithmSelection('bfs');
  assert.equal(tracker.recordPathEfficiency(8, 4), 0.5);
  assert.equal(tracker.recordSequenceAccuracy(3, 4), 0.75);
  tracker.recordDebuggingOutcome(true);
  tracker.recordEvidence({ skillId: 'navigation', evidenceType: 'boolean', value: true });
  now = 2200;
  tracker.setCompleted(false);
  const result = tracker.getResult();
  assert.equal(result.completed, true);
  assert.equal(result.independentlyCompleted, false);
  assert.equal(result.attempts, 1);
  assert.equal(result.hintsUsed, 1);
  assert.equal(result.completionTimeMs, 1200);
  assert.equal(tracker.getDiagnostics().incorrectDecisions, 2);
  assert.equal(tracker.getDiagnostics().repeatedMistakes['wrong-turn'], 2);
  assert.ok(result.skillEvidence.length >= 4);
  assert.equal(events.at(-1).type, 'ASSESSMENT_UPDATED');
});

test('assessment validates path and sequence inputs', () => {
  const tracker = new AssessmentTracker('s', 'l');
  assert.throws(() => tracker.recordPathEfficiency(-1, 2), /finite and non-negative/);
  assert.throws(() => tracker.recordSequenceAccuracy(4, 3), /0 <= correctSteps/);
});
