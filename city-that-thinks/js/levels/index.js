// Explicit level registry: add a chapter by importing it here. No directory scanning.
import { chapter1 } from './chapter1.js'; import { chapter2 } from './chapter2.js'; import { chapter3 } from './chapter3.js';
import { chapter4 } from './chapter4.js'; import { chapter5 } from './chapter5.js'; import { chapter6 } from './chapter6.js'; import { chapter7 } from './chapter7.js';
import { ALL_TYPES, SOLUTIONS } from '../blocks/definitions.js';

export const CHAPTERS = [chapter1, chapter2, chapter3, chapter4, chapter5, chapter6, chapter7];
export const allLevels = () => CHAPTERS.flatMap(c => c.levels.map(l => ({ ...l, chapter: c })));
export const findLevel = id => allLevels().find(l => l.id === id);

/** Turn a raw level cfg into a runtime config (blocked set, direction rule). */
export function resolveCfg(g, raw) {
  const blocked = new Set(raw.blocked || []);
  if (raw.only) { const keep = new Set(raw.only); for (const e of g.edges.values()) if (!keep.has(e.from) || !keep.has(e.to)) blocked.add(e.id); }
  return { start: raw.start, goal: raw.goal ?? null, blocked, twoWay: !raw.oneWay, only: raw.only || null, showWeights: !!raw.showWeights };
}
export const fill = (text, g, cfg) => (text || '').replace(/\{start\}/g, g.name(cfg.start)).replace(/\{goal\}/g, cfg.goal ? g.name(cfg.goal) : 'the goal');

export function validateLevels(g) {
  const errs = []; const ids = new Set();
  const chkCfg = (lv, name, c) => {
    if (!c) return;
    if (!g.nodes.has(c.start)) errs.push(`${lv.id}.${name}: unknown start ${c.start}`);
    if (c.goal && !g.nodes.has(c.goal)) errs.push(`${lv.id}.${name}: unknown goal ${c.goal}`);
    (c.blocked || []).forEach(b => { if (!g.edges.has(b)) errs.push(`${lv.id}.${name}: unknown blocked road ${b}`); });
    (c.only || []).forEach(n => { if (!g.nodes.has(n)) errs.push(`${lv.id}.${name}: unknown node ${n} in region`); });
  };
  for (const lv of allLevels()) {
    if (ids.has(lv.id)) errs.push(`duplicate level id ${lv.id}`); ids.add(lv.id);
    chkCfg(lv, 'cfg', lv.cfg); chkCfg(lv, 'challenge', lv.challenge?.cfg);
    if (lv.play?.blocks) { const b = lv.play.blocks; if (!SOLUTIONS[b.solution]) errs.push(`${lv.id}: unknown solution ${b.solution}`); (b.palette || []).forEach(t => { if (!ALL_TYPES.includes(t)) errs.push(`${lv.id}: unknown block ${t}`); }); }
    if (lv.stages) { (lv.stages.storm || []).forEach(b => { if (!g.edges.has(b)) errs.push(`${lv.id}: unknown storm road ${b}`); }); chkCfg(lv, 'route', lv.stages.route); }
    for (const q of lv.quiz || []) { (['node', 'a', 'b']).forEach(k => { if (q[k] && !g.nodes.has(q[k])) errs.push(`${lv.id}: quiz node ${q[k]}`); }); (q.blocked || []).forEach(b => { if (!g.edges.has(b)) errs.push(`${lv.id}: quiz blocked ${b}`); }); }
  }
  return errs;
}
