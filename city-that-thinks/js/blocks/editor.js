// Drag-and-drop visual block editor. Pointer events (mouse, touch, pen) plus keyboard/click fallbacks.
import { DEFS, CATS, mk, newId } from './definitions.js';

const clone = (b) => { const c = { ...b, id: newId(), p: { ...b.p } }; if (b.body) c.body = b.body.map(clone); return c; };
const find = (list, id) => { for (let i = 0; i < list.length; i++) { if (list[i].id === id) return { list, i }; if (list[i].body) { const r = find(list[i].body, id); if (r) return r; } } return null; };
const contains = (b, list) => b.body === list || (b.body || []).some(c => contains(c, list));

export class BlockEditor {
  constructor(root, onChange) {
    this.root = root; this.onChange = onChange || (() => {}); this.program = []; this.types = []; this.slotMap = new WeakMap(); this.target = this.program; this.drag = null;
    root.innerHTML = `<div class="be-palette" role="toolbar" aria-label="Block palette"></div><div class="be-work"><div class="be-slot slot root" role="list" aria-label="Your program"></div><p class="be-empty">Drag blocks here, or press a block in the palette to add it.</p></div>`;
    this.pal = root.querySelector('.be-palette'); this.work = root.querySelector('.be-work'); this.rootSlot = root.querySelector('.be-slot'); this.empty = root.querySelector('.be-empty');
    this.slotMap.set(this.rootSlot, this.program);
    window.addEventListener('pointermove', e => this._move(e)); window.addEventListener('pointerup', e => this._up(e));
  }
  setPalette(types) { this.types = types; this.pal.innerHTML = ''; const cats = {}; types.forEach(t => (cats[DEFS[t].cat] ||= []).push(t));
    for (const [cat, list] of Object.entries(cats)) { const g = document.createElement('div'); g.className = 'be-group'; g.innerHTML = `<span class="be-cat">${CATS[cat]}</span>`; list.forEach(t => { const b = mk(t); const el = this._blockEl(b, null, true); g.append(el); }); this.pal.append(g); } }
  load(program) { this.program.length = 0; this.program.push(...program); this.target = this.program; this.render(); this.onChange(); }
  clear() { this.load([]); }
  getProgram() { return this.program; }
  isEmpty() { return !this.program.length; }
  highlight(id) { this.root.querySelectorAll('.blk.running').forEach(e => e.classList.remove('running')); if (id) { const e = this.root.querySelector(`.blk[data-id="${id}"]`); if (e) { e.classList.add('running'); e.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } } }
  render() { this.rootSlot.innerHTML = ''; this._fill(this.rootSlot, this.program); this.empty.hidden = this.program.length > 0; this.rootSlot.classList.toggle('target', this.target === this.program); }
  _fill(slotEl, list) { this.slotMap.set(slotEl, list); list.forEach(b => slotEl.append(this._blockEl(b, list, false))); }
  _label(b, d) {
    const frag = document.createElement('span'); frag.className = 'be-label';
    for (const part of d.tpl) { if (typeof part === 'string') { const s = document.createElement('span'); s.textContent = part; frag.append(s); } else { const sel = document.createElement('select'); sel.setAttribute('aria-label', part.p); for (const [v, t] of Object.entries(part.opts)) { const o = document.createElement('option'); o.value = v; o.textContent = t; sel.append(o); } sel.value = b.p[part.p]; sel.onchange = () => { b.p[part.p] = sel.value; this.onChange(); }; sel.addEventListener('pointerdown', e => e.stopPropagation()); frag.append(sel); } }
    return frag;
  }
  _blockEl(b, list, inPalette) {
    if (b.type === 'gap') { const g = document.createElement('div'); g.className = 'gap'; g.dataset.id = b.id; g.innerHTML = `<span>Missing block: ${b.need || 'a block'}</span>`; const x = document.createElement('button'); x.className = 'be-x'; x.textContent = '×'; x.setAttribute('aria-label', 'remove placeholder'); x.onclick = () => { const r = find(this.program, b.id); if (r) r.list.splice(r.i, 1); this.render(); this.onChange(); }; g.append(x); return g; }
    const d = DEFS[b.type]; const el = document.createElement('div'); el.className = `blk cat-${d.cat}${d.c ? ' c' : ''}`; el.dataset.id = b.id; if (inPalette) { el.tabIndex = 0; el.setAttribute('role', 'button'); } else el.setAttribute('role', 'listitem');
    const head = document.createElement('div'); head.className = 'blk-head'; const grip = document.createElement('span'); grip.className = 'grip'; grip.textContent = '⠿'; grip.setAttribute('aria-hidden', 'true'); head.append(grip, this._label(b, d));
    if (!inPalette) { const mkb = (t, lab, fn) => { const x = document.createElement('button'); x.className = 'be-x'; x.textContent = t; x.setAttribute('aria-label', lab); x.addEventListener('pointerdown', e => e.stopPropagation()); x.onclick = e => { e.stopPropagation(); fn(); }; return x; };
      head.append(mkb('↑', 'move block up', () => this._shift(b, -1)), mkb('↓', 'move block down', () => this._shift(b, 1)), mkb('×', 'delete block', () => { const r = find(this.program, b.id); if (r) r.list.splice(r.i, 1); this.render(); this.onChange(); })); }
    el.append(head);
    if (d.c) { const body = document.createElement('div'); body.className = 'slot be-slot'; if (!inPalette) { this._fill(body, b.body); if (this.target === b.body) body.classList.add('target'); } else { body.classList.add('preview'); } el.append(body); if (!inPalette) body.addEventListener('click', e => { if (e.target === body) { this.target = b.body; this.render(); } }); const foot = document.createElement('div'); foot.className = 'blk-foot'; el.append(foot); }
    if (inPalette) { el.addEventListener('pointerdown', e => this._start(e, mk(b.type, b.p), null, el)); el.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this._append(mk(b.type, b.p)); } }); el.addEventListener('click', e => { if (e.detail === 0) return; }); el.setAttribute('aria-label', 'add block: ' + el.textContent); el._click = true; el.addEventListener('dblclick', () => this._append(mk(b.type, b.p))); }
    else head.addEventListener('pointerdown', e => { if (e.target.closest('select,button')) return; this._start(e, b, list, el); });
    return el;
  }
  _append(blk) { (this.target || this.program).push(blk); if (this.target !== this.program && !find(this.program, 'x') && !this._inTree(this.target)) this.target = this.program; this.render(); this.onChange(); }
  _inTree(list) { if (list === this.program) return true; const walk = l => l.some(b => b.body === list || (b.body && walk(b.body))); return walk(this.program); }
  _shift(b, dir) { const r = find(this.program, b.id); if (!r) return; const j = r.i + dir; if (j < 0 || j >= r.list.length) return; [r.list[r.i], r.list[j]] = [r.list[j], r.list[r.i]]; this.render(); this.onChange(); }
  /* ----- pointer dragging ----- */
  _start(e, blk, from, srcEl) {
    if (e.button > 0) return; e.preventDefault(); const r = srcEl.getBoundingClientRect();
    this.drag = { blk, from, srcEl, sx: e.clientX, sy: e.clientY, moved: false, ox: e.clientX - r.left, oy: e.clientY - r.top, isNew: !from };
  }
  _move(e) {
    const d = this.drag; if (!d) return;
    if (!d.moved) { if (Math.hypot(e.clientX - d.sx, e.clientY - d.sy) < 5) return; d.moved = true; const g = d.srcEl.cloneNode(true); g.classList.add('ghost'); g.style.width = d.srcEl.offsetWidth + 'px'; document.body.append(g); d.ghost = g; if (!d.isNew) d.srcEl.classList.add('dragging'); document.body.classList.add('is-dragging'); }
    d.ghost.style.transform = `translate(${e.clientX - d.ox}px,${e.clientY - d.oy}px) rotate(-2deg) scale(1.03)`;
    this._indicator(e.clientX, e.clientY);
  }
  _locate(x, y) {
    const els = document.elementsFromPoint(x, y); const gap = els.find(n => n.classList?.contains('gap')); let slotEl = els.find(n => n.classList?.contains('slot') && !n.classList.contains('preview') && this.slotMap.has(n));
    if (!slotEl && this.work.contains(els[0] || document.body) ) slotEl = this.rootSlot; if (!slotEl && els.includes(this.work)) slotEl = this.rootSlot;
    if (!slotEl) return null; const list = this.slotMap.get(slotEl);
    const kids = [...slotEl.children].filter(k => k.classList.contains('blk') || k.classList.contains('gap')); let idx = 0; for (const k of kids) { const r = k.getBoundingClientRect(); if (y > r.top + r.height / 2) idx++; }
    return { slotEl, list, idx, gap: gap && slotEl.contains(gap) ? gap.dataset.id : null };
  }
  _indicator(x, y) {
    this.root.querySelectorAll('.drop-line').forEach(n => n.remove()); this.root.querySelectorAll('.drop-gap').forEach(n => n.classList.remove('drop-gap'));
    const t = this._locate(x, y); this.drag.t = t; if (!t || (!this.drag.isNew && contains(this.drag.blk, t.list))) { this.drag.t = null; return; }
    if (t.gap) { this.root.querySelector(`.gap[data-id="${t.gap}"]`)?.classList.add('drop-gap'); return; }
    const line = document.createElement('div'); line.className = 'drop-line'; const kids = [...t.slotEl.children].filter(k => k.classList.contains('blk') || k.classList.contains('gap')); t.slotEl.insertBefore(line, kids[t.idx] || null);
  }
  _up() {
    const d = this.drag; if (!d) return; this.drag = null; document.body.classList.remove('is-dragging'); d.ghost?.remove(); d.srcEl.classList.remove('dragging'); this.root.querySelectorAll('.drop-line').forEach(n => n.remove()); this.root.querySelectorAll('.drop-gap').forEach(n => n.classList.remove('drop-gap'));
    if (!d.moved) { if (d.isNew) this._append(d.blk); return; }
    const t = d.t; if (!t) return; let blk = d.blk;
    if (!d.isNew) { const r = find(this.program, blk.id); if (r) { r.list.splice(r.i, 1); if (r.list === t.list && r.i < t.idx) t.idx--; } }
    if (t.gap) { const g = find(this.program, t.gap); if (g) g.list.splice(g.i, 1, blk); else t.list.splice(t.idx, 0, blk); } else t.list.splice(t.idx, 0, blk);
    if (blk.body) this.target = blk.body; else if (t.list !== this.program) this.target = t.list; this.render(); this.onChange();
  }
}
