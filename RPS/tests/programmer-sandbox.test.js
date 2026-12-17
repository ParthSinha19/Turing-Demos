import test from 'node:test';
import assert from 'node:assert/strict';
import { Worker as NodeWorker } from 'node:worker_threads';
import { testProgrammerCode, buildLiveBot } from '../src/utils/botFactory.js';
import { GameEngine } from '../src/engine/game/index.js';
import { Simulator } from '../src/engine/simulation/Simulator.js';
import { ComparisonEngine } from '../src/engine/simulation/ComparisonEngine.js';
import { createCycleBot } from '../src/engine/bots/baselines.js';

class NodeBrowserWorkerAdapter {
  constructor() {
    this.listeners = { message: [], error: [] };
    this.worker = new NodeWorker(new URL('./helpers/programmer-worker-adapter.js', import.meta.url), { type: 'module' });
    this.worker.on('message', (data) => this.listeners.message.forEach((listener) => listener({ data })));
    this.worker.on('error', (error) => this.listeners.error.forEach((listener) => listener({ message: error.message })));
  }
  addEventListener(type, listener) { this.listeners[type]?.push(listener); }
  postMessage(message) { this.worker.postMessage(message); }
  terminate() { return this.worker.terminate(); }
}

const sampleContext = {
  matchId: 'sandbox-test', round: 2, bestOf: 3,
  ownHistory: ['rock'], opponentHistory: ['scissors'], history: [],
  ownStats: { wins: 1, losses: 0, draws: 0 },
  opponentStats: { wins: 0, losses: 1, draws: 0 },
  playerId: 'student-bot', opponentId: 'sample-opponent', random: () => 0.25
};

test('Programmer Mode executes learner decisions in a Worker and returns explanations', async () => {
  const originalWorker = globalThis.Worker;
  globalThis.Worker = NodeBrowserWorkerAdapter;
  try {
    const decision = await testProgrammerCode(
      "return { move: 'paper', predictedOpponentMove: 'rock', explanation: 'Counters Rock' };",
      sampleContext
    );
    assert.deepEqual(decision, {
      move: 'paper', predictedOpponentMove: 'rock', explanation: 'Counters Rock', confidence: undefined
    });
  } finally {
    if (originalWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = originalWorker;
  }
});

test('Programmer Mode hides page, network and worker globals from learner code', async () => {
  const originalWorker = globalThis.Worker;
  globalThis.Worker = NodeBrowserWorkerAdapter;
  try {
    const decision = await testProgrammerCode(
      "return { move: typeof fetch === 'undefined' && typeof document === 'undefined' && typeof globalThis === 'undefined' ? 'rock' : 'paper', explanation: [typeof fetch, typeof document, typeof self, typeof globalThis].join(',') };",
      sampleContext
    );
    assert.equal(decision.move, 'rock');
    assert.equal(decision.explanation, 'undefined,undefined,undefined,undefined');
  } finally {
    if (originalWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = originalWorker;
  }
});

test('Programmer Mode rejects illegal moves', async () => {
  const originalWorker = globalThis.Worker;
  globalThis.Worker = NodeBrowserWorkerAdapter;
  try {
    await assert.rejects(
      testProgrammerCode("return 'lizard';", sampleContext),
      /rock, paper or scissors/
    );
  } finally {
    if (originalWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = originalWorker;
  }
});

test('Programmer Mode forcibly terminates an infinite loop', async () => {
  const originalWorker = globalThis.Worker;
  globalThis.Worker = NodeBrowserWorkerAdapter;
  try {
    const started = Date.now();
    await assert.rejects(testProgrammerCode('while (true) {}', sampleContext), /took too long/);
    assert.ok(Date.now() - started < 2500, 'Worker timeout should stop learner code promptly.');
  } finally {
    if (originalWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = originalWorker;
  }
});


test('integrated Programmer bot can finish a real human-versus-bot match', async () => {
  const originalWorker = globalThis.Worker;
  globalThis.Worker = NodeBrowserWorkerAdapter;
  let bot;
  try {
    bot = buildLiveBot({
      id: 'programmer-live', name: 'Programmer Live', mode: 'programmer',
      code: "const last = context.opponentHistory.at(-1); if (last === 'rock') return 'paper'; if (last === 'paper') return 'scissors'; return 'rock';"
    });
    const match = new GameEngine().createMatch({
      players: [{ id: 'human' }, bot], bestOf: 1, seed: 12
    });
    const record = await match.playRoundAsync({ playerA: 'rock' });
    assert.equal(record.moveB, 'rock');
    assert.equal(match.status, 'completed');
  } finally {
    bot?.dispose?.();
    if (originalWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = originalWorker;
  }
});

test('Programmer bot works through the training simulator and comparison engine', async () => {
  const originalWorker = globalThis.Worker;
  globalThis.Worker = NodeBrowserWorkerAdapter;
  const factory = () => buildLiveBot({
    id: 'programmer-training', name: 'Programmer Training', mode: 'programmer',
    code: "return ['rock', 'paper', 'scissors'][Math.floor(context.random() * 3)];"
  });
  try {
    const simulation = new Simulator({ seed: 31 });
    const evaluation = await simulation.evaluateBotAsync({
      botFactory: factory,
      opponents: [{ name: 'Cycle', factory: () => createCycleBot() }],
      matchesPerOpponent: 2,
      bestOf: 1
    });
    assert.equal(evaluation.totalMatches, 2);
    assert.equal(evaluation.opponents[0].matches, 2);

    const comparison = new ComparisonEngine({ seed: 32 });
    const tournament = await comparison.compareAsync({
      versions: [
        { id: 'student-code', name: 'Student Code', factory },
        { id: 'cycle', name: 'Cycle', factory: () => createCycleBot() }
      ],
      matchesPerPair: 2,
      bestOf: 1
    });
    assert.equal(tournament.matchups.length, 1);
    assert.equal(tournament.standings.length, 2);
  } finally {
    if (originalWorker === undefined) delete globalThis.Worker;
    else globalThis.Worker = originalWorker;
  }
});
