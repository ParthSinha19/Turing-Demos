import { MOVES } from '../game/rules.js';
import { defaultComponentRegistry } from './ComponentRegistry.js';

export class StrategyEngine {
  constructor({ components = [], componentRegistry = defaultComponentRegistry } = {}) {
    this.componentRegistry = componentRegistry;
    this.components = components.map((component, index) => ({
      id: component.id ?? `component-${index + 1}`,
      type: component.type,
      config: component.config ?? {},
      priority: Number(component.priority ?? 1),
      weight: Number(component.weight ?? 1),
      enabled: component.enabled !== false
    }));

    for (const component of this.components) {
      if (!this.componentRegistry.has(component.type)) {
        throw new TypeError(`Unknown bot component type: ${component.type}`);
      }
      if (component.priority < 0 || component.weight < 0) {
        throw new RangeError('Component priority and weight cannot be negative.');
      }
    }
  }

  decide(context) {
    const votes = Object.fromEntries(MOVES.map((move) => [move, 0]));
    const predictionVotes = Object.fromEntries(MOVES.map((move) => [move, 0]));
    const results = [];

    for (const component of this.components) {
      if (!component.enabled) continue;
      const implementation = this.componentRegistry.get(component.type);
      const suggestion = implementation.recommend(context, component.config);
      if (!suggestion) continue;

      const strength = component.priority * component.weight * suggestion.confidence;
      votes[suggestion.move] += strength;
      if (suggestion.predictedOpponentMove) predictionVotes[suggestion.predictedOpponentMove] += strength;
      results.push({
        componentId: component.id,
        type: component.type,
        move: suggestion.move,
        predictedOpponentMove: suggestion.predictedOpponentMove ?? null,
        strength,
        explanation: suggestion.explanation ?? null
      });
    }

    const maxVote = Math.max(...Object.values(votes));
    let move;
    if (maxVote === 0) {
      move = MOVES[Math.floor(context.random() * MOVES.length)];
    } else {
      const tiedMoves = MOVES.filter((candidate) => votes[candidate] === maxVote);
      move = tiedMoves[Math.floor(context.random() * tiedMoves.length)];
    }

    const maxPrediction = Math.max(...Object.values(predictionVotes));
    const predictedOpponentMove = maxPrediction > 0
      ? MOVES.filter((candidate) => predictionVotes[candidate] === maxPrediction)[0]
      : null;

    return {
      move,
      predictedOpponentMove,
      explanation: results.length
        ? `Selected ${move} from ${results.length} active component recommendation(s).`
        : 'No active component made a recommendation; used a random fallback.',
      componentResults: results,
      voteTotals: { ...votes }
    };
  }
}
