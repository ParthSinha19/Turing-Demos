import { StrategyBot } from './Bot.js';

export class BotRegistry {
  constructor() {
    this.factories = new Map();
  }

  register(key, factory) {
    if (!key || typeof key !== 'string' || typeof factory !== 'function') {
      throw new TypeError('register requires a string key and a bot factory function.');
    }
    this.factories.set(key, factory);
    return this;
  }

  create(key, options = {}) {
    const factory = this.factories.get(key);
    if (!factory) throw new Error(`No bot registered with key "${key}".`);
    return factory(options);
  }

  list() {
    return [...this.factories.keys()];
  }
}

export class BotVersionStore {
  constructor() {
    this.versions = new Map();
  }

  save(bot, label = '') {
    if (!bot?.id || !bot?.version) throw new TypeError('A versioned bot needs id and version fields.');
    const key = `${bot.id}@${bot.version}`;
    if (this.versions.has(key)) throw new Error(`Version ${key} already exists.`);
    const components = bot.strategy?.components?.map((component) => structuredClone(component));
    if (!components) {
      throw new TypeError('Only component-based bots can be saved as portable versions.');
    }

    const snapshot = {
      id: bot.id,
      name: bot.name ?? bot.id,
      version: bot.version,
      label,
      savedAt: new Date().toISOString(),
      components
    };
    this.versions.set(key, snapshot);
    return structuredClone(snapshot);
  }

  get(id, version) {
    const snapshot = this.versions.get(`${id}@${version}`);
    return snapshot ? structuredClone(snapshot) : null;
  }

  list(id) {
    return [...this.versions.values()]
      .filter((item) => item.id === id)
      .map((item) => structuredClone(item));
  }

  restore(id, version, { componentRegistry } = {}) {
    const snapshot = this.get(id, version);
    if (!snapshot) return null;
    return new StrategyBot({
      id: snapshot.id,
      name: snapshot.name,
      version: snapshot.version,
      components: snapshot.components,
      componentRegistry
    });
  }

  createFactory(id, version, { componentRegistry } = {}) {
    const snapshot = this.get(id, version);
    if (!snapshot) throw new Error(`No saved version exists for ${id}@${version}.`);
    return () => new StrategyBot({
      id: snapshot.id,
      name: snapshot.name,
      version: snapshot.version,
      components: snapshot.components,
      componentRegistry
    });
  }
}
