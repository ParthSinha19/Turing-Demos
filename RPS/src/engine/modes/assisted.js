import { StrategyBot } from '../bots/Bot.js';

export const ASSISTED_TEMPLATES = Object.freeze({
  randomExplorer: {
    name: 'Random Explorer',
    description: 'A first bot that tries all three moves.',
    components: [{ type: 'random', priority: 1, weight: 1 }]
  },
  lastMoveCounter: {
    name: 'Quick Counter',
    description: 'Looks at the opponent’s last move and chooses a move that beats it.',
    components: [{ type: 'history-counter', priority: 2, weight: 1 }]
  },
  frequencyScout: {
    name: 'Frequency Scout',
    description: 'Counts the opponent’s recent moves and counters the most common one.',
    components: [{ type: 'frequency', config: { windowSize: 10 }, priority: 2, weight: 1 }]
  },
  patternSpotter: {
    name: 'Pattern Spotter',
    description: 'Searches for a repeated two-move sequence.',
    components: [{ type: 'pattern', config: { patternLength: 2 }, priority: 2, weight: 1 }]
  }
});

export function createAssistedBot({ template = 'randomExplorer', id, name, version = '1.0.0' } = {}) {
  const selected = ASSISTED_TEMPLATES[template];
  if (!selected) throw new Error(`Unknown assisted template: ${template}`);
  return new StrategyBot({
    id,
    name: name ?? selected.name,
    version,
    components: selected.components
  });
}
