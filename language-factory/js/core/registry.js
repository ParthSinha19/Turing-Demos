// Explicit content registry. Nothing is discovered by scanning folders (GitHub Pages has no directory listing).
// To add content: write a campaign / chapter / level module and register it in js/content/index.js.

export function createRegistry() {
  const campaigns = new Map();
  const chapters = new Map();
  const levelLoaders = new Map(); // `${chapterId}:${levelId}` -> () => Promise<levelDef> | levelDef
  const levelCache = new Map();
  const warnings = [];

  function warn(msg) { warnings.push(msg); console.warn('[registry]', msg); }

  return {
    warnings,
    registerCampaign(def) {
      if (!def || !def.id || !Array.isArray(def.chapterIds)) return warn('Invalid campaign definition ignored');
      campaigns.set(def.id, def);
    },
    registerChapter(def) {
      if (!def || !def.id || !Array.isArray(def.levelIds)) return warn('Invalid chapter definition ignored');
      chapters.set(def.id, def);
    },
    /** loader may be a level object or a function returning one (or a promise, e.g. dynamic import()). */
    registerLevel(chapterId, levelId, loader) {
      levelLoaders.set(`${chapterId}:${levelId}`, loader);
    },
    getCampaign: (id) => campaigns.get(id),
    getChapter: (id) => chapters.get(id),
    listCampaigns: () => [...campaigns.values()],
    hasLevel: (c, l) => levelLoaders.has(`${c}:${l}`),

    /** Resolve and validate a level. Never throws: returns {level, error}. Missing / invalid data gives a friendly placeholder. */
    async loadLevel(chapterId, levelId) {
      const key = `${chapterId}:${levelId}`;
      if (levelCache.has(key)) return { level: levelCache.get(key) };
      const loader = levelLoaders.get(key);
      if (!loader) return { level: null, error: 'This level is still being built by the factory engineers.' };
      try {
        const raw = typeof loader === 'function' ? await loader() : loader;
        const def = raw && raw.default ? raw.default : raw;
        const problems = validateLevel(def);
        if (problems.length) { warn(`Level ${key} invalid: ${problems.join('; ')}`); return { level: null, error: 'This machine has a fault in its blueprint. Please tell your teacher!' }; }
        levelCache.set(key, def);
        return { level: def };
      } catch (e) {
        warn(`Level ${key} failed to load: ${e.message}`);
        return { level: null, error: 'This level could not be loaded. Try again later.' };
      }
    },
  };
}

export function validateLevel(def) {
  const p = [];
  if (!def || typeof def !== 'object') return ['not an object'];
  if (!def.id) p.push('missing id');
  if (!def.title) p.push('missing title');
  if (!def.briefing || !def.briefing.story) p.push('missing briefing.story');
  if (typeof def.mount !== 'function') p.push('missing mount()');
  return p;
}
