import { deserializeBot, serializeBot } from '../bots/serialization.js';
import { invariant } from '../core/errors.js';

/**
 * Storage adapter contract: async get(key), set(key, value), remove(key),
 * keys(prefix). Browser localStorage can be wrapped by the host without making
 * the game package depend on browser globals.
 */
export function createBotStore(adapter, options = {}) {
  invariant(adapter && ['get', 'set', 'remove', 'keys'].every((method) => typeof adapter[method] === 'function'),
    'INVALID_STORAGE_ADAPTER', 'Storage adapter must implement get, set, remove and keys.');
  const prefix = options.prefix ?? 'game-bot-creator:bot:';

  return {
    async save(bot) {
      const config = JSON.parse(serializeBot(bot));
      invariant(config.id, 'BOT_ID_REQUIRED', 'A bot must have an id before it can be saved.');
      await adapter.set(`${prefix}${config.id}`, JSON.stringify(config));
      return { id: config.id, name: config.name, version: config.version, mode: config.mode };
    },
    async load(id, { sandbox } = {}) {
      const raw = await adapter.get(`${prefix}${id}`);
      if (raw == null) return null;
      return deserializeBot(raw, { sandbox });
    },
    async list() {
      const keys = await adapter.keys(prefix);
      const items = [];
      for (const key of keys) {
        const raw = await adapter.get(key);
        if (raw == null) continue;
        try {
          const config = JSON.parse(raw);
          items.push({ id: config.id, name: config.name, version: config.version, mode: config.mode, updatedAt: config.updatedAt ?? null });
        } catch { /* Ignore corrupted entries so one bad save does not hide all bots. */ }
      }
      return items.sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
    },
    async remove(id) { return adapter.remove(`${prefix}${id}`); },
    async export(id) {
      const raw = await adapter.get(`${prefix}${id}`);
      return raw == null ? null : raw;
    },
  };
}

export function createMemoryStorageAdapter() {
  const items = new Map();
  return {
    async get(key) { return items.get(key) ?? null; },
    async set(key, value) { items.set(key, value); },
    async remove(key) { return items.delete(key); },
    async keys(prefix = '') { return [...items.keys()].filter((key) => key.startsWith(prefix)); },
  };
}

export function createLocalStorageAdapter(storage) {
  invariant(storage && typeof storage.getItem === 'function' && typeof storage.setItem === 'function',
    'INVALID_LOCAL_STORAGE', 'A localStorage-compatible object is required.');
  return {
    async get(key) { return storage.getItem(key); },
    async set(key, value) { storage.setItem(key, value); },
    async remove(key) { storage.removeItem(key); },
    async keys(prefix = '') {
      const keys = [];
      for (let index = 0; index < storage.length; index += 1) {
        const key = storage.key(index);
        if (key?.startsWith(prefix)) keys.push(key);
      }
      return keys;
    },
  };
}
