import test from 'node:test';
import assert from 'node:assert/strict';
import { createMatchController, createAssistedBot, createRandomBot, createGameState, applyMove, getOutcome } from '../src/engine/index.js';

test('human vs bot mode hands control back to the human after bot move', async () => {
  const bot = createRandomBot();
  const match = createMatchController({ players: { X: { type: 'human' }, O: { type: 'bot', bot } }, seed: 7 });
  assert.equal(match.getSnapshot().mode, 'human-vs-bot');
  match.submitHumanMove(0);
  await match.playBotTurn();
  assert.equal(match.getState().moves.length, 2);
  assert.equal(match.getState().currentPlayer, 'X');
});

test('bot vs bot mode can run to completion and records decisions', async () => {
  const match = createMatchController({
    players: { X: { type: 'bot', bot: createAssistedBot() }, O: { type: 'bot', bot: createRandomBot() } },
    seed: 23,
  });
  assert.equal(match.getSnapshot().mode, 'bot-vs-bot');
  const result = await match.runBotsToEnd();
  assert.notEqual(result.state.status, 'active');
  assert.ok(result.state.moves.some((move) => move.decision?.explanation));
});

test('outcome includes winner and loser in a completed game', () => {
  let state = createGameState();
  for (const move of [0,3,1,4,2]) state = applyMove(state, move);
  assert.deepEqual(getOutcome(state), { status: 'won', winner: 'X', loser: 'O', winningLine: [0,1,2] });
});
