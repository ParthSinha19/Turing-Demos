import test from 'node:test';
import assert from 'node:assert/strict';
import { GameEngine, Match, createHumanPlayer } from '../src/engine/index.js';

test('resolves all outcomes correctly', () => {
  const engine = new GameEngine();
  assert.equal(engine.resolveRound('rock', 'scissors').outcome, 'a');
  assert.equal(engine.resolveRound('scissors', 'rock').outcome, 'b');
  assert.equal(engine.resolveRound('paper', 'paper').outcome, 'draw');
});

test('supports human versus human submitted moves and records scores', () => {
  const match = new Match({
    players: [
      createHumanPlayer({ id: 'one', name: 'Player One' }),
      createHumanPlayer({ id: 'two', name: 'Player Two' })
    ],
    bestOf: 3,
    seed: 4
  });

  match.playRound({ playerA: 'rock', playerB: 'scissors' });
  match.playRound({ playerA: 'paper', playerB: 'scissors' });
  assert.equal(match.stats.one.wins, 1);
  assert.equal(match.stats.two.wins, 1);
  assert.equal(match.status, 'active');

  match.playRound({ playerA: 'rock', playerB: 'rock' });
  assert.equal(match.status, 'completed');
  assert.equal(match.winnerId, null);
  assert.equal(match.stats.one.draws, 1);
});

test('ends a best-of-three match when a player reaches two wins', () => {
  const match = new Match({
    players: [
      createHumanPlayer({ id: 'a' }),
      createHumanPlayer({ id: 'b' })
    ],
    bestOf: 3
  });
  match.playRound({ playerA: 'rock', playerB: 'scissors' });
  match.playRound({ playerA: 'paper', playerB: 'rock' });
  assert.equal(match.status, 'completed');
  assert.equal(match.winnerId, 'a');
  assert.equal(match.rounds.length, 2);
});

test('replays recorded rounds without changing the original result', () => {
  const records = [
    { round: 1, moveA: 'rock', moveB: 'paper' },
    { round: 2, moveA: 'scissors', moveB: 'paper' }
  ];
  const replay = Match.replay(records);
  assert.equal(replay.next().outcome, 'b');
  assert.equal(replay.next().outcome, 'a');
  assert.equal(replay.isFinished, true);
  assert.equal(replay.previous().outcome, 'b');
  replay.reset();
  assert.equal(replay.current, null);
});

test('rejects invalid moves and even best-of lengths', () => {
  const match = new Match({
    players: [createHumanPlayer({ id: 'a' }), createHumanPlayer({ id: 'b' })],
    bestOf: 3
  });
  assert.throws(() => match.playRound({ playerA: 'lizard', playerB: 'rock' }), /Invalid move/);
  assert.throws(() => new Match({
    players: [createHumanPlayer({ id: 'c' }), createHumanPlayer({ id: 'd' })],
    bestOf: 4
  }), /positive odd integer/);
});

test('supports fixed even-length matches in addition to best-of matches', () => {
  const match = new Match({
    players: [createHumanPlayer({ id: 'fixed-a' }), createHumanPlayer({ id: 'fixed-b' })],
    rounds: 4
  });
  match.playRound({ playerA: 'rock', playerB: 'scissors' });
  match.playRound({ playerA: 'paper', playerB: 'scissors' });
  assert.equal(match.status, 'active');
  match.playRound({ playerA: 'rock', playerB: 'rock' });
  match.playRound({ playerA: 'scissors', playerB: 'paper' });
  assert.equal(match.status, 'completed');
  assert.equal(match.rounds.length, 4);
  assert.equal(match.winnerId, 'fixed-a');
  assert.equal(match.getSummary().matchType, 'fixed-rounds');
});


test('checks every one of the nine move combinations', () => {
  const engine = new GameEngine();
  const expected = {
    'rock:rock': 'draw', 'rock:paper': 'b', 'rock:scissors': 'a',
    'paper:rock': 'a', 'paper:paper': 'draw', 'paper:scissors': 'b',
    'scissors:rock': 'b', 'scissors:paper': 'a', 'scissors:scissors': 'draw'
  };
  for (const [pair, outcome] of Object.entries(expected)) {
    const [moveA, moveB] = pair.split(':');
    assert.equal(engine.resolveRound(moveA, moveB).outcome, outcome, pair);
  }
});

test('reset clears rounds, scores, winner and completion state', () => {
  const match = new Match({
    players: [createHumanPlayer({ id: 'reset-a' }), createHumanPlayer({ id: 'reset-b' })],
    bestOf: 1,
    seed: 9
  });
  match.playRound({ playerA: 'rock', playerB: 'scissors' });
  assert.equal(match.status, 'completed');
  match.reset({ seed: 9, matchId: 'reset-match' });
  assert.equal(match.id, 'reset-match');
  assert.equal(match.status, 'active');
  assert.equal(match.winnerId, null);
  assert.deepEqual(match.rounds, []);
  assert.deepEqual(match.stats['reset-a'], { wins: 0, losses: 0, draws: 0 });
});

test('async round execution supports asynchronous bot decisions', async () => {
  const match = new Match({
    players: [
      { id: 'async-a', async chooseDecision() { return { move: 'paper', explanation: 'Async choice' }; } },
      { id: 'async-b', async chooseMove() { return 'rock'; } }
    ],
    bestOf: 1
  });
  const record = await match.playRoundAsync();
  assert.equal(record.outcome, 'a');
  assert.equal(record.explanations['async-a'], 'Async choice');
  assert.equal(match.winnerId, 'async-a');
});
