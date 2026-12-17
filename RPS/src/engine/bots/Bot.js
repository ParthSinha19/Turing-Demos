import { StrategyEngine } from './StrategyEngine.js';

export class StrategyBot {
  constructor({ id = `bot-${Date.now()}`, name = 'Strategy Bot', components = [], version = '1.0.0', componentRegistry } = {}) {
    this.id = id;
    this.name = name;
    this.version = version;
    this.strategy = new StrategyEngine({ components, componentRegistry });
  }

  chooseDecision(context) {
    return this.strategy.decide(context);
  }

  chooseMove(context) {
    return this.chooseDecision(context).move;
  }
}

export class ProgrammerBot {
  constructor({ id = `programmer-${Date.now()}`, name = 'Programmer Bot', version = '1.0.0', chooseMove }) {
    if (typeof chooseMove !== 'function') {
      throw new TypeError('ProgrammerBot requires a chooseMove(context) function.');
    }
    this.id = id;
    this.name = name;
    this.version = version;
    this.program = chooseMove;
  }

  chooseDecision(context) {
    const output = this.program(Object.freeze({ ...context }));
    const decision = typeof output === 'string' ? { move: output } : output;
    if (!decision || typeof decision !== 'object') {
      throw new TypeError('A programmer bot must return a move or decision object.');
    }
    return decision;
  }

  chooseMove(context) {
    return this.chooseDecision(context).move;
  }
}
