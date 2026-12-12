// Local progress (no accounts, no server).
const KEY = 'cityThatThinks.v1';
const blank = () => ({ levels: {}, mode: 'explorer', muted: false, unlockAll: false });
export const store = {
  data: blank(),
  load() { try { this.data = { ...blank(), ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { this.data = blank(); } if (new URLSearchParams(location.search).get('unlock') === 'all') this.data.unlockAll = true; return this.data; },
  save() { try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* private mode */ } },
  stars(id) { return this.data.levels[id]?.stars || [false, false, false]; },
  starCount(id) { return this.stars(id).filter(Boolean).length; },
  done(id) { return !!this.data.levels[id]?.done; },
  record(id, stars) { const o = this.data.levels[id] || { stars: [false, false, false] }; o.stars = o.stars.map((v, i) => v || !!stars[i]); o.done = true; this.data.levels[id] = o; this.save(); },
  reset() { this.data = blank(); this.save(); },
};
