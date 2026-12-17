import { MOVES, assertMove } from '../../game/rules.js';
import {
  countMoves,
  counterRecommendation,
  findRepeatedContinuation,
  mostFrequentMove,
  recommendation,
  weightedMove
} from './helpers.js';

function randomMove(context) {
  return MOVES[Math.floor(context.random() * MOVES.length)];
}

function conditionMatches(condition, context) {
  const history = context.opponentHistory;
  if (condition.opponentLastMove && history.at(-1) !== condition.opponentLastMove) return false;
  if (condition.opponentLastTwo) {
    const lastTwo = history.slice(-2);
    if (lastTwo.length !== 2 || lastTwo.some((move, index) => move !== condition.opponentLastTwo[index])) return false;
  }
  if (condition.roundAtLeast && context.round < condition.roundAtLeast) return false;
  if (condition.roundAtMost && context.round > condition.roundAtMost) return false;
  if (condition.opponentCountsAtLeast) {
    const counts = countMoves(history);
    for (const [move, minimum] of Object.entries(condition.opponentCountsAtLeast)) {
      if (counts[move] < minimum) return false;
    }
  }
  if (condition.opponentHasRepeatedLastMove) {
    if (history.length < 2 || history.at(-1) !== history.at(-2)) return false;
  }
  return true;
}

export const COMPONENTS = Object.freeze({
  random: {
    label: 'Random choice',
    description: 'Chooses rock, paper or scissors without following a pattern.',
    recommend: (context) => recommendation(randomMove(context), {
      confidence: 0.55,
      explanation: 'Randomly selected a move.'
    })
  },

  fixed: {
    label: 'Fixed preference',
    description: 'Uses a chosen move or a weighted preference for certain moves.',
    recommend: (context, config) => {
      const move = (config.weights ? weightedMove(config.weights, context.random) : null)
        ?? config.move
        ?? 'rock';
      return recommendation(assertMove(move), {
        confidence: 1,
        explanation: `Used the fixed preference for ${move}.`
      });
    }
  },

  conditional: {
    label: 'Conditional rules',
    description: 'Checks conditions and recommends a move when a rule matches.',
    recommend: (context, config) => {
      for (const rule of config.rules ?? []) {
        if (conditionMatches(rule.when ?? {}, context)) {
          return recommendation(assertMove(rule.move), {
            confidence: rule.confidence ?? 1,
            explanation: rule.label ?? 'A conditional rule matched.'
          });
        }
      }
      return null;
    }
  },

  'history-counter': {
    label: 'Opponent history',
    description: 'Counters the opponent’s most recent move.',
    recommend: (context) => counterRecommendation(
      context.opponentHistory.at(-1),
      'Countered the opponent’s most recent move.'
    )
  },

  frequency: {
    label: 'Frequency analysis',
    description: 'Finds the opponent’s most common move and counters it.',
    recommend: (context, config) => {
      const windowSize = config.windowSize ?? 12;
      const history = context.opponentHistory.slice(-windowSize);
      const predicted = mostFrequentMove(history, context.random);
      return counterRecommendation(predicted, 'Countered the opponent’s most frequent move.');
    }
  },

  pattern: {
    label: 'Pattern detection',
    description: 'Looks for a repeated sequence and predicts what may come next.',
    recommend: (context, config) => {
      const predicted = findRepeatedContinuation(context.opponentHistory, config.patternLength ?? 2);
      return counterRecommendation(predicted, 'Used a repeated sequence to predict the next move.');
    }
  },

  prediction: {
    label: 'Opponent prediction',
    description: 'Uses the opponent’s previous move to estimate their next move.',
    recommend: (context, config) => {
      const history = context.opponentHistory;
      if (history.length < 2) return null;
      const last = history.at(-1);
      const followers = [];
      for (let index = 0; index < history.length - 1; index += 1) {
        if (history[index] === last) followers.push(history[index + 1]);
      }
      const sample = followers.length ? followers : history;
      const predicted = mostFrequentMove(sample.slice(-(config.windowSize ?? 20)), context.random);
      return counterRecommendation(predicted, 'Predicted the next move from earlier opponent choices.');
    }
  },

  'counter-strategy': {
    label: 'Counter strategy',
    description: 'Counters a predicted opponent move, using a fallback when there is not enough history.',
    recommend: (context, config) => {
      const history = context.opponentHistory;
      const predicted = history.length
        ? mostFrequentMove(history.slice(-(config.windowSize ?? 8)), context.random)
        : config.fallbackPrediction ?? null;
      return counterRecommendation(predicted, 'Selected the move that beats the predicted opponent move.');
    }
  }
});

export function getComponentReference() {
  return Object.entries(COMPONENTS).map(([type, component]) => ({
    type,
    label: component.label,
    description: component.description
  }));
}
