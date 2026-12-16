import { getWinningMoves } from '../core/game.js';
import { pickRandom } from '../core/random.js';
import { GameError, invariant } from '../core/errors.js';
import { cloneSerializable } from '../core/game.js';

const CORNERS = [0, 2, 6, 8];
const SIDES = [1, 3, 5, 7];
const CENTER = 4;
const OPERATORS = {
  eq: (a, b) => a === b,
  neq: (a, b) => a !== b,
  gt: (a, b) => a > b,
  gte: (a, b) => a >= b,
  lt: (a, b) => a < b,
  lte: (a, b) => a <= b,
};

function moveCandidates(board, mark) {
  const result = [];
  for (let index = 0; index < 9; index += 1) {
    if (board[index] === null) {
      const next = board.slice();
      next[index] = mark;
      result.push({ index, next });
    }
  }
  return result;
}

function analyze(observation) {
  const { board, ownMark, opponentMark, settings } = observation;
  const winMoves = getWinningMoves(board, ownMark, settings);
  const blockMoves = getWinningMoves(board, opponentMark, settings);
  const opponentForks = [];
  for (const candidate of moveCandidates(board, opponentMark)) {
    if (getWinningMoves(candidate.next, opponentMark, settings).length >= 2) opponentForks.push(candidate.index);
  }
  const ownForks = [];
  for (const candidate of moveCandidates(board, ownMark)) {
    if (getWinningMoves(candidate.next, ownMark, settings).length >= 2) ownForks.push(candidate.index);
  }
  const opponentMoveCount = observation.opponentMoves.length;
  const ownMoveCount = observation.ownMoves.length;
  const availableCorners = CORNERS.filter((index) => board[index] === null);
  const availableSides = SIDES.filter((index) => board[index] === null);
  return {
    winMoves,
    blockMoves,
    opponentForks,
    ownForks,
    availableCorners,
    availableSides,
    centerAvailable: board[CENTER] === null,
    ownMoveCount,
    opponentMoveCount,
  };
}

function compare(value, operator, expected) {
  const fn = OPERATORS[operator ?? 'eq'];
  invariant(fn, 'INVALID_OPERATOR', `Unsupported comparison operator: ${operator}`);
  return fn(value, expected);
}

function evaluateCondition(condition, observation, analysis, variables) {
  if (!condition || typeof condition !== 'object') {
    throw new GameError('INVALID_CONDITION', 'A condition must be an object.');
  }
  const { board, moveNumber } = observation;
  switch (condition.type) {
    case 'always': return { matched: true, reason: 'This rule is always active.' };
    case 'has-winning-move': return {
      matched: analysis.winMoves.length > 0,
      reason: analysis.winMoves.length ? `A winning square is available at ${analysis.winMoves.join(', ')}.` : 'No immediate winning square is available.',
    };
    case 'opponent-has-winning-move': return {
      matched: analysis.blockMoves.length > 0,
      reason: analysis.blockMoves.length ? `The opponent threatens square ${analysis.blockMoves.join(', ')}.` : 'The opponent has no immediate winning square.',
    };
    case 'center-available': return { matched: analysis.centerAvailable, reason: analysis.centerAvailable ? 'The centre is empty.' : 'The centre is occupied.' };
    case 'corner-available': return { matched: analysis.availableCorners.length > 0, reason: `${analysis.availableCorners.length} corner(s) are available.` };
    case 'side-available': return { matched: analysis.availableSides.length > 0, reason: `${analysis.availableSides.length} side(s) are available.` };
    case 'move-number': return {
      matched: compare(moveNumber, condition.operator, condition.value),
      reason: `Move number ${moveNumber} ${condition.operator ?? 'eq'} ${condition.value}.`,
    };
    case 'own-move-count': return {
      matched: compare(analysis.ownMoveCount, condition.operator, condition.value),
      reason: `Your move count is ${analysis.ownMoveCount}.`,
    };
    case 'opponent-move-count': return {
      matched: compare(analysis.opponentMoveCount, condition.operator, condition.value),
      reason: `Opponent move count is ${analysis.opponentMoveCount}.`,
    };
    case 'has-fork-move': return {
      matched: analysis.ownForks.length > 0,
      reason: analysis.ownForks.length ? `You can create a fork from ${analysis.ownForks.join(', ')}.` : 'No immediate fork-building move is available.',
    };
    case 'opponent-has-fork': return {
      matched: analysis.opponentForks.length > 0,
      reason: analysis.opponentForks.length ? `The opponent can create a fork from ${analysis.opponentForks.join(', ')}.` : 'No opponent fork is detected.',
    };
    case 'variable': {
      const value = variables[condition.name];
      return {
        matched: Object.prototype.hasOwnProperty.call(variables, condition.name) && compare(value, condition.operator, condition.value),
        reason: `Variable ${condition.name} is ${String(value)}.`,
      };
    }
    case 'all': {
      const children = (condition.conditions ?? []).map((child) => evaluateCondition(child, observation, analysis, variables));
      return { matched: children.length > 0 && children.every((item) => item.matched), reason: `All conditions: ${children.map((item) => item.reason).join(' ' )}` };
    }
    case 'any': {
      const children = (condition.conditions ?? []).map((child) => evaluateCondition(child, observation, analysis, variables));
      return { matched: children.some((item) => item.matched), reason: `Any condition: ${children.map((item) => item.reason).join(' ' )}` };
    }
    case 'not': {
      const child = evaluateCondition(condition.condition, observation, analysis, variables);
      return { matched: !child.matched, reason: `Not: ${child.reason}` };
    }
    default:
      throw new GameError('UNKNOWN_CONDITION', `Unknown condition component: ${condition.type}`, { condition });
  }
}

function chooseSafestMove(observation, analysis, rng) {
  const legal = observation.legalMoves;
  if (!legal.length) return null;
  let bestScore = Infinity;
  let best = [];
  for (const index of legal) {
    const next = observation.board.slice();
    next[index] = observation.ownMark;
    const opponentWins = getWinningMoves(next, observation.opponentMark, observation.settings).length;
    const opponentForks = moveCandidates(next, observation.opponentMark)
      .filter((candidate) => getWinningMoves(candidate.next, observation.opponentMark, observation.settings).length >= 2).length;
    const score = opponentWins * 10 + opponentForks * 4;
    if (score < bestScore) { bestScore = score; best = [index]; }
    else if (score === bestScore) best.push(index);
  }
  return pickRandom(best, rng);
}

function executeAction(action, observation, analysis, variables, context) {
  if (!action || typeof action !== 'object') throw new GameError('INVALID_ACTION', 'An action must be an object.');
  const legal = observation.legalMoves;
  const rng = context.rng ?? Math.random;
  switch (action.type) {
    case 'select-winning-move': return pickRandom(analysis.winMoves, rng);
    case 'select-blocking-move': return pickRandom(analysis.blockMoves, rng);
    case 'select-fork-move': return pickRandom(analysis.ownForks, rng);
    case 'select-center': return legal.includes(CENTER) ? CENTER : null;
    case 'select-corner': return pickRandom(analysis.availableCorners, rng);
    case 'select-opposite-corner': {
      const lastOpponentCorner = [...observation.opponentMoves].reverse().find((move) => CORNERS.includes(move.index));
      if (lastOpponentCorner) {
        const opposite = 8 - lastOpponentCorner.index;
        if (legal.includes(opposite)) return opposite;
      }
      return pickRandom(analysis.availableCorners, rng);
    }
    case 'select-side': return pickRandom(analysis.availableSides, rng);
    case 'select-safest-move': return chooseSafestMove(observation, analysis, rng);
    case 'select-random-move': return pickRandom(legal, rng);
    case 'select-move': return legal.includes(action.index) ? action.index : null;
    case 'set-variable':
      invariant(typeof action.name === 'string' && action.name.length > 0, 'INVALID_VARIABLE', 'set-variable requires a name.');
      variables[action.name] = action.value;
      return null;
    case 'sequence': {
      for (const child of action.actions ?? []) {
        const move = executeAction(child, observation, analysis, variables, context);
        if (move !== null && move !== undefined) return move;
      }
      return null;
    }
    default:
      throw new GameError('UNKNOWN_ACTION', `Unknown action component: ${action.type}`, { action });
  }
}

function normalizeRules(rules) {
  invariant(Array.isArray(rules), 'INVALID_RULES', 'rules must be an array.');
  return rules.map((rule, index) => {
    invariant(rule && typeof rule === 'object', 'INVALID_RULE', `Rule ${index + 1} must be an object.`);
    invariant(rule.when && typeof rule.when === 'object', 'INVALID_RULE', `Rule ${index + 1} needs a when condition.`);
    invariant(rule.action && typeof rule.action === 'object', 'INVALID_RULE', `Rule ${index + 1} needs an action.`);
    return {
      id: rule.id ?? `rule-${index + 1}`,
      name: rule.name ?? `Rule ${index + 1}`,
      priority: Number.isFinite(rule.priority) ? rule.priority : 0,
      when: rule.when,
      action: rule.action,
      order: index,
    };
  }).sort((a, b) => b.priority - a.priority || a.order - b.order);
}

export function createRuleBot({
  id,
  name = 'My Bot',
  version = 1,
  mode = 'bare-bones',
  rules = [],
  fallback = { type: 'select-random-move' },
  variables = {},
  metadata = {},
} = {}) {
  const initialRules = normalizeRules(cloneSerializable(rules));
  invariant(fallback && typeof fallback === 'object', 'INVALID_FALLBACK', 'A fallback action is required.');
  const safeFallback = cloneSerializable(fallback);
  const bot = {
    id: id ?? `bot-${Math.random().toString(36).slice(2, 10)}`,
    name,
    version,
    mode,
    type: 'rule-bot',
    rules: initialRules.map(({ order, ...rule }) => rule),
    fallback: safeFallback,
    variables: cloneSerializable(variables),
    metadata: cloneSerializable(metadata),
    chooseMove(observation, context = {}) {
      const analysis = analyze(observation);
      const localVariables = { ...bot.variables };
      const trace = [];
      const activeRules = normalizeRules(bot.rules);
      for (const rule of activeRules) {
        const result = evaluateCondition(rule.when, observation, analysis, localVariables);
        trace.push({ ruleId: rule.id, ruleName: rule.name, matched: result.matched, reason: result.reason });
        if (!result.matched) continue;
        const move = executeAction(rule.action, observation, analysis, localVariables, context);
        if (move !== null && move !== undefined && observation.legalMoves.includes(move)) {
          return {
            move,
            ruleId: rule.id,
            explanation: `${rule.name}: ${result.reason}`,
            trace,
            variables: localVariables,
          };
        }
        trace[trace.length - 1].actionResult = 'No legal move was selected; checking the next rule.';
      }
      const fallbackMove = executeAction(bot.fallback, observation, analysis, localVariables, context);
      if (fallbackMove === null || fallbackMove === undefined || !observation.legalMoves.includes(fallbackMove)) {
        throw new GameError('BOT_NO_LEGAL_MOVE', `${bot.name} could not select a legal move.`, { legalMoves: observation.legalMoves, trace });
      }
      return {
        move: fallbackMove,
        ruleId: null,
        explanation: `Fallback: ${bot.fallback.type} selected square ${fallbackMove}.`,
        trace,
        variables: localVariables,
      };
    },
  };
  return bot;
}


export function createBareBonesBot({ id, name = 'Blank Bot', version = 1, rules = [], fallback = { type: 'select-random-move' }, variables = {} } = {}) {
  return createRuleBot({ id, name, version, mode: 'bare-bones', rules, fallback, variables, metadata: { guided: false } });
}

export function validateStrategy(strategy) {
  const errors = [];
  try {
    normalizeRules(strategy?.rules ?? []);
    if (!strategy?.fallback) errors.push({ code: 'MISSING_FALLBACK', message: 'Add a fallback move for situations where no rule matches.' });
    else executeActionShape(strategy.fallback, 'fallback', errors);
    for (const [index, rule] of (strategy?.rules ?? []).entries()) {
      validateConditionShape(rule.when, `rules[${index}].when`, errors);
      executeActionShape(rule.action, `rules[${index}].action`, errors);
    }
  } catch (error) {
    errors.push({ code: error.code ?? 'INVALID_STRATEGY', message: error.message });
  }
  return { valid: errors.length === 0, errors };
}

function validateConditionShape(condition, path, errors) {
  if (!condition || typeof condition !== 'object') { errors.push({ code: 'INVALID_CONDITION', path, message: 'Condition must be an object.' }); return; }
  const known = ['always', 'has-winning-move', 'opponent-has-winning-move', 'has-fork-move', 'center-available', 'corner-available', 'side-available', 'move-number', 'own-move-count', 'opponent-move-count', 'opponent-has-fork', 'variable', 'all', 'any', 'not'];
  if (!known.includes(condition.type)) errors.push({ code: 'UNKNOWN_CONDITION', path, message: `Unknown condition: ${condition.type}` });
  if (['all', 'any'].includes(condition.type)) {
    if (!Array.isArray(condition.conditions)) errors.push({ code: 'INVALID_CONDITION_CHILDREN', path, message: `${condition.type} requires a conditions array.` });
    else condition.conditions.forEach((child, index) => validateConditionShape(child, `${path}.conditions[${index}]`, errors));
  }
  if (condition.type === 'not') validateConditionShape(condition.condition, `${path}.condition`, errors);
  if (['move-number', 'own-move-count', 'opponent-move-count', 'variable'].includes(condition.type)) {
    if (!OPERATORS[condition.operator ?? 'eq']) errors.push({ code: 'INVALID_OPERATOR', path, message: 'Use eq, neq, gt, gte, lt or lte.' });
    if (condition.value === undefined) errors.push({ code: 'MISSING_VALUE', path, message: 'This condition needs a comparison value.' });
    if (condition.type === 'variable' && (typeof condition.name !== 'string' || !condition.name.trim())) errors.push({ code: 'MISSING_VARIABLE_NAME', path, message: 'Variable conditions need a variable name.' });
  }
}

function executeActionShape(action, path, errors) {
  if (!action || typeof action !== 'object') { errors.push({ code: 'INVALID_ACTION', path, message: 'Action must be an object.' }); return; }
  const known = ['select-winning-move', 'select-blocking-move', 'select-fork-move', 'select-center', 'select-corner', 'select-opposite-corner', 'select-side', 'select-safest-move', 'select-random-move', 'select-move', 'set-variable', 'sequence'];
  if (!known.includes(action.type)) errors.push({ code: 'UNKNOWN_ACTION', path, message: `Unknown action: ${action.type}` });
  if (action.type === 'select-move' && (!Number.isInteger(action.index) || action.index < 0 || action.index > 8)) errors.push({ code: 'INVALID_MOVE_INDEX', path, message: 'select-move needs an integer board index from 0 to 8.' });
  if (action.type === 'set-variable' && (typeof action.name !== 'string' || !action.name.trim())) errors.push({ code: 'MISSING_VARIABLE_NAME', path, message: 'set-variable needs a variable name.' });
  if (action.type === 'sequence') {
    if (!Array.isArray(action.actions)) errors.push({ code: 'INVALID_ACTION_CHILDREN', path, message: 'sequence requires an actions array.' });
    else action.actions.forEach((child, index) => executeActionShape(child, `${path}.actions[${index}]`, errors));
  }
}
