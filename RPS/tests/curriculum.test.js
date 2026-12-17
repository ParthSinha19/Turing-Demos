import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const curriculum = JSON.parse(readFileSync(fileURLToPath(new URL('../src/data/curriculum.json', import.meta.url)), 'utf8'));

test('curriculum has six complete Key Stage 2 missions for Years 3–6', () => {
  assert.deepEqual(curriculum.audience.years, [3, 4, 5, 6]);
  assert.equal(curriculum.missions.length, 6);
  for (const mission of curriculum.missions) {
    assert.ok(mission.learningObjectives.length > 0, `mission ${mission.number} learning objectives`);
    assert.ok(mission.keyVocabulary.length > 0, `mission ${mission.number} vocabulary`);
    assert.ok(mission.practicalActivities.length > 0, `mission ${mission.number} activities`);
    assert.ok(mission.botBuildingChallenges.length > 0, `mission ${mission.number} challenges`);
    assert.ok(mission.hints.length > 0, `mission ${mission.number} hints`);
    assert.ok(mission.assessmentEvidence.length > 0, `mission ${mission.number} assessment evidence`);
    assert.ok(mission.successCriteria.length > 0, `mission ${mission.number} success criteria`);
    assert.deepEqual(Object.keys(mission.yearAdaptations).sort(), ['3', '4', '5', '6']);
    assert.ok(mission.feedback.correct && mission.feedback.tryAgain && mission.feedback.reflection);
    assert.ok(mission.extensionTasks.length > 0);
    for (const challenge of mission.botBuildingChallenges) {
      assert.ok(challenge.title && challenge.task && challenge.acceptance);
    }
  }
});
