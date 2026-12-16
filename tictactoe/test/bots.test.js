import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createGameState, applyMove, getObservation,
  createRuleBot, createBareBonesBot, createAssistedBot, getAssistedSuggestions, getAssistedChallenge, checkAssistedChallenge,
  createRandomBot, createTacticalBot, createUnbeatableBot, createBaselineBots,
  createProgrammerBot, validateProgrammerSource, validateStrategy,
  serializeBot, deserializeBot, createBotStore, createMemoryStorageAdapter,
  simulateBatch, compareBotVersions, evaluateAgainstBaselines,
} from '../src/engine/index.js';

function buildObservation(sequence, player = 'X') {
  let state = createGameState();
  for (const move of sequence) state = applyMove(state, move);
  return getObservation(state, player);
}

test('rule bot prioritises an immediate win over lower-priority rules', () => {
  const bot = createRuleBot({
    name: 'Winner',
    rules: [
      { id: 'center', priority: 1, when: { type: 'always' }, action: { type: 'select-center' } },
      { id: 'win', priority: 100, when: { type: 'has-winning-move' }, action: { type: 'select-winning-move' } },
    ],
  });
  const observation = buildObservation([0,3,1,4]);
  const decision = bot.chooseMove(observation);
  assert.equal(decision.move, 2);
  assert.equal(decision.ruleId, 'win');
  assert.match(decision.explanation, /winning square/i);
});

test('fork components identify a move that creates two immediate threats', () => {
  const bot = createRuleBot({
    rules: [{ id: 'fork', name: 'Create a fork', priority: 10, when: { type: 'has-fork-move' }, action: { type: 'select-fork-move' } }],
  });
  const observation = buildObservation([0,1,2,3], 'X');
  const decision = bot.chooseMove(observation);
  assert.equal(decision.ruleId, 'fork');
  assert.ok([4,8].includes(decision.move));
});

test('rule bot blocks an immediate opponent win', () => {
  const bot = createRuleBot({
    rules: [{ id: 'block', priority: 20, when: { type: 'opponent-has-winning-move' }, action: { type: 'select-blocking-move' } }],
  });
  const observation = buildObservation([0,3,1,4], 'O');
  const decision = bot.chooseMove(observation);
  assert.equal(decision.move, 2);
});

test('nested conditions and variables work in Programmer Mode', () => {
  const bot = createProgrammerBot({
    variables: { boldness: 0.8 },
    rules: [{
      id: 'nested', priority: 1,
      when: { type: 'all', conditions: [
        { type: 'variable', name: 'boldness', operator: 'gte', value: 0.5 },
        { type: 'any', conditions: [{ type: 'center-available' }, { type: 'corner-available' }] },
      ] },
      action: { type: 'sequence', actions: [{ type: 'set-variable', name: 'lastPlan', value: 'central' }, { type: 'select-center' }, { type: 'select-corner' }] },
    }],
  });
  const observation = buildObservation([]);
  const decision = bot.chooseMove(observation);
  assert.equal(decision.move, 4);
  assert.equal(decision.variables.lastPlan, 'central');
  assert.equal(bot.mode, 'programmer');
});

test('Assisted Mode provides templates, suggestions and challenges', () => {
  const bot = createAssistedBot({ template: 'starter' });
  assert.equal(bot.mode, 'assisted');
  assert.equal(bot.rules.length, 4);
  assert.equal(checkAssistedChallenge(bot, 'finish-a-win').complete, true);
  bot.rules[0].when.type = 'always';
  assert.equal(createAssistedBot({ template: 'starter' }).rules[0].when.type, 'has-winning-move');
  const observation = buildObservation([0,3,1,4]);
  assert.ok(getAssistedSuggestions(observation).some((item) => item.title === 'You can win now'));
  assert.equal(getAssistedChallenge(0).id, 'finish-a-win');
});

test('Bare-Bones Mode can start empty and still always has a fallback', () => {
  const bot = createBareBonesBot({ rules: [], fallback: { type: 'select-random-move' } });
  const decision = bot.chooseMove(buildObservation([]), { rng: () => 0 });
  assert.equal(bot.rules.length, 0);
  bot.rules.push({ id: 'take-centre', name: 'Take centre', priority: 1, when: { type: 'center-available' }, action: { type: 'select-center' } });
  const updated = bot.chooseMove(buildObservation([]), { rng: () => 0 });
  assert.equal(updated.move, 4, 'changes to the Bare-Bones workspace must affect the bot');
  assert.equal(decision.move, 0);
  assert.equal(decision.ruleId, null);
});

test('baseline bots always choose legal moves', () => {
  const observation = buildObservation([]);
  for (const bot of createBaselineBots()) {
    const decision = bot.chooseMove(observation, { rng: () => 0.5 });
    assert.ok(observation.legalMoves.includes(decision.move), bot.name);
  }
});

test('unbeatable bot never loses against the tactical bot over both sides', async () => {
  const result = await simulateBatch({ botA: createUnbeatableBot(), botB: createTacticalBot(), games: 20, swapSides: true, seed: 22 });
  assert.equal(result.stats.A.losses, 0);
});

test('raw JavaScript Programmer Mode requires an injected sandbox and validates result moves', async () => {
  const sandbox = {
    validate: async (source) => ({ valid: source.includes('return'), errors: [] }),
    run: async (_source, observation) => ({ move: observation.legalMoves[0], explanation: 'sandbox result' }),
  };
  const sourceBot = createProgrammerBot({ source: 'return { move: legalMoves[0] };', sandbox });
  assert.deepEqual(await sourceBot.validate(), { valid: true, errors: [] });
  const decision = await sourceBot.chooseMove(buildObservation([]));
  assert.equal(decision.move, 0);
  assert.equal(validateProgrammerSource('x', {}).valid, false);
  assert.throws(() => createProgrammerBot({ source: 'return 1;' }), /sandbox adapter/i);
});

test('strategy validator reports malformed components', () => {
  const result = validateStrategy({
    rules: [{ when: { type: 'made-up-condition' }, action: { type: 'made-up-action' } }],
    fallback: { type: 'select-random-move' },
  });
  assert.equal(result.valid, false);
  assert.ok(result.errors.length >= 2);
});

test('bot serialization and storage preserve editable strategy config', async () => {
  const original = createAssistedBot({ template: 'defender', name: 'Defender', id: 'defender-1' });
  const restored = deserializeBot(serializeBot(original));
  assert.equal(restored.mode, 'assisted');
  assert.equal(restored.rules.length, original.rules.length);
  const store = createBotStore(createMemoryStorageAdapter());
  await store.save(original);
  assert.equal((await store.list()).length, 1);
  assert.equal((await store.load('defender-1')).name, 'Defender');
  await store.remove('defender-1');
  assert.equal((await store.list()).length, 0);
});

test('batch evaluation, baseline evaluation and version comparison produce stats', async () => {
  const tactical = createTacticalBot();
  const random = createRandomBot();
  const batch = await simulateBatch({ botA: tactical, botB: random, games: 6, includeMatches: true, seed: 99 });
  assert.equal(batch.stats.A.games, 6);
  assert.equal(batch.matches.length, 6);
  const baselineResults = await evaluateAgainstBaselines(tactical, [random], { gamesPerBaseline: 4 });
  assert.equal(baselineResults.results[0].stats.A.games, 4);
  const comparison = await compareBotVersions([tactical, createUnbeatableBot()], { gamesPerPair: 4 });
  assert.equal(comparison.rankings.length, 2);
  const customMarks = await simulateBatch({ botA: tactical, botB: random, games: 4, settings: { symbols: ['A', 'B'], startingPlayer: 'B' }, seed: 33 });
  assert.equal(customMarks.stats.A.games, 4);
});
