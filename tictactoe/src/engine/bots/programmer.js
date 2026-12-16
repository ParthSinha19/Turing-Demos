import { createRuleBot, validateStrategy } from './strategy.js';
import { GameError, invariant } from '../core/errors.js';

export const PROGRAMMER_LIMITS = Object.freeze({ maxSourceLength: 20_000, maxRules: 100, maxNestingDepth: 8, maxRuntimeMs: 150 });

/**
 * Programmer Mode accepts either advanced structured rules or source code plus
 * a host-provided sandbox adapter. The module deliberately never evals user code.
 * A sandbox must expose run(source, observation, context) and may expose validate(source).
 */
export function createProgrammerBot({
  id,
  name = 'Programmer Bot',
  version = 1,
  rules = [],
  fallback = { type: 'select-random-move' },
  variables = {},
  parameters = {},
  source,
  sandbox,
} = {}) {
  if (source !== undefined) {
    invariant(typeof source === 'string' && source.trim().length > 0, 'EMPTY_PROGRAM', 'Program source cannot be empty.');
    invariant(source.length <= PROGRAMMER_LIMITS.maxSourceLength, 'PROGRAM_TOO_LARGE', `Program source exceeds ${PROGRAMMER_LIMITS.maxSourceLength} characters.`);
    invariant(sandbox && typeof sandbox.run === 'function' && typeof sandbox.validate === 'function', 'SANDBOX_REQUIRED', 'Raw JavaScript requires a sandbox adapter with validate(source) and run(source, observation, context).');
    return {
      id: id ?? `programmer-${Math.random().toString(36).slice(2, 10)}`,
      name,
      version,
      mode: 'programmer',
      type: 'programmer-bot',
      source,
      variables: { ...variables },
      parameters: { ...parameters },
      async validate() {
        return sandbox.validate(source);
      },
      async chooseMove(observation, context = {}) {
        const result = await sandbox.run(source, observation, {
          legalMoves: [...observation.legalMoves],
          ownMark: observation.ownMark,
          opponentMark: observation.opponentMark,
          moveNumber: observation.moveNumber,
          settings: observation.settings,
          parameters: { ...parameters },
          variables: { ...variables },
          seed: context.seed,
          turn: context.turn,
          limits: { maxRuntimeMs: PROGRAMMER_LIMITS.maxRuntimeMs },
        });
        const decision = typeof result === 'number' ? { move: result } : result;
        const move = decision?.move ?? decision?.index;
        if (!Number.isInteger(move) || !observation.legalMoves.includes(move)) {
          throw new GameError('PROGRAM_ILLEGAL_MOVE', `${name} returned an illegal move.`, { move, legalMoves: observation.legalMoves });
        }
        return {
          move,
          ruleId: decision.ruleId ?? 'javascript-program',
          explanation: decision.explanation ?? 'Move selected by the JavaScript bot program.',
          trace: decision.trace ?? [],
        };
      },
      toConfig() { return { id: this.id, name, version, mode: 'programmer', source, variables: { ...variables }, parameters: { ...parameters } }; },
    };
  }

  const strategy = { rules, fallback };
  const validation = validateStrategy(strategy);
  invariant(validation.valid, 'INVALID_PROGRAMMER_STRATEGY', 'Programmer Mode rules are invalid.', { errors: validation.errors });
  invariant(rules.length <= PROGRAMMER_LIMITS.maxRules, 'TOO_MANY_RULES', `Programmer Mode supports up to ${PROGRAMMER_LIMITS.maxRules} rules.`);
  assertNestingDepth(rules, PROGRAMMER_LIMITS.maxNestingDepth);
  const bot = createRuleBot({ id, name, version, mode: 'programmer', rules, fallback, variables: { ...variables, ...parameters }, metadata: { programmer: true, parameters: { ...parameters } } });
  bot.type = 'programmer-bot';
  bot.parameters = { ...parameters };
  bot.toConfig = () => ({ id: bot.id, name: bot.name, version: bot.version, mode: 'programmer', rules: bot.rules, fallback: bot.fallback, variables: bot.variables, parameters: bot.parameters });
  return bot;
}

export function validateProgrammerSource(source, sandbox) {
  if (typeof source !== 'string' || source.trim().length === 0) return { valid: false, errors: [{ code: 'EMPTY_PROGRAM', message: 'Program source cannot be empty.' }] };
  if (source.length > PROGRAMMER_LIMITS.maxSourceLength) return { valid: false, errors: [{ code: 'PROGRAM_TOO_LARGE', message: `Program source exceeds ${PROGRAMMER_LIMITS.maxSourceLength} characters.` }] };
  if (!sandbox || typeof sandbox.validate !== 'function') {
    return { valid: false, errors: [{ code: 'SANDBOX_VALIDATOR_REQUIRED', message: 'Connect a sandbox validator before running or publishing JavaScript.' }] };
  }
  return sandbox.validate(source);
}

function assertNestingDepth(rules, maxDepth) {
  function visit(value, depth, path) {
    if (depth > maxDepth) throw new GameError('NESTING_TOO_DEEP', `Strategy nesting exceeds ${maxDepth} levels.`, { path });
    if (!value || typeof value !== 'object') return;
    for (const [key, child] of Object.entries(value)) {
      if (Array.isArray(child)) child.forEach((item, index) => visit(item, depth + 1, `${path}.${key}[${index}]`));
      else if (child && typeof child === 'object') visit(child, depth + 1, `${path}.${key}`);
    }
  }
  visit(rules, 0, 'rules');
}
