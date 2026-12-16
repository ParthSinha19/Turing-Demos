import { getWinningLine } from '../core/game.js';
import { pickRandom } from '../core/random.js';
import { createRuleBot } from './strategy.js';

export function createRandomBot({ id = 'baseline-random', name = 'Random Bot' } = {}) {
  return {
    id, name, version: 1, mode: 'baseline', type: 'baseline-bot',
    chooseMove(observation, context = {}) {
      return { move: pickRandom(observation.legalMoves, context.rng ?? Math.random), explanation: 'Random Bot chooses from all legal squares.' };
    },
  };
}

export function createTacticalBot({ id = 'baseline-tactical', name = 'Tactical Bot' } = {}) {
  return createRuleBot({
    id, name, version: 1, mode: 'baseline',
    rules: [
      { id: 'win', name: 'Take a winning move', priority: 100, when: { type: 'has-winning-move' }, action: { type: 'select-winning-move' } },
      { id: 'block', name: 'Block an immediate threat', priority: 90, when: { type: 'opponent-has-winning-move' }, action: { type: 'select-blocking-move' } },
      { id: 'center', name: 'Take the centre', priority: 50, when: { type: 'center-available' }, action: { type: 'select-center' } },
      { id: 'corner', name: 'Take a corner', priority: 20, when: { type: 'corner-available' }, action: { type: 'select-corner' } },
    ],
    fallback: { type: 'select-side' },
    metadata: { baseline: true, description: 'Wins immediately, blocks immediate losses, then prefers centre and corners.' },
  });
}

function minimax(board, current, root, settings, memo) {
  const key = JSON.stringify([board, current, settings.symbols, settings.winLength]);
  if (memo.has(key)) return memo.get(key);
  const winLine = findWinner(board, settings);
  if (winLine) {
    const winner = board[winLine[0]];
    return winner === root ? 10 : -10;
  }
  const legal = board.map((cell, index) => cell === null ? index : null).filter((value) => value !== null);
  if (!legal.length) return 0;

  let best = current === root ? -Infinity : Infinity;
  const other = settings.symbols.find((symbol) => symbol !== current);
  for (const index of legal) {
    const next = board.slice();
    next[index] = current;
    const score = minimax(next, other, root, settings, memo);
    if (current === root) best = Math.max(best, score);
    else best = Math.min(best, score);
  }
  memo.set(key, best);
  return best;
}

function findWinner(board, settings) {
  for (const symbol of settings.symbols) {
    const line = getWinningLine(board, symbol, settings);
    if (line) return line;
  }
  return null;
}

export function createUnbeatableBot({ id = 'baseline-unbeatable', name = 'Perfect Play Bot' } = {}) {
  return {
    id, name, version: 1, mode: 'baseline', type: 'baseline-bot',
    chooseMove(observation) {
      const { board, ownMark, opponentMark, settings } = observation;
      let bestScore = -Infinity;
      let bestMoves = [];
      const memo = new Map();
      for (const index of observation.legalMoves) {
        const next = board.slice();
        next[index] = ownMark;
        const score = minimax(next, opponentMark, ownMark, settings, memo);
        if (score > bestScore) { bestScore = score; bestMoves = [index]; }
        else if (score === bestScore) bestMoves.push(index);
      }
      // Stable positional preference among equally good perfect-play moves.
      const order = [4, 0, 2, 6, 8, 1, 3, 5, 7];
      bestMoves.sort((a, b) => order.indexOf(a) - order.indexOf(b));
      return { move: bestMoves[0], explanation: 'Perfect Play Bot evaluates every legal continuation and chooses an optimal move.' };
    },
  };
}

export function createBaselineBots() {
  return [createRandomBot(), createTacticalBot(), createUnbeatableBot()];
}
