import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAssistedBot,
  createBareBonesBot,
  createBotStore,
  createLocalStorageAdapter,
  createBaselineBots,
  createProgrammerBot,
  createGameState,
  getWinningMoves,
  validateStrategy,
  evaluateAgainstBaselines,
  compareBotVersions,
} from '../src/engine/index.js';
import { CURRICULUM, CURRICULUM_LESSONS } from '../src/curriculum/years3to6.js';
import { nextBotVersion } from '../src/store/versioning.js';

class TestLocalStorage {
  constructor() { this.items = new Map(); }
  get length() { return this.items.size; }
  key(index) { return [...this.items.keys()][index] ?? null; }
  getItem(key) { return this.items.get(key) ?? null; }
  setItem(key, value) { this.items.set(key, String(value)); }
  removeItem(key) { this.items.delete(key); }
}

test('localStorage adapter lists bots under the configured engine prefix', async () => {
  const storage = new TestLocalStorage();
  const store = createBotStore(createLocalStorageAdapter(storage));
  const bot = createAssistedBot({ id: 'integration-saved', name: 'Integration Bot', template: 'starter' });

  await store.save(bot);
  const listed = await store.list();
  const loaded = await store.load(bot.id);

  assert.equal(listed.length, 1);
  assert.equal(listed[0].id, bot.id);
  assert.equal(loaded.name, bot.name);
  assert.equal(loaded.mode, 'assisted');
});

test('all three bot modes produce valid, legal decisions', async () => {
  const observation = {
    ...createGameState(),
    board: [null, null, null, null, null, null, null, null, null],
  };
  const { getObservation } = await import('../src/engine/index.js');
  const playerObservation = getObservation(observation, 'X');
  const bots = [
    createAssistedBot({ id: 'assisted-integration', template: 'starter' }),
    createBareBonesBot({
      id: 'bare-integration',
      rules: [{ id: 'centre', name: 'Centre', priority: 10, when: { type: 'center-available' }, action: { type: 'select-center' } }],
      fallback: { type: 'select-random-move' },
    }),
    createProgrammerBot({
      id: 'programmer-structured-integration',
      rules: [{ id: 'centre', name: 'Centre', priority: 10, when: { type: 'center-available' }, action: { type: 'select-center' } }],
      fallback: { type: 'select-random-move' },
    }),
  ];

  for (const bot of bots) {
    assert.equal(validateStrategy({ rules: bot.rules, fallback: bot.fallback }).valid, true);
    const decision = await bot.chooseMove(playerObservation, { rng: () => 0.25, seed: 1, turn: 1 });
    assert.ok(playerObservation.legalMoves.includes(decision.move));
  }
});

test('Bare-Bones UI-safe component subset does not expose parameterised components', () => {
  const conditionTypes = [
    'always', 'has-winning-move', 'opponent-has-winning-move', 'center-available',
    'corner-available', 'side-available', 'has-fork-move', 'opponent-has-fork',
  ];
  const actionTypes = [
    'select-winning-move', 'select-blocking-move', 'select-fork-move', 'select-center',
    'select-corner', 'select-opposite-corner', 'select-side', 'select-safest-move', 'select-random-move',
  ];
  for (const type of conditionTypes) {
    assert.equal(validateStrategy({ rules: [{ when: { type }, action: { type: 'select-random-move' } }], fallback: { type: 'select-random-move' } }).valid, true);
  }
  for (const type of actionTypes) {
    assert.equal(validateStrategy({ rules: [{ when: { type: 'always' }, action: { type } }], fallback: { type: 'select-random-move' } }).valid, true);
  }
});

test('Years 3–6 curriculum contains twelve complete lessons and working board puzzles', () => {
  assert.deepEqual(CURRICULUM.map((year) => year.year), ['Year 3', 'Year 4', 'Year 5', 'Year 6']);
  assert.equal(CURRICULUM_LESSONS.length, 12);

  for (const lesson of CURRICULUM_LESSONS) {
    assert.ok(lesson.objective);
    assert.ok(lesson.explanation);
    assert.ok(lesson.activity);
    assert.ok(lesson.assessment.question);
    assert.ok(lesson.assessment.options.length >= 2);
    assert.ok(lesson.assessment.options.some((option) => option.value === lesson.assessment.answer));
    assert.ok(lesson.practice?.screen);
    assert.ok(['play', 'workshop', 'compare'].includes(lesson.practice.screen));
    if (lesson.practice.screen === 'workshop') {
      assert.ok(['assisted', 'barebones', 'programmer'].includes(lesson.practice.mode));
    }
    if (lesson.puzzle) {
      const targetMark = lesson.puzzle.targetMark ?? lesson.puzzle.mark;
      const winningMoves = getWinningMoves(lesson.puzzle.board, targetMark);
      assert.ok(winningMoves.length > 0, `${lesson.id} should have a winning move`);
    }
  }

  const linkedWorkshopModes = new Set(CURRICULUM_LESSONS
    .filter((lesson) => lesson.practice?.screen === 'workshop')
    .map((lesson) => lesson.practice.mode));
  assert.deepEqual([...linkedWorkshopModes].sort(), ['assisted', 'barebones', 'programmer']);
});

test('saving another bot with the same name and mode increments its version', () => {
  const library = [
    { id: 'bot-a', name: 'Comet', mode: 'assisted', version: 1 },
    { id: 'bot-b', name: 'comet', mode: 'assisted', version: 2 },
    { id: 'bot-c', name: 'Comet', mode: 'programmer', version: 1 },
  ];

  assert.equal(nextBotVersion(library, ' Comet ', 'assisted'), 3);
  assert.equal(nextBotVersion(library, 'Comet', 'programmer'), 2);
  assert.equal(nextBotVersion(library, 'New Bot', 'assisted'), 1);
});

test('baseline evaluation and version comparison return consistent statistics', async () => {
  const [random, tactical, perfect] = createBaselineBots();
  const candidate = createAssistedBot({ id: 'bench-candidate', name: 'Candidate' });
  const benchmark = await evaluateAgainstBaselines(candidate, [random, tactical, perfect], {
    gamesPerBaseline: 4,
    swapSides: true,
    seed: 17,
  });

  assert.equal(benchmark.results.length, 3);
  for (const result of benchmark.results) {
    const stats = result.stats.A;
    assert.equal(stats.games, 4);
    assert.equal(stats.wins + stats.losses + stats.draws, 4);
  }

  const challenger = createBareBonesBot({ id: 'bench-challenger', name: 'Candidate', version: 2 });
  const comparison = await compareBotVersions([candidate, challenger], { gamesPerPair: 4, seed: 23 });
  assert.equal(comparison.rankings.length, 2);
  assert.equal(comparison.matchups.length, 1);
  assert.equal(comparison.rankings[0].games, 4);
});
