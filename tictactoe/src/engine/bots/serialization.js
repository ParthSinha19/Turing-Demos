import { createRuleBot } from './strategy.js';
import { createProgrammerBot } from './programmer.js';
import { invariant } from '../core/errors.js';

export const BOT_CONFIG_VERSION = 1;

export function botToConfig(bot) {
  invariant(bot && typeof bot.chooseMove === 'function', 'INVALID_BOT', 'A bot with chooseMove() is required.');
  if (typeof bot.toConfig === 'function') return { schemaVersion: BOT_CONFIG_VERSION, ...bot.toConfig() };
  invariant(Array.isArray(bot.rules), 'UNSERIALIZABLE_BOT', 'This bot does not expose a serializable strategy configuration.');
  return {
    schemaVersion: BOT_CONFIG_VERSION,
    id: bot.id,
    name: bot.name,
    version: bot.version ?? 1,
    mode: bot.mode ?? 'bare-bones',
    rules: bot.rules,
    fallback: bot.fallback,
    variables: bot.variables ?? {},
    metadata: bot.metadata ?? {},
  };
}

export function serializeBot(bot, { pretty = false } = {}) {
  return JSON.stringify(botToConfig(bot), null, pretty ? 2 : 0);
}

export function deserializeBot(input, { sandbox } = {}) {
  const config = typeof input === 'string' ? JSON.parse(input) : input;
  invariant(config && typeof config === 'object', 'INVALID_BOT_CONFIG', 'Bot config must be an object.');
  invariant((config.schemaVersion ?? BOT_CONFIG_VERSION) === BOT_CONFIG_VERSION,
    'UNSUPPORTED_BOT_CONFIG_VERSION', 'This bot config version is not supported.', { schemaVersion: config.schemaVersion });
  const common = { id: config.id, name: config.name, version: config.version ?? 1 };
  if (config.mode === 'programmer') {
    return createProgrammerBot({
      ...common,
      rules: config.rules ?? [],
      fallback: config.fallback ?? { type: 'select-random-move' },
      variables: config.variables ?? {},
      parameters: config.parameters ?? {},
      source: config.source,
      sandbox,
    });
  }
  return createRuleBot({
    ...common,
    mode: config.mode ?? 'bare-bones',
    rules: config.rules ?? [],
    fallback: config.fallback ?? { type: 'select-random-move' },
    variables: config.variables ?? {},
    metadata: config.metadata ?? {},
  });
}
