export const MOVES = Object.freeze(['rock', 'paper', 'scissors']);

const BEATS = Object.freeze({
  rock: 'scissors',
  paper: 'rock',
  scissors: 'paper'
});

export function assertMove(move) {
  if (!MOVES.includes(move)) {
    throw new TypeError(`Invalid move "${move}". Expected rock, paper or scissors.`);
  }
  return move;
}

export function counterMove(move) {
  assertMove(move);
  return MOVES.find((candidate) => BEATS[candidate] === move);
}

export function getRoundResult(moveA, moveB) {
  assertMove(moveA);
  assertMove(moveB);

  if (moveA === moveB) return { outcome: 'draw', winner: null, loser: null };
  if (BEATS[moveA] === moveB) return { outcome: 'a', winner: 'a', loser: 'b' };
  return { outcome: 'b', winner: 'b', loser: 'a' };
}
