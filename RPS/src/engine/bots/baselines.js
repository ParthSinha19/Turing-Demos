import { MOVES } from '../game/rules.js';
import { StrategyBot } from './Bot.js';
import { mostFrequentMove } from './components/helpers.js';

export function createRandomBot(options = {}) {
  return new StrategyBot({
    id: options.id ?? 'baseline-random',
    name: options.name ?? 'Random Bot',
    version: options.version ?? '1.0.0',
    components: [{ type: 'random', priority: 1, weight: 1 }]
  });
}

export function createCycleBot(options = {}) {
  let index = 0;
  return {
    id: options.id ?? 'baseline-cycle',
    name: options.name ?? 'Cycle Bot',
    version: options.version ?? '1.0.0',
    chooseMove() {
      const move = MOVES[index % MOVES.length];
      index += 1;
      return move;
    }
  };
}

export function createCounterLastMoveBot(options = {}) {
  return new StrategyBot({
    id: options.id ?? 'baseline-counter-last',
    name: options.name ?? 'Last-Move Counter',
    components: [{ type: 'history-counter', priority: 1, weight: 2 }]
  });
}

export function createFrequencyBot(options = {}) {
  return new StrategyBot({
    id: options.id ?? 'baseline-frequency',
    name: options.name ?? 'Frequency Bot',
    components: [{ type: 'frequency', config: { windowSize: options.windowSize ?? 12 }, priority: 1, weight: 2 }]
  });
}

export function createPatternBot(options = {}) {
  return new StrategyBot({
    id: options.id ?? 'baseline-pattern',
    name: options.name ?? 'Pattern Bot',
    components: [{ type: 'pattern', config: { patternLength: 2 }, priority: 1, weight: 2 }]
  });
}

export function createMajorityCounterBot(options = {}) {
  return {
    id: options.id ?? 'baseline-majority-counter',
    name: options.name ?? 'Majority Counter',
    chooseDecision(context) {
      const predicted = mostFrequentMove(context.opponentHistory, context.random);
      if (!predicted) {
        return { move: MOVES[Math.floor(context.random() * MOVES.length)] };
      }
      const counter = { rock: 'paper', paper: 'scissors', scissors: 'rock' }[predicted];
      return { move: counter, predictedOpponentMove: predicted };
    }
  };
}
