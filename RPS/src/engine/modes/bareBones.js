import { StrategyBot } from '../bots/Bot.js';

export class BareBonesWorkspace {
  constructor({ id = 'student-bot', name = 'My Bot', version = '1.0.0' } = {}) {
    this.id = id;
    this.name = name;
    this.version = version;
    this.components = [];
  }

  add(type, options = {}) {
    const component = {
      id: options.id ?? `component-${this.components.length + 1}`,
      type,
      config: options.config ?? {},
      priority: options.priority ?? 1,
      weight: options.weight ?? 1,
      enabled: options.enabled !== false
    };
    this.components.push(component);
    return component.id;
  }

  update(componentId, changes) {
    const index = this.components.findIndex((component) => component.id === componentId);
    if (index < 0) throw new Error(`Unknown component: ${componentId}`);
    this.components[index] = { ...this.components[index], ...changes };
    return this;
  }

  remove(componentId) {
    this.components = this.components.filter((component) => component.id !== componentId);
    return this;
  }

  clear() {
    this.components = [];
    return this;
  }

  exportConfig() {
    return {
      id: this.id,
      name: this.name,
      version: this.version,
      components: this.components.map((component) => structuredClone(component))
    };
  }

  build() {
    return new StrategyBot(this.exportConfig());
  }
}

export function createBareBonesWorkspace(options) {
  return new BareBonesWorkspace(options);
}
