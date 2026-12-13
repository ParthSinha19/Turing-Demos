// Application entry point: wires the registry, save system, progression, 3D world and screens together.
import { createRegistry } from './core/registry.js';
import { createSave } from './core/save.js';
import { createProgression } from './core/progression.js';
import { registerAllContent } from './content/index.js';
import { createScreens } from './ui/screens.js';
import { setSoundEnabled } from './ui/sfx.js';

const CAMPAIGN_ID = 'foundation';
const registry = createRegistry();
registerAllContent(registry);
const save = createSave();
const progression = createProgression(registry, save);
const campaign = registry.getCampaign(CAMPAIGN_ID);
const chapters = campaign.chapterIds.map((id) => registry.getChapter(id)).filter(Boolean);

const depthListeners = new Set();
const app = {
  registry, save, progression, campaign, campaignId: CAMPAIGN_ID, chapters, world: null,
  get depth() { return save.state.settings.depth || 'discover'; },
  depthGet() { return app.depth; },
  depthSubscribe(cb) { depthListeners.add(cb); return () => depthListeners.delete(cb); },
  setDepth(d) { save.setSetting('depth', d); applyDepth(); screens.renderHud(); depthListeners.forEach((cb) => cb(d)); },
  nav(hash) { if (location.hash === hash) route(); else location.hash = hash; },
  refreshWorld() {
    if (!app.world) return;
    const map = {};
    chapters.forEach((c) => { map[c.id] = progression.chapterStatus(CAMPAIGN_ID, c.id); });
    app.world.setStatuses(map);
  },
  applySettings,
};

function applyDepth() {
  document.body.classList.remove('depth-discover', 'depth-engineer', 'depth-inspect');
  document.body.classList.add(`depth-${app.depth}`);
}
function applySettings() {
  const s = save.state.settings;
  document.body.classList.toggle('large-text', !!s.largeText);
  document.body.classList.toggle('reduced-motion', !!s.reducedMotion);
  document.body.classList.toggle('high-contrast', !!s.highContrast);
  setSoundEnabled(s.sound !== false);
  app.world && app.world.setReducedMotion(!!s.reducedMotion || window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  applyDepth();
}

const screens = createScreens(app);

function route() {
  const parts = (location.hash || '#title').slice(1).split('/');
  try {
    switch (parts[0]) {
      case 'map': screens.renderMap(); break;
      case 'chapter': screens.renderChapter(parts[1]); break;
      case 'level': screens.renderLevel(parts[1], parts[2]); break;
      default: screens.renderTitle();
    }
  } catch (e) { console.error(e); screens.renderTitle(); }
}

async function boot() {
  const canvas = document.getElementById('world');
  const tooltip = document.getElementById('tooltip');
  try {
    const { createFactoryWorld } = await import('./world/factory.js');
    app.world = createFactoryWorld({
      canvas, chapters,
      onPick: (id) => { const st = progression.chapterStatus(CAMPAIGN_ID, id); if (st.unlocked) app.nav(`#chapter/${id}`); else screens.toast('This machine is covered up. Finish 3 levels in the one before to open it!'); },
      onHover: (id, x, y) => {
        if (!id) { tooltip.style.display = 'none'; return; }
        const c = registry.getChapter(id), st = progression.chapterStatus(CAMPAIGN_ID, id);
        tooltip.textContent = `${c.icon} ${c.title}${st.unlocked ? ` · ${st.done}/${st.total}` : ' 🔒'}`;
        tooltip.style.left = `${x}px`; tooltip.style.top = `${y}px`; tooltip.style.display = 'block';
      },
    });
  } catch (e) {
    console.warn('3D world unavailable, using plain background:', e);
    canvas.style.display = 'none'; document.body.style.background = 'radial-gradient(circle at 50% 30%, #2a3470, #141a3a)';
  }
  applySettings();
  app.refreshWorld();
  screens.renderHud();
  window.addEventListener('hashchange', route);
  route();
  window.__factory = app; // handy for teachers and for automated tests
}
boot();
