import { COMPONENTS } from './components/index.js';

export class ComponentRegistry {
  constructor(entries = Object.entries(COMPONENTS)) {
    this.components = new Map(entries);
  }

  register(type, implementation) {
    if (typeof type !== 'string' || !type.trim()) {
      throw new TypeError('A component type must be a non-empty string.');
    }
    if (!implementation || typeof implementation.recommend !== 'function') {
      throw new TypeError('A component implementation must provide recommend(context, config).');
    }
    this.components.set(type, implementation);
    return this;
  }

  get(type) {
    return this.components.get(type);
  }

  has(type) {
    return this.components.has(type);
  }

  list() {
    return [...this.components.entries()].map(([type, component]) => ({
      type,
      label: component.label ?? type,
      description: component.description ?? ''
    }));
  }
}

export const defaultComponentRegistry = new ComponentRegistry();
