/** Metadata catalog. Strategy execution lives in strategy.js. */
export const CONDITION_COMPONENTS = Object.freeze([
  { type: 'always', label: 'Always', group: 'flow', description: 'Match this rule whenever it is reached.' },
  { type: 'has-winning-move', label: 'I can win now', group: 'tactics', description: 'True when one legal square wins the game immediately.' },
  { type: 'opponent-has-winning-move', label: 'Opponent can win next', group: 'tactics', description: 'True when the opponent has an immediate winning square to block.' },
  { type: 'center-available', label: 'Centre is free', group: 'board', description: 'True while the centre square is empty.' },
  { type: 'corner-available', label: 'A corner is free', group: 'board', description: 'True while at least one corner is empty.' },
  { type: 'side-available', label: 'A side is free', group: 'board', description: 'True while at least one edge square is empty.' },
  { type: 'move-number', label: 'Move number', group: 'timing', description: 'Compare the current turn with a number.' },
  { type: 'own-move-count', label: 'My move count', group: 'timing', description: 'Compare how many moves this bot has made.' },
  { type: 'opponent-move-count', label: 'Opponent move count', group: 'timing', description: 'Compare how many moves the opponent has made.' },
  { type: 'has-fork-move', label: 'I can create a fork', group: 'tactics', description: 'True when one of your legal moves creates two immediate winning threats.' },
  { type: 'opponent-has-fork', label: 'Opponent has a fork threat', group: 'tactics', description: 'True when the opponent has at least two immediate winning continuations after a move.' },
  { type: 'variable', label: 'Variable check', group: 'programmer', description: 'Compare a named bot variable with a value.' },
  { type: 'all', label: 'All conditions', group: 'logic', description: 'True only when every nested condition is true.' },
  { type: 'any', label: 'Any condition', group: 'logic', description: 'True when at least one nested condition is true.' },
  { type: 'not', label: 'Not', group: 'logic', description: 'Invert one nested condition.' },
]);

export const ACTION_COMPONENTS = Object.freeze([
  { type: 'select-winning-move', label: 'Take the winning square', description: 'Choose a square that wins immediately.' },
  { type: 'select-blocking-move', label: 'Block the opponent', description: 'Choose a square that stops an immediate opponent win.' },
  { type: 'select-fork-move', label: 'Create a fork', description: 'Choose a square that creates two immediate winning threats.' },
  { type: 'select-center', label: 'Take the centre', description: 'Choose the centre square when it is free.' },
  { type: 'select-corner', label: 'Take a corner', description: 'Choose an available corner.' },
  { type: 'select-opposite-corner', label: 'Take the opposite corner', description: 'Mirror an opponent corner move when possible.' },
  { type: 'select-side', label: 'Take a side', description: 'Choose an available edge square.' },
  { type: 'select-safest-move', label: 'Choose the safest move', description: 'Prefer moves that leave the opponent with fewer immediate wins.' },
  { type: 'select-random-move', label: 'Choose a random square', description: 'Choose any legal square using the match random seed.' },
  { type: 'select-move', label: 'Choose a specific square', description: 'Choose a configured board index if it is legal.' },
  { type: 'set-variable', label: 'Set a variable', description: 'Set a bot variable before the next action in a sequence.' },
  { type: 'sequence', label: 'Run actions in order', description: 'Run nested actions until one selects a move.' },
]);

export const COMPONENT_REFERENCE = Object.freeze({
  conditions: CONDITION_COMPONENTS,
  actions: ACTION_COMPONENTS,
  conditionOperators: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte'],
  ruleFields: ['id', 'name', 'priority', 'when', 'action'],
});

export function getComponentCatalog() {
  return {
    conditions: CONDITION_COMPONENTS.map((item) => ({ ...item })),
    actions: ACTION_COMPONENTS.map((item) => ({ ...item })),
    conditionOperators: [...COMPONENT_REFERENCE.conditionOperators],
    ruleFields: [...COMPONENT_REFERENCE.ruleFields],
  };
}
