// Local save system. Pure data, no curriculum knowledge, safe against corrupt storage.
const VERSION = 1;

export function createSave(storage = safeLocalStorage(), key = 'language-factory-save') {
  let state = load();

  function blank() {
    return { version: VERSION, campaigns: {}, settings: { depth: 'discover', sound: true, reducedMotion: false }, player: { name: 'Engineer', stars: 0 } };
  }
  function load() {
    try {
      const raw = storage.getItem(key);
      if (!raw) return blank();
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.version !== VERSION) return blank();
      return { ...blank(), ...parsed, settings: { ...blank().settings, ...(parsed.settings || {}) } };
    } catch { return blank(); }
  }
  function persist() { try { storage.setItem(key, JSON.stringify(state)); } catch { /* quota / private mode: keep playing */ } }
  function campaign(id) {
    if (!state.campaigns[id]) state.campaigns[id] = { completed: {} };
    return state.campaigns[id];
  }

  return {
    get state() { return state; },
    isLevelComplete(c, ch, lv) { return !!campaign(c).completed[`${ch}:${lv}`]; },
    levelRecord(c, ch, lv) { return campaign(c).completed[`${ch}:${lv}`] || null; },
    completedCount(c, ch) {
      return Object.keys(campaign(c).completed).filter((k) => k.startsWith(`${ch}:`)).length;
    },
    completeLevel(c, ch, lv, stars = 1) {
      const k = `${ch}:${lv}`;
      const prev = campaign(c).completed[k];
      const best = Math.max(prev ? prev.stars : 0, stars);
      campaign(c).completed[k] = { stars: best, at: Date.now() };
      state.player.stars = this.totalStars();
      persist();
    },
    totalStars() {
      return Object.values(state.campaigns).reduce((sum, c) => sum + Object.values(c.completed).reduce((s, r) => s + (r.stars || 0), 0), 0);
    },
    setSetting(k, v) { state.settings[k] = v; persist(); },
    setPlayerName(n) { state.player.name = String(n).slice(0, 20) || 'Engineer'; persist(); },
    reset() { state = blank(); persist(); },
  };
}

export function safeLocalStorage() {
  try {
    const s = globalThis.localStorage;
    const k = '__lf_probe__'; s.setItem(k, '1'); s.removeItem(k);
    return s;
  } catch {
    const mem = new Map();
    return { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v), removeItem: (k) => mem.delete(k) };
  }
}
