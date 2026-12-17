import { MOVES, counterMove } from '../../game/rules.js';

export function mostFrequentMove(moves, random = Math.random) {
  if (!moves.length) return null;
  const counts = Object.fromEntries(MOVES.map((move) => [move, 0]));
  for (const move of moves) counts[move] += 1;
  const highest = Math.max(...Object.values(counts));
  const tied = MOVES.filter((move) => counts[move] === highest);
  return tied.length === 1 ? tied[0] : tied[Math.floor(random() * tied.length)];
}

export function weightedMove(weights, random = Math.random) {
  const entries = MOVES.map((move) => ({ value: move, weight: Number(weights?.[move] ?? 0) }));
  const total = entries.reduce((sum, entry) => sum + Math.max(0, entry.weight), 0);
  if (total <= 0) return null;
  let point = random() * total;
  for (const entry of entries) {
    point -= Math.max(0, entry.weight);
    if (point <= 0) return entry.value;
  }
  return entries.at(-1).value;
}

export function recommendation(move, options = {}) {
  if (!move) return null;
  return {
    move,
    confidence: options.confidence ?? 1,
    predictedOpponentMove: options.predictedOpponentMove ?? null,
    explanation: options.explanation ?? null
  };
}

export function countMoves(moves) {
  const counts = Object.fromEntries(MOVES.map((move) => [move, 0]));
  for (const move of moves) counts[move] += 1;
  return counts;
}

export function findRepeatedContinuation(history, patternLength = 2) {
  if (history.length < patternLength * 2 + 1) return null;
  const tail = history.slice(-patternLength);
  for (let start = history.length - patternLength - 1; start >= 0; start -= 1) {
    const candidate = history.slice(start, start + patternLength);
    if (candidate.every((move, index) => move === tail[index])) {
      return history[start + patternLength] ?? null;
    }
  }
  return null;
}

export function counterRecommendation(predicted, explanation) {
  return predicted
    ? recommendation(counterMove(predicted), {
        confidence: 0.8,
        predictedOpponentMove: predicted,
        explanation
      })
    : null;
}
