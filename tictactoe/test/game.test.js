import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyMove, createGameState, getLegalMoves, getObservation, getWinningLine,
  replayMoves, createMatchController, GameError,
} from '../src/engine/index.js';

function expectCode(fn, code) {
  assert.throws(fn, (error) => error instanceof GameError && error.code === code);
}

test('creates an empty 3×3 board and exposes legal moves', () => {
  const state = createGameState();
  assert.equal(state.board.length, 9);
  assert.deepEqual(getLegalMoves(state), [0,1,2,3,4,5,6,7,8]);
  assert.equal(state.currentPlayer, 'X');
});

test('validates moves and never mutates the input state', () => {
  const initial = createGameState();
  const next = applyMove(initial, 4);
  assert.equal(initial.board[4], null);
  assert.equal(next.board[4], 'X');
  expectCode(() => applyMove(next, 4), 'OCCUPIED_CELL');
  expectCode(() => applyMove(next, 9), 'INVALID_MOVE');
});

test('detects all eight winning combinations', () => {
  const winningLines = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ];

  for (const line of winningLines) {
    const board = Array(9).fill(null);
    for (const index of line) board[index] = 'X';
    assert.deepEqual(getWinningLine(board, 'X'), line, `winning line ${line.join('-')}`);
  }
});

test('supports configurable symbols, starting player and win length', () => {
  let state = createGameState({ symbols: ['A', 'B'], startingPlayer: 'B', winLength: 2 });
  state = applyMove(state, 0);
  state = applyMove(state, 3);
  state = applyMove(state, 1);
  assert.equal(state.status, 'won');
  assert.equal(state.winner, 'B');
  assert.equal(state.loser, 'A');
  assert.deepEqual(state.winningLine, [0,1]);
});

test('detects a draw and rejects moves after game over', () => {
  const sequence = [0,1,2,4,3,5,7,6,8];
  let state = createGameState();
  for (const index of sequence) state = applyMove(state, index);
  assert.equal(state.status, 'draw');
  assert.equal(state.winner, null);
  assert.deepEqual(getLegalMoves(state), []);
  expectCode(() => applyMove(state, 0), 'GAME_OVER');
});

test('observation is player-relative and includes opponent history', () => {
  let state = createGameState();
  state = applyMove(state, 0, { decision: { explanation: 'private strategy trace', trace: [{ matched: true }] } });
  state = applyMove(state, 4);
  const observation = getObservation(state, 'X');
  assert.equal(Object.isFrozen(observation.board), true);
  assert.equal(observation.ownMark, 'X');
  assert.equal(observation.opponentMark, 'O');
  assert.equal(observation.opponentMoves.length, 1);
  assert.equal(observation.opponentMoves[0].decision, undefined);
  assert.equal(observation.moveHistory[0].decision, undefined);
  assert.equal(observation.moveNumber, 3);
});

test('human-vs-human controller exports and replays match history', () => {
  const match = createMatchController({ players: { X: { type: 'human' }, O: { type: 'human' } }, seed: 10 });
  const externalSnapshot = match.getSnapshot();
  externalSnapshot.state.board[0] = 'tampered';
  assert.equal(match.getState().board[0], null);
  match.submitHumanMove(0);
  match.submitHumanMove(4);
  match.submitHumanMove(1);
  const history = match.exportHistory();
  const replayed = replayMoves(history);
  assert.deepEqual(replayed.board, match.getState().board);
  assert.equal(match.replay({ throughMove: 2 }).moves.length, 2);
});

test('controller prevents a human from moving on a bot turn', () => {
  const bot = { id: 'test-bot', name: 'Test Bot', chooseMove: ({ legalMoves }) => ({ move: legalMoves[0] }) };
  const match = createMatchController({ players: { X: { type: 'human' }, O: { type: 'bot', bot } } });
  match.submitHumanMove(0);
  expectCode(() => match.submitHumanMove(1), 'NOT_HUMAN_TURN');
});
