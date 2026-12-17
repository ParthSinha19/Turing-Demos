import test from 'node:test';
import assert from 'node:assert/strict';
import {
  StrategyBot,
  createAssistedBot,
  createBareBonesWorkspace,
  createProgrammerBot,
  createRandomBot,
  BotVersionStore,
  ComponentRegistry,
  getComponentReference
} from '../src/engine/index.js';

const context = (opponentHistory = []) => ({
  round: opponentHistory.length + 1,
  opponentHistory,
  ownHistory: [],
  random: () => 0.1
});

test('assisted, bare-bones and programmer modes share the game bot contract', () => {
  const assisted = createAssistedBot({ template: 'randomExplorer', id: 'assisted' });
  const workspace = createBareBonesWorkspace({ id: 'bare' });
  workspace.add('history-counter', { priority: 2, weight: 1 });
  const bare = workspace.build();
  const programmer = createProgrammerBot({
    id: 'programmer',
    chooseMove: () => 'paper'
  });

  for (const bot of [assisted, bare, programmer]) {
    assert.ok(['rock', 'paper', 'scissors'].includes(bot.chooseMove(context(['rock']))));
  }
  assert.equal(programmer.chooseMove(context()), 'paper');
});

test('history counter beats the opponent last move', () => {
  const bot = new StrategyBot({
    id: 'counter',
    components: [{ type: 'history-counter', priority: 1, weight: 1 }]
  });
  assert.equal(bot.chooseMove(context(['rock'])), 'paper');
  assert.equal(bot.chooseMove(context(['paper'])), 'scissors');
  assert.equal(bot.chooseMove(context(['scissors'])), 'rock');
});

test('conditional rules are evaluated in order', () => {
  const bot = new StrategyBot({
    id: 'conditional',
    components: [{
      type: 'conditional',
      config: { rules: [
        { when: { opponentLastMove: 'rock' }, move: 'paper' },
        { when: { roundAtLeast: 1 }, move: 'scissors' }
      ] }
    }]
  });
  assert.equal(bot.chooseMove(context(['rock'])), 'paper');
  assert.equal(bot.chooseMove(context([])), 'scissors');
});

test('component reference documents the reusable component set', () => {
  const types = getComponentReference().map((item) => item.type);
  for (const type of ['random', 'fixed', 'conditional', 'history-counter', 'pattern', 'frequency', 'prediction', 'counter-strategy']) {
    assert.ok(types.includes(type));
  }
});

test('bare-bones workspace supports update, remove and clean export', () => {
  const workspace = createBareBonesWorkspace();
  const id = workspace.add('fixed', { config: { move: 'paper' } });
  workspace.update(id, { weight: 3 });
  assert.equal(workspace.exportConfig().components[0].weight, 3);
  workspace.remove(id);
  assert.equal(workspace.exportConfig().components.length, 0);
});

test('component bot versions can be saved, restored and used as factories', () => {
  const store = new BotVersionStore();
  const original = new StrategyBot({
    id: 'versioned-bot',
    name: 'Versioned Bot',
    version: '1.0.0',
    components: [{ type: 'fixed', config: { move: 'paper' }, priority: 1, weight: 1 }]
  });
  store.save(original, 'First working version');
  const restored = store.restore('versioned-bot', '1.0.0');
  assert.equal(restored.chooseMove(context()), 'paper');
  assert.equal(store.createFactory('versioned-bot', '1.0.0')().version, '1.0.0');
  assert.equal(store.list('versioned-bot').length, 1);
});

test('component registry supports reusable custom strategy components', () => {
  const registry = new ComponentRegistry();
  registry.register('always-scissors', {
    label: 'Always Scissors',
    description: 'A small extension component for testing.',
    recommend: () => ({ move: 'scissors', confidence: 1 })
  });
  const bot = new StrategyBot({
    id: 'custom-component-bot',
    components: [{ type: 'always-scissors', priority: 1, weight: 1 }],
    componentRegistry: registry
  });
  assert.equal(bot.chooseMove(context()), 'scissors');
  assert.ok(registry.list().some((item) => item.type === 'always-scissors'));
});


test('pattern component predicts the continuation of a repeated sequence', () => {
  const bot = new StrategyBot({
    id: 'pattern-test',
    components: [{ type: 'pattern', config: { patternLength: 2 }, priority: 1, weight: 1 }]
  });
  const decision = bot.chooseDecision(context(['rock', 'paper', 'scissors', 'rock', 'paper']));
  assert.equal(decision.predictedOpponentMove, 'scissors');
  assert.equal(decision.move, 'rock');
  assert.match(decision.explanation, /component recommendation/);
});
