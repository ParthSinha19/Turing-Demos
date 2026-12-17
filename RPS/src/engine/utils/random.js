export class Random {
  constructor(seed = Date.now()) {
    this.state = Number(seed) >>> 0;
  }

  next() {
    this.state += 0x6D2B79F5;
    let value = this.state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  }

  pick(items) {
    if (!Array.isArray(items) || items.length === 0) {
      throw new Error('Cannot pick from an empty collection.');
    }
    return items[Math.floor(this.next() * items.length)];
  }

  weightedPick(entries) {
    const valid = entries.filter((entry) => Number.isFinite(entry.weight) && entry.weight > 0);
    const total = valid.reduce((sum, entry) => sum + entry.weight, 0);
    if (total <= 0) return this.pick(entries.map((entry) => entry.value));

    let point = this.next() * total;
    for (const entry of valid) {
      point -= entry.weight;
      if (point <= 0) return entry.value;
    }
    return valid.at(-1).value;
  }
}

export function asRandomFunction(random = Math.random) {
  if (typeof random === 'function') return random;
  if (random && typeof random.next === 'function') return random.next.bind(random);
  throw new TypeError('random must be a function or an object with next().');
}
