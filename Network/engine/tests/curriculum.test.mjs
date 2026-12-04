import test from 'node:test';
import assert from 'node:assert/strict';
import { validateLevelConfig, validateCurriculum, evaluateMission, EngineEventBus } from '../dist/index.js';
import { sampleLevel } from './helpers.mjs';

test('valid example level passes configuration validation', () => {
  const issues = validateLevelConfig(sampleLevel());
  assert.deepEqual(issues, []);
});

test('level validation catches unsupported templates, invalid references and criteria', () => {
  const level = sampleLevel();
  level.environment.templateId = 'undocumented-world';
  level.mission.targetNodeId = 'not-a-node';
  level.engineRequirements.push('made-up-engine');
  level.assessment.criteria[0].skillId = 'undeclared-skill';
  const issues = validateLevelConfig(level);
  assert.ok(issues.some((issue) => issue.code === 'UNSUPPORTED_TEMPLATE'));
  assert.ok(issues.some((issue) => issue.code === 'UNKNOWN_TARGET_NODE'));
  assert.ok(issues.some((issue) => issue.code === 'UNKNOWN_ENGINE_REQUIREMENT'));
  assert.ok(issues.some((issue) => issue.code === 'UNKNOWN_CRITERION_SKILL'));
});

test('curriculum validation checks world-to-level mappings', () => {
  const level = sampleLevel();
  const world = {
    id: 'island-explorer', title: 'Island Explorer', description: 'Traversal.',
    learningThemes: ['graphs'], levelIds: ['island-01'], order: 1,
  };
  assert.deepEqual(validateCurriculum([world], [level]), []);
  const issues = validateCurriculum([world], [{ ...level, id: 'orphan-level' }]);
  assert.ok(issues.some((issue) => issue.code === 'UNKNOWN_WORLD_LEVEL'));
  assert.ok(issues.some((issue) => issue.code === 'LEVEL_NOT_LISTED_IN_WORLD'));
});

test('mission evaluator handles mixed success conditions and publishes state', () => {
  const bus = new EngineEventBus('s', 'r');
  const events = [];
  bus.subscribe((event) => events.push(event));
  const result = evaluateMission('mission-1', [
    { type: 'REACH_TARGET' },
    { type: 'PATH_MAX_EDGES', maxEdges: 2 },
    { type: 'POSITION_WITHIN_TOLERANCE', tolerance: 0.5 },
  ], {
    reachedTarget: true,
    pathNodeIds: ['A', 'B', 'C'],
    estimatedPosition: { x: 1.1, y: 2 },
    targetPosition: { x: 1, y: 2 },
  }, bus);
  assert.equal(result.completed, true);
  assert.equal(events.at(-1).type, 'MISSION_STATE_UPDATED');
});
