import { createRuleBot } from './strategy.js';
import { getWinningMoves } from '../core/game.js';

export const ASSISTED_CHALLENGES = Object.freeze([
  {
    id: 'finish-a-win',
    title: 'Finish a win',
    goal: 'Create a rule that takes a winning square whenever one is available.',
    condition: { type: 'has-winning-move' },
    action: { type: 'select-winning-move' },
    success: 'The bot takes an immediate winning move.',
  },
  {
    id: 'stop-the-opponent',
    title: 'Stop the opponent',
    goal: 'Add a rule that blocks the opponent when they can win next turn.',
    condition: { type: 'opponent-has-winning-move' },
    action: { type: 'select-blocking-move' },
    success: 'The bot blocks an immediate opponent win.',
  },
  {
    id: 'claim-the-centre',
    title: 'Claim the centre',
    goal: 'Use the centre when it is still empty.',
    condition: { type: 'center-available' },
    action: { type: 'select-center' },
    success: 'The bot chooses the centre square.',
  },
]);

const TEMPLATES = {
  starter: [
    { id: 'win-now', name: 'Win when possible', priority: 100, when: { type: 'has-winning-move' }, action: { type: 'select-winning-move' } },
    { id: 'block-now', name: 'Block a winning threat', priority: 90, when: { type: 'opponent-has-winning-move' }, action: { type: 'select-blocking-move' } },
    { id: 'take-centre', name: 'Take the centre', priority: 50, when: { type: 'center-available' }, action: { type: 'select-center' } },
    { id: 'take-corner', name: 'Take a corner', priority: 20, when: { type: 'corner-available' }, action: { type: 'select-corner' } },
  ],
  defender: [
    { id: 'win-now', name: 'Win when possible', priority: 100, when: { type: 'has-winning-move' }, action: { type: 'select-winning-move' } },
    { id: 'block-now', name: 'Block a winning threat', priority: 95, when: { type: 'opponent-has-winning-move' }, action: { type: 'select-blocking-move' } },
    { id: 'avoid-fork', name: 'Reduce fork threats', priority: 70, when: { type: 'opponent-has-fork' }, action: { type: 'select-safest-move' } },
    { id: 'safe', name: 'Choose a safer square', priority: 30, when: { type: 'always' }, action: { type: 'select-safest-move' } },
  ],
  attacker: [
    { id: 'win-now', name: 'Win when possible', priority: 100, when: { type: 'has-winning-move' }, action: { type: 'select-winning-move' } },
    { id: 'block-now', name: 'Do not allow an immediate loss', priority: 90, when: { type: 'opponent-has-winning-move' }, action: { type: 'select-blocking-move' } },
    { id: 'fork', name: 'Create a fork', priority: 70, when: { type: 'has-fork-move' }, action: { type: 'select-fork-move' } },
    { id: 'take-centre', name: 'Claim the centre', priority: 50, when: { type: 'center-available' }, action: { type: 'select-center' } },
    { id: 'take-opposite', name: 'Use the opposite corner', priority: 30, when: { type: 'corner-available' }, action: { type: 'select-opposite-corner' } },
    { id: 'take-corner', name: 'Take an open corner', priority: 20, when: { type: 'corner-available' }, action: { type: 'select-corner' } },
  ],
};

export function createAssistedBot({ name = 'Starter Bot', id, version = 1, template = 'starter' } = {}) {
  const rules = TEMPLATES[template];
  if (!rules) throw new TypeError(`Unknown assisted template: ${template}`);
  return createRuleBot({
    id,
    name,
    version,
    mode: 'assisted',
    rules,
    fallback: { type: 'select-random-move' },
    metadata: { template, guided: true },
  });
}

export function getAssistedSuggestions(observation) {
  const suggestions = [];
  if (observation.legalMoves.length === 0) return suggestions;
  if (getWinningMoves(observation.board, observation.ownMark, observation.settings).length > 0) {
    suggestions.push({ priority: 'urgent', title: 'You can win now', message: 'Add “I can win now” → “Take the winning square” as your first rule.', condition: { type: 'has-winning-move' }, action: { type: 'select-winning-move' } });
  }
  const opponentLine = getWinningMoves(observation.board, observation.opponentMark, observation.settings).length > 0;
  if (opponentLine) suggestions.push({ priority: 'high', title: 'The opponent is threatening a win', message: 'Add “Opponent can win next” → “Block the opponent”.', condition: { type: 'opponent-has-winning-move' }, action: { type: 'select-blocking-move' } });
  if (observation.board[4] === null) suggestions.push({ priority: 'normal', title: 'The centre is open', message: 'A centre rule can help you claim a strong early square.', condition: { type: 'center-available' }, action: { type: 'select-center' } });
  return suggestions;
}

export function getAssistedChallenge(index = 0) {
  const challenge = ASSISTED_CHALLENGES[index];
  return challenge ? JSON.parse(JSON.stringify(challenge)) : null;
}

export function getAssistedTemplates() {
  return Object.keys(TEMPLATES).map((key) => ({ id: key, name: key[0].toUpperCase() + key.slice(1), rules: JSON.parse(JSON.stringify(TEMPLATES[key])) }));
}


function stableValue(value) {
  if (Array.isArray(value)) return value.map(stableValue);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map((key) => [key, stableValue(value[key])]));
  return value;
}

function containsComponent(value, expected) {
  if (!value || typeof value !== 'object') return false;
  if (JSON.stringify(stableValue(value)) === JSON.stringify(stableValue(expected))) return true;
  return Object.values(value).some((child) => Array.isArray(child)
    ? child.some((item) => containsComponent(item, expected))
    : child && typeof child === 'object' && containsComponent(child, expected));
}

export function checkAssistedChallenge(bot, challengeId) {
  const challenge = ASSISTED_CHALLENGES.find((item) => item.id === challengeId);
  if (!challenge) return { known: false, complete: false, message: 'Challenge not found.' };
  const completed = (bot?.rules ?? []).some((rule) => containsComponent(rule.when, challenge.condition)
    && containsComponent(rule.action, challenge.action));
  return {
    known: true,
    complete: completed,
    challengeId,
    message: completed ? challenge.success : 'Add the suggested condition and action to one of your rules.',
  };
}
