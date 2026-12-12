// Interactive 3D city renderer (Canvas 2D with a real rotate/tilt/zoom projection).
// It only READS the graph and a `vis` state object; it never runs algorithms.
import { box, cylinder, sphere, pyramid, tree, lamp, shadow, hsl, poly, mid } from './draw3d.js';

const CX = 11, CY = 11, TAU = Math.PI * 2;
const ICON = { hall: '🏛️', library: '📚', fire: '🚒', hospital: '🏥', school: '🏫', shop: '🛒', house: '🏠', warehouse: '📦', factory: '🏭', silo: '♻️', pond: '🦆', park: '🌳', tree: '🌲', station: '🚉', bridge: '🌉', dock: '⛴️', core: '🧠', power: '⚡' };
const PIN_H = { hall: 2.7, library: 1.9, fire: 2.5, hospital: 2.4, school: 1.9, shop: 1.2, house: 1.5, warehouse: 1.2, factory: 2.2, silo: 2.3, pond: 0.5, park: 1.5, tree: 2.6, station: 2.0, bridge: 1.9, dock: 1.6, core: 4.4, power: 2.6 };
const rng = (seed) => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const ease = t => 1 - Math.pow(1 - t, 3);
const segDist = (px, py, ax, ay, bx, by) => { const dx = bx - ax, dy = by - ay; const l = dx * dx + dy * dy || 1; let t = ((px - ax) * dx + (py - ay) * dy) / l; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - (ax + t * dx), py - (ay + t * dy)); };

export function newVis() {
  return { visited: new Set(), frontier: new Set(), current: null, start: null, goal: null, candidates: new Set(), selected: new Set(), good: new Set(), bad: new Set(),
    edges: new Map(), blocked: new Set(), labels: new Map(), order: new Map(), showWeights: false, dimmed: new Set(), pulseEdges: new Set() };
}

export class CityRenderer {
  constructor(canvas, graph, map, hooks = {}) {
    this.cv = canvas; this.c = canvas.getContext('2d'); this.g = graph; this.map = map; this.hooks = hooks;
    this.vis = newVis(); this.yaw = Math.PI / 4; this.tilt = 0.6; this.zoom = 1; this.cam = { x: CX, y: CY };
    this.yawV = 0; this.par = { x: 0, y: 0, tx: 0, ty: 0 };
    this.tween = null; this.t0 = performance.now(); this.hoverNode = null; this.hoverEdge = null; this.kbNode = null; this.selectedNode = null;
    this.litTarget = {}; this.litNow = {}; map.districts.forEach(d => { this.litTarget[d.id] = 0.3; this.litNow[d.id] = 0.3; });
    this.walkers = []; this.cars = []; this.particles = []; this.ripples = []; this.seenV = new Set(); this.seenF = new Set();
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; this.interactive = true; this.labelsOn = true;
    this._buildStatic(); this._bind(); this.resize(); this._loop = this._loop.bind(this); requestAnimationFrame(this._loop);
  }
  /* ---------- static scene ---------- */
  _buildStatic() {
    const g = this.g, r = rng(42); this.fillers = []; const pts = [...g.nodes.values()];
    const roads = [...g.edges.values()].map(e => { const a = g.nodes.get(e.from), b = g.nodes.get(e.to); return [a.x, a.y, b.x, b.y]; });
    for (const d of this.map.districts) {
      const [x0, y0, x1, y1] = d.rect;
      for (let x = x0 + 0.9; x < x1 - 0.5; x += 1.25) for (let y = y0 + 0.9; y < y1 - 0.5; y += 1.25) {
        const px = x + (r() - .5) * .5, py = y + (r() - .5) * .5;
        if (pts.some(n => Math.hypot(n.x - px, n.y - py) < 2.0)) continue; if (roads.some(s => segDist(px, py, ...s) < 1.0)) continue;
        const dens = { downtown: .62, residential: .6, industrial: .45, green: .7, transport: .35, core: .4 }[d.id]; if (r() > dens) continue;
        const s = r(); let it;
        if (d.id === 'downtown') it = { t: 'tower', w: .8 + r() * .35, d: .8 + r() * .35, h: 1.4 + r() * 3.2, hue: 205 + r() * 30, sat: 30 + r() * 20, l: 62 };
        else if (d.id === 'residential') it = s < .8 ? { t: 'home', w: .8, d: .8, h: .7 + r() * .4, hue: [18, 35, 340, 50, 8][(r() * 5) | 0], sat: 52, l: 70 } : { t: 'tree', sc: .8 + r() * .4 };
        else if (d.id === 'industrial') it = s < .5 ? { t: 'tower', w: 1 + r() * .5, d: .9 + r() * .4, h: .8 + r() * .9, hue: 40 + r() * 10, sat: 14, l: 58 } : s < .8 ? { t: 'tank', r: .38 + r() * .2, h: .9 + r(), hue: 25, sat: 30, l: 60 } : { t: 'tree', sc: .6 };
        else if (d.id === 'green') it = { t: 'tree', sc: .8 + r() * .6, hue: 118 + r() * 40 };
        else if (d.id === 'transport') it = s < .6 ? { t: 'tower', w: 1.1, d: .6, h: .5 + r() * .5, hue: 265, sat: 25, l: 64 } : { t: 'lamp' };
        else it = { t: 'crystal', h: 1 + r() * 1.5 };
        this.fillers.push({ ...it, x: px, y: py, district: d.id, seed: (r() * 1000) | 0 });
      }
    }
    // ambient traffic
    this.cars = Array.from({ length: 16 }, (_, i) => ({ e: null, from: null, t: 0, sp: 1.6 + r() * 1.4, hue: [350, 40, 200, 150, 280, 20][i % 6], seed: i }));
  }
  /* ---------- projection ---------- */
  get scale() { const w = this.W / 31, h = this.H / 21.5; return Math.min(w, h) * this.zoom; }
  _P() {
    const yaw = this.yaw + this.par.x * 0.05, tilt = Math.min(.95, Math.max(.34, this.tilt + this.par.y * .03)), cs = Math.cos(yaw), sn = Math.sin(yaw), k = this.scale, cosP = Math.sqrt(1 - tilt * tilt);
    const ox = this.W / 2, oy = this.H * 0.54; const cam = this.cam; const lrx = -0.66 * cs + 0.75 * sn;
    return { k, tilt, cosP, yaw, ox, oy,
      p: (x, y, z = 0) => { const dx = x - cam.x, dy = y - cam.y; const rx = dx * cs - dy * sn, ry = dx * sn + dy * cs; return [ox + rx * k, oy + ry * k * tilt - z * k * cosP * 1.15]; },
      facing: (nx, ny) => nx * sn + ny * cs > 0.001, depth: (x, y) => (x - CX) * sn + (y - CY) * cs, lightSide: () => (lrx < 0 ? -1 : 1), cs, sn };
  }
  /* ---------- public API ---------- */
  setLit(map) { Object.assign(this.litTarget, map); }
  litOf(d) { return this.litNow[d] ?? 1; }
  resetVis() { this.vis = newVis(); this.seenV.clear(); this.seenF.clear(); this.ripples.length = 0; }
  focus(id, zoom = 1.5) { const n = this.g.nodes.get(id); if (!n) return; this._tw({ cx: n.x, cy: n.y, zoom }); }
  home() { this._tw({ cx: CX, cy: CY, zoom: 1, yaw: Math.PI / 4, tilt: 0.6 }); }
  rotate(d) { this._tw({ yaw: this.yaw + d, tilt: this.tilt }); }
  zoomBy(f) { this._tw({ zoom: Math.max(.6, Math.min(3.2, this.zoom * f)) }); }
  tiltBy(d) { this._tw({ tilt: Math.max(.36, Math.min(.92, this.tilt + d)) }); }
  _tw(to) { this.tween = { t: 0, from: { cx: this.cam.x, cy: this.cam.y, zoom: this.zoom, yaw: this.yaw, tilt: this.tilt }, to: { cx: this.cam.x, cy: this.cam.y, zoom: this.zoom, yaw: this.yaw, tilt: this.tilt, ...to } }; if (this.reduced) this.tween.t = 0.95; }
  screenPos(id) { const n = this.g.nodes.get(id); const P = this._P(); const s = P.p(n.x, n.y, PIN_H[n.kind] ?? 1.5); return { x: s[0] * (this.cv.clientWidth / this.W), y: s[1] * (this.cv.clientHeight / this.H) }; }
  /** Send a vehicle along a list of node ids. kind: truck|bot|pulse|car */
  spawnWalker(route, kind = 'pulse', opts = {}) { const w = { route, leg: 0, t: 0, kind, speed: opts.speed || 2.6, onDone: opts.onDone, color: opts.color, trail: [], done: false }; this.walkers.push(w); return w; }
  clearWalkers() { this.walkers.length = 0; }
  burst(x, y, z, color = [46, 230, 200], n = 24) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = .6 + Math.random() * 1.6; this.particles.push({ x, y, z, vx: Math.cos(a) * v * .6, vy: Math.sin(a) * v * .6, vz: 1.5 + Math.random() * 2.2, life: 1, hue: color[0] + (Math.random() - .5) * 30, s: color[1], l: color[2], size: 2 + Math.random() * 3 }); } }
  confetti(n = 140) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 1 + Math.random() * 4; this.particles.push({ x: CX + (Math.random() - .5) * 14, y: CY + (Math.random() - .5) * 14, z: 5 + Math.random() * 3, vx: Math.cos(a) * v * .3, vy: Math.sin(a) * v * .3, vz: -.4 - Math.random() * 1.2, life: 2.5, hue: Math.random() * 360, s: 90, l: 62, size: 3 + Math.random() * 4, conf: true }); } }
  nodeAt(sx, sy) {
    const P = this._P(); let best = null, bd = 1e9; const k = this.cv.width / this.cv.clientWidth;
    for (const n of this.g.nodes.values()) {
      const hh = PIN_H[n.kind] ?? 1.5, bob = this.hoverNode === n.id ? .2 : 0; const pin = P.p(n.x, n.y, hh + bob), base = P.p(n.x, n.y, 0);
      const x = sx * k, y = sy * k, r = Math.max(16, P.k * .62) ;
      const d = Math.min(Math.hypot(x - pin[0], y - pin[1]), Math.hypot(x - base[0], (y - base[1]) * 1.4) * .9, segDist(x, y, base[0], base[1], pin[0], pin[1]));
      if (d < r && d < bd) { bd = d; best = n.id; }
    } return best;
  }
  edgeAt(sx, sy) {
    const P = this._P(), k = this.cv.width / this.cv.clientWidth, x = sx * k, y = sy * k; let best = null, bd = Math.max(11, P.k * .28);
    for (const e of this.g.edges.values()) { const a = this.g.nodes.get(e.from), b = this.g.nodes.get(e.to), A = P.p(a.x, a.y, 0), B = P.p(b.x, b.y, 0); const d = segDist(x, y, A[0], A[1], B[0], B[1]); if (d < bd) { bd = d; best = e.id; } }
    return best;
  }
  /* ---------- input ---------- */
  _bind() {
    const cv = this.cv, ptrs = new Map(); let drag = null, pinch = null;
    const pos = e => { const r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); ptrs.set(e.pointerId, pos(e)); if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: this.zoom }; drag = null; } else drag = { ...pos(e), moved: false, yaw: this.yaw, tilt: this.tilt, lx: pos(e).x, t: performance.now() }; this.tween = null; });
    cv.addEventListener('pointermove', e => {
      const p = pos(e); if (ptrs.has(e.pointerId)) ptrs.set(e.pointerId, p);
      this.par.tx = (p.x / cv.clientWidth - .5) * 2; this.par.ty = (p.y / cv.clientHeight - .5) * 2;
      if (pinch && ptrs.size === 2) { const [a, b] = [...ptrs.values()]; this.zoom = Math.max(.6, Math.min(3.2, pinch.z * Math.hypot(a.x - b.x, a.y - b.y) / pinch.d)); return; }
      if (drag) { const dx = p.x - drag.x, dy = p.y - drag.y; if (!drag.moved && Math.hypot(dx, dy) > 5) { drag.moved = true; cv.classList.add('grabbing'); }
        if (drag.moved) { this.yawV = (p.x - drag.lx) * .008; this.yaw = drag.yaw + dx * .008; this.tilt = Math.max(.36, Math.min(.92, drag.tilt + dy * .0035)); drag.lx = p.x; } }
      else if (!ptrs.size || e.pointerType === 'mouse') this._hover(p);
    });
    const up = e => { const p = pos(e); ptrs.delete(e.pointerId); if (ptrs.size < 2) pinch = null; cv.classList.remove('grabbing');
      if (drag && !drag.moved && this.interactive) this._click(p); if (drag?.moved && this.reduced) this.yawV = 0; drag = null; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    cv.addEventListener('pointerleave', () => { this.par.tx = 0; this.par.ty = 0; this._setHover(null, null); });
    cv.addEventListener('wheel', e => { e.preventDefault(); this.zoom = Math.max(.6, Math.min(3.2, this.zoom * (e.deltaY < 0 ? 1.1 : .91))); }, { passive: false });
    cv.addEventListener('dblclick', () => this.home());
    new ResizeObserver(() => this.resize()).observe(cv.parentElement);
  }
  _hover(p) { const n = this.nodeAt(p.x, p.y); const e = n ? null : this.edgeAt(p.x, p.y); this._setHover(n, e); }
  _setHover(n, e) { if (n !== this.hoverNode || e !== this.hoverEdge) { this.hoverNode = n; this.hoverEdge = e; this.cv.style.cursor = n || e ? 'pointer' : 'grab'; this.hooks.onHover?.(n, e); } }
  _click(p) { const n = this.nodeAt(p.x, p.y); if (n) { this.hooks.onNodeClick?.(n); return; } const e = this.edgeAt(p.x, p.y); if (e) this.hooks.onEdgeClick?.(e); else this.hooks.onBackgroundClick?.(); }
  resize() { const r = this.cv.parentElement.getBoundingClientRect(); const dpr = Math.min(2, window.devicePixelRatio || 1); this.W = Math.max(300, r.width * dpr | 0); this.H = Math.max(260, r.height * dpr | 0); this.cv.width = this.W; this.cv.height = this.H; this.dpr = dpr; }

  /* ---------- frame ---------- */
  _loop(now) {
    requestAnimationFrame(this._loop); if (document.hidden) return;
    const dt = Math.min(.05, (now - (this._last || now)) / 1000); this._last = now; this.time = (now - this.t0) / 1000;
    this._update(dt); this._draw();
  }
  _update(dt) {
    if (this.tween) { this.tween.t = Math.min(1, this.tween.t + dt / .75); const k = ease(this.tween.t), a = this.tween.from, b = this.tween.to; this.cam.x = a.cx + (b.cx - a.cx) * k; this.cam.y = a.cy + (b.cy - a.cy) * k; this.zoom = a.zoom + (b.zoom - a.zoom) * k; this.yaw = a.yaw + (b.yaw - a.yaw) * k; this.tilt = a.tilt + (b.tilt - a.tilt) * k; if (this.tween.t >= 1) this.tween = null; }
    if (!this.reduced && Math.abs(this.yawV) > 1e-4) { this.yaw += this.yawV; this.yawV *= .93; }
    const f = 1 - Math.pow(.001, dt); this.par.x += (this.par.tx - this.par.x) * f; this.par.y += (this.par.ty - this.par.y) * f;
    for (const d of this.map.districts) { const t = this.litTarget[d.id], c = this.litNow[d.id]; if (Math.abs(t - c) > .002) { this.litNow[d.id] = c + (t - c) * Math.min(1, dt * 1.6); if (c < .97 && this.litNow[d.id] >= .97 && t >= .99) { const m = this.map.districts.find(x => x.id === d.id).rect; this.burst((m[0] + m[2]) / 2, (m[1] + m[3]) / 2, 1, d.color, 50); } } }
    // detect newly visited / frontier nodes → ripples + sparks
    for (const id of this.vis.visited) if (!this.seenV.has(id)) { this.seenV.add(id); const n = this.g.nodes.get(id); this.ripples.push({ x: n.x, y: n.y, t: 0, c: [170, 90, 60] }); this.burst(n.x, n.y, 1, [165, 90, 62], 12); }
    for (const id of this.vis.frontier) if (!this.seenF.has(id)) { this.seenF.add(id); const n = this.g.nodes.get(id); this.ripples.push({ x: n.x, y: n.y, t: 0, c: [40, 100, 62] }); }
    for (const r of this.ripples) r.t += dt; this.ripples = this.ripples.filter(r => r.t < 1.2);
    for (const p of this.particles) { p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vz -= (p.conf ? 1.1 : 4.2) * dt; p.life -= dt * (p.conf ? .4 : 1.1); if (p.z < 0 && !p.conf) { p.z = 0; p.vz *= -.3; } }
    this.particles = this.particles.filter(p => p.life > 0 && p.z > -3); if (this.particles.length > 600) this.particles.splice(0, 100);
    // walkers
    for (const w of this.walkers) {
      if (w.done) continue; const a = this.g.nodes.get(w.route[w.leg]), b = this.g.nodes.get(w.route[w.leg + 1]);
      if (!b) { w.done = true; w.onDone?.(); continue; } const len = Math.hypot(b.x - a.x, b.y - a.y); w.t += dt * w.speed / len;
      if (w.t >= 1) { w.t = 0; w.leg++; this.vis.pulseEdges.delete(this._eid(w.route[w.leg - 1], w.route[w.leg])); if (w.leg >= w.route.length - 1) { w.done = true; w.onDone?.(); } }
      const x = a.x + (b.x - a.x) * Math.min(1, w.t), y = a.y + (b.y - a.y) * Math.min(1, w.t); w.x = x; w.y = y; w.h = Math.atan2(b.y - a.y, b.x - a.x);
      w.trail.push([x, y]); if (w.trail.length > 18) w.trail.shift();
    }
    this.walkers = this.walkers.filter(w => !w.done || (w.trail.length && w.trail.shift() && w.trail.length > 0));
    // traffic
    if (!this.reduced) for (const c of this.cars) {
      if (!c.e) { const ids = [...this.g.edges.keys()]; c.e = this.g.edges.get(ids[(Math.random() * ids.length) | 0]); c.from = Math.random() < .5 ? c.e.from : c.e.to; c.t = 0; }
      const a = this.g.nodes.get(c.from), other = c.from === c.e.from ? c.e.to : c.e.from, b = this.g.nodes.get(other), len = Math.hypot(b.x - a.x, b.y - a.y);
      c.t += dt * c.sp / len; if (this.vis.blocked.has(c.e.id) && c.t > .35) { c.t = 0; const tmp = c.from; c.from = other; }
      if (c.t >= 1) { const nb = this.g.edges.values(); const opts = [...this.g.edges.values()].filter(e => (e.from === other || e.to === other) && e.id !== c.e.id && !this.vis.blocked.has(e.id)); c.from = other; c.e = opts.length ? opts[(Math.random() * opts.length) | 0] : c.e; c.t = 0; if (c.e.from !== other && c.e.to !== other) c.e = null; }
    }
  }
  _eid(a, b) { return this.g.edgeBetween(a, b)?.id; }

  _draw() {
    const c = this.c, P = this._P(); c.setTransform(1, 0, 0, 1, 0, 0);
    const avgLit = this.map.districts.reduce((s, d) => s + this.litNow[d.id], 0) / this.map.districts.length;
    this._sky(c, P, avgLit); this._ground(c, P); this._roads(c, P); this._groundFx(c, P);
    // sorted upright objects
    const items = []; const add = (x, y, f) => items.push([P.depth(x, y), f]);
    for (const it of this.fillers) add(it.x, it.y, () => this._filler(c, P, it));
    for (const n of this.g.nodes.values()) add(n.x, n.y, () => this._landmark(c, P, n));
    for (const e of this.g.edges.values()) if (this.vis.blocked.has(e.id)) { const a = this.g.nodes.get(e.from), b = this.g.nodes.get(e.to), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; add(mx, my, () => this._barrier(c, P, e, a, b)); }
    for (const car of this.cars) if (car.e) { const a = this.g.nodes.get(car.from), o = this.g.nodes.get(car.from === car.e.from ? car.e.to : car.e.from); const x = a.x + (o.x - a.x) * car.t, y = a.y + (o.y - a.y) * car.t, h = Math.atan2(o.y - a.y, o.x - a.x); const px = -Math.sin(h) * .17, py = Math.cos(h) * .17; add(x, y, () => this._vehicle(c, P, x + px, y + py, h, 'car', car.hue, this.litOf(this.g.nodes.get(car.from).district))); }
    for (const w of this.walkers) if (w.x != null && !w.done) add(w.x, w.y, () => this._vehicle(c, P, w.x, w.y, w.h, w.kind, w.color, 1));
    items.sort((a, b) => a[0] - b[0]); for (const it of items) it[1]();
    this._particles(c, P); this._pins(c, P); this._districtNames(c, P);
  }
  _sky(c, P, lit) {
    const W = this.W, H = this.H; const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, hsl(236, 55, 8 + 6 * lit)); g.addColorStop(.5, hsl(228, 50, 15 + 10 * lit)); g.addColorStop(1, hsl(196, 60, 16 + 8 * lit)); c.fillStyle = g; c.fillRect(0, 0, W, H);
    const sx = this.yaw * 60; for (let i = 0; i < 70; i++) { const x = ((i * 137.5 + sx) % (W + 40) + W + 40) % (W + 40) - 20, y = (i * 53.3) % (H * .45), tw = .35 + .65 * Math.abs(Math.sin(this.time * .8 + i)); c.fillStyle = `rgba(210,225,255,${.22 * tw})`; c.fillRect(x, y, 1.6 * this.dpr, 1.6 * this.dpr); }
    // water glow around the island
    const o = P.p(CX, CY, 0), wg = c.createRadialGradient(o[0], o[1], P.k * 4, o[0], o[1], P.k * 20); wg.addColorStop(0, hsl(188, 70, 26 + 10 * lit, .95)); wg.addColorStop(.6, hsl(206, 70, 14 + 6 * lit, .9)); wg.addColorStop(1, hsl(226, 60, 9, 0));
    c.fillStyle = wg; c.save(); c.translate(o[0], o[1]); c.scale(1, P.tilt * 1.05); c.translate(-o[0], -o[1]); c.beginPath(); c.arc(o[0], o[1], P.k * 20, 0, TAU); c.fill(); c.restore();
    c.fillStyle = 'rgba(180,240,255,.35)'; for (let i = 0; i < 46; i++) { const a = i * 2.399 + this.time * .05, rr = 14 + (i % 7) * 1.5; const w = P.p(CX + Math.cos(a) * rr, CY + Math.sin(a) * rr * .9, 0); const tw = Math.max(0, Math.sin(this.time * 1.4 + i * 1.7)); if (tw > .4) c.fillRect(w[0], w[1], 8 * tw * this.dpr, 1.4 * this.dpr); }
  }
  _ground(c, P) {
    const T = .7;
    for (const d of this.map.districts) {
      const [x0, y0, x1, y1] = d.rect, L = this.litOf(d.id); const gc = d.ground; const H = 0 | 0;
      const col = (l, s = 1) => { const k = 0.35 + 0.65 * L; return `rgb(${gc.map((v, i) => Math.round((v * l * k) + (40 * (1 - k)) * (i === 2 ? 1.4 : 1))).join(',')})`; };
      const top = [P.p(x0, y0, 0), P.p(x1, y0, 0), P.p(x1, y1, 0), P.p(x0, y1, 0)], low = [P.p(x0, y0, -T), P.p(x1, y0, -T), P.p(x1, y1, -T), P.p(x0, y1, -T)];
      const N = [[0, -1], [1, 0], [0, 1], [-1, 0]];
      for (let i = 0; i < 4; i++) { if (!P.facing(N[i][0], N[i][1])) continue; const j = (i + 1) % 4; const q = [low[i], low[j], top[j], top[i]]; const g = c.createLinearGradient(0, q[2][1], 0, q[0][1]); const b = .65 + .35 * Math.max(0, N[i][0] * -.66 + N[i][1] * -.75); g.addColorStop(0, col(.95 * b)); g.addColorStop(1, col(.4 * b)); c.fillStyle = g; poly(c, q); c.fill(); }
      const g = c.createLinearGradient(top[0][0], top[0][1], top[2][0], top[2][1]); g.addColorStop(0, col(1.25)); g.addColorStop(.5, col(1.0)); g.addColorStop(1, col(.78)); c.fillStyle = g; poly(c, top); c.fill();
      c.strokeStyle = `rgba(255,255,255,${.06 + .06 * L})`; c.lineWidth = 1; c.beginPath();
      for (let x = Math.ceil(x0); x < x1; x++) { const a = P.p(x, y0, 0), b = P.p(x, y1, 0); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } for (let y = Math.ceil(y0); y < y1; y++) { const a = P.p(x0, y, 0), b = P.p(x1, y, 0); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); } c.stroke();
      c.strokeStyle = `hsla(${d.color[0]},80%,65%,${.18 + .4 * L})`; c.lineWidth = 2 * this.dpr; poly(c, top); c.stroke();
    }
  }
  _quad(c, P, ax, ay, bx, by, w, z = 0) { const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, nx = -dy / l * w / 2, ny = dx / l * w / 2; return [P.p(ax + nx, ay + ny, z), P.p(bx + nx, by + ny, z), P.p(bx - nx, by - ny, z), P.p(ax - nx, ay - ny, z)]; }
  _roads(c, P) {
    const g = this.g, V = this.vis;
    for (const e of g.edges.values()) {
      const a = g.nodes.get(e.from), b = g.nodes.get(e.to), L = Math.min(this.litOf(a.district), this.litOf(b.district)), blocked = V.blocked.has(e.id), dim = V.dimmed.has(e.id);
      const sw = this._quad(c, P, a.x, a.y, b.x, b.y, 1.08, .02), as = this._quad(c, P, a.x, a.y, b.x, b.y, .8, .05);
      const A = P.p(a.x, a.y, 0), B = P.p(b.x, b.y, 0);
      const sg = c.createLinearGradient(...mid(sw[0], sw[3]), ...mid(sw[1], sw[2])); sg.addColorStop(0, hsl(222, 25, 30 + 22 * L)); sg.addColorStop(.5, hsl(222, 25, 44 + 20 * L)); sg.addColorStop(1, hsl(222, 25, 30 + 22 * L)); c.fillStyle = sg; poly(c, sw); c.fill();
      // asphalt: cross-road gradient fakes a rounded, lit tube
      const ag = c.createLinearGradient(...mid(as[0], as[3]), ...mid(as[1], as[2])); const al = 14 + 12 * L; ag.addColorStop(0, hsl(228, 30, al * .8)); ag.addColorStop(.35, hsl(228, 28, al * 1.5)); ag.addColorStop(.5, hsl(228, 26, al * 1.7)); ag.addColorStop(.65, hsl(228, 28, al * 1.5)); ag.addColorStop(1, hsl(228, 30, al * .8)); c.fillStyle = ag; poly(c, as); c.fill();
      c.save(); c.setLineDash([P.k * .28, P.k * .26]); c.strokeStyle = `rgba(255,224,150,${blocked ? .2 : .25 + .35 * L})`; c.lineWidth = Math.max(1, P.k * .05); c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke(); c.restore();
      if (dim) { c.fillStyle = 'rgba(10,14,40,.55)'; poly(c, sw); c.fill(); }
      if (e.directed && !this.vis.hideArrows) this._arrows(c, P, a, b);
    }
    // highlight overlay (glowing ribbons)
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (const [id, st] of V.edges) { const e = g.edges.get(id); if (!e) continue; const a = g.nodes.get(e.from), b = g.nodes.get(e.to), A = P.p(a.x, a.y, .06), B = P.p(b.x, b.y, .06);
      const col = { path: [48, 100, 60], tree: [166, 90, 52], candidate: [38, 100, 58], selected: [320, 90, 62], active: [190, 100, 70], good: [140, 80, 55], bad: [0, 90, 60], rejected: [0, 40, 40] }[st] || [200, 60, 50];
      const pulse = st === 'candidate' ? .55 + .45 * Math.sin(this.time * 6) : 1; const wd = P.k * (st === 'path' ? .34 : .22);
      c.strokeStyle = hsl(col[0], col[1], col[2], .25 * pulse); c.lineWidth = wd * 2.2; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke();
      c.strokeStyle = hsl(col[0], col[1], col[2] + 14, .85 * pulse); c.lineWidth = wd * .8; if (st === 'rejected') c.setLineDash([6, 8]); c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke(); c.setLineDash([]);
      if (st === 'path' || st === 'active') { c.setLineDash([P.k * .25, P.k * .5]); c.lineDashOffset = -this.time * P.k * 1.2; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = wd * .35; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke(); c.setLineDash([]); } }
    if (this.hoverEdge) { const e = g.edges.get(this.hoverEdge), a = g.nodes.get(e.from), b = g.nodes.get(e.to), A = P.p(a.x, a.y, .06), B = P.p(b.x, b.y, .06); c.strokeStyle = 'rgba(255,255,255,.45)'; c.lineWidth = P.k * .5; c.beginPath(); c.moveTo(...A); c.lineTo(...B); c.stroke(); }
    c.restore();
  }
  _arrows(c, P, a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), ux = dx / l, uy = dy / l, nx = -uy, ny = ux;
    for (const t of [.38, .62]) { const x = a.x + dx * t, y = a.y + dy * t; const tri = [P.p(x + ux * .26, y + uy * .26, .08), P.p(x - ux * .12 + nx * .2, y - uy * .12 + ny * .2, .08), P.p(x - ux * .12 - nx * .2, y - uy * .12 - ny * .2, .08)];
      const g = c.createLinearGradient(...tri[1], ...tri[0]); g.addColorStop(0, 'rgba(255,170,60,.9)'); g.addColorStop(1, 'rgba(255,240,170,1)'); c.fillStyle = g; poly(c, tri); c.fill(); }
  }
  _groundFx(c, P) {
    const V = this.vis; c.save(); c.globalCompositeOperation = 'lighter';
    for (const n of this.g.nodes.values()) {
      const L = this.litOf(n.district), cl = this.g.nodes.get(n.id); let state = null;
      if (V.current === n.id) state = [48, 100, 70]; else if (V.goal === n.id) state = [330, 90, 62]; else if (V.start === n.id) state = [140, 80, 56]; else if (V.visited.has(n.id)) state = [166, 85, 52]; else if (V.frontier.has(n.id)) state = [38, 100, 58]; else if (V.candidates.has(n.id)) state = [38, 100, 62]; else if (V.selected.has(n.id)) state = [300, 90, 66];
      if (V.good.has(n.id)) state = [140, 90, 58]; if (V.bad.has(n.id)) state = [0, 90, 60];
      const hov = this.hoverNode === n.id || this.kbNode === n.id; const R = (1.0 + (hov ? .12 : 0)) * P.k; const o = P.p(n.x, n.y, .04);
      c.save(); c.translate(o[0], o[1]); c.scale(1, P.tilt);
      const pulse = V.candidates.has(n.id) ? .6 + .4 * Math.sin(this.time * 6) : 1;
      const base = c.createRadialGradient(0, 0, R * .15, 0, 0, R); const dc = n.district ? this.map.districts.find(d => d.id === n.district).color : [255, 255, 255]; base.addColorStop(0, `rgba(${dc},${.10 + .20 * L})`); base.addColorStop(1, `rgba(${dc},0)`); c.fillStyle = base; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
      if (state || hov) { const s = state || [200, 80, 70]; const rg = c.createRadialGradient(0, 0, R * .3, 0, 0, R * 1.35); rg.addColorStop(0, hsl(s[0], s[1], s[2], .12 * pulse)); rg.addColorStop(.7, hsl(s[0], s[1], s[2], .55 * pulse)); rg.addColorStop(1, hsl(s[0], s[1], s[2], 0)); c.fillStyle = rg; c.beginPath(); c.arc(0, 0, R * 1.35, 0, TAU); c.fill(); c.strokeStyle = hsl(s[0], s[1], s[2] + 14, .9 * pulse); c.lineWidth = 2.4 * this.dpr / P.tilt * .6; c.beginPath(); c.arc(0, 0, R * .92, 0, TAU); c.stroke(); }
      c.restore();
      if (V.current === n.id || V.goal === n.id) { const t = P.p(n.x, n.y, 4.2), b = P.p(n.x, n.y, 0), col = V.current === n.id ? [48, 100, 70] : [330, 90, 62]; const g = c.createLinearGradient(0, b[1], 0, t[1]); g.addColorStop(0, hsl(col[0], col[1], col[2], .5)); g.addColorStop(1, hsl(col[0], col[1], col[2], 0)); c.fillStyle = g; c.beginPath(); c.moveTo(b[0] - P.k * .35, b[1]); c.lineTo(t[0] - P.k * .16, t[1]); c.lineTo(t[0] + P.k * .16, t[1]); c.lineTo(b[0] + P.k * .35, b[1]); c.closePath(); c.fill(); }
    }
    for (const r of this.ripples) { const n = r.t / 1.2, o = P.p(r.x, r.y, .05); c.save(); c.translate(o[0], o[1]); c.scale(1, P.tilt); c.strokeStyle = hsl(r.c[0], r.c[1], r.c[2], (1 - n) * .8); c.lineWidth = 3 * this.dpr * (1 - n); c.beginPath(); c.arc(0, 0, P.k * (.6 + n * 2.6), 0, TAU); c.stroke(); c.restore(); }
    c.restore();
  }
  _barrier(c, P, e, a, b) {
    const h = Math.atan2(b.y - a.y, b.x - a.x), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; const nx = -Math.sin(h), ny = Math.cos(h);
    shadow(c, P, mx, my, .9, .3, .3);
    for (const s of [-.28, 0, .28]) box(c, P, mx + nx * s, my + ny * s, .18, .5, .34, [s === 0 ? 10 : 2, 85, 56], { rot: h, stripe: '#fff', lit: 1 });
    for (const s of [-.62, .62]) { const cx = mx + nx * s, cy = my + ny * s; pyramid(c, P, cx, cy, .22, .22, 0, .38, [24, 95, 56], { lit: 1 }); }
    const t = P.p(mx, my, 1.0); c.fillStyle = 'rgba(30,6,10,.85)'; c.beginPath(); c.arc(t[0], t[1], P.k * .2, 0, TAU); c.fill(); c.strokeStyle = '#ff5a5a'; c.lineWidth = P.k * .06; c.beginPath(); c.arc(t[0], t[1], P.k * .14, 0, TAU); c.moveTo(t[0] - P.k * .1, t[1] + P.k * .1); c.lineTo(t[0] + P.k * .1, t[1] - P.k * .1); c.stroke();
  }
  _vehicle(c, P, x, y, h, kind, hue, L) {
    if (kind === 'pulse') { const p = P.p(x, y, .5); const g = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], P.k * .6); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(120,255,235,.9)'); g.addColorStop(1, 'rgba(46,230,200,0)'); c.fillStyle = g; c.beginPath(); c.arc(p[0], p[1], P.k * .6, 0, TAU); c.fill(); return; }
    shadow(c, P, x, y, .45, .3, .3);
    if (kind === 'bot') { box(c, P, x, y, .5, .5, .22, [210, 25, 70], { lit: 1, rot: h }); sphere(c, ...P.p(x, y, .5), P.k * .22, [175, 90, 55], { rim: 'rgba(255,255,255,.5)' }); const a = P.p(x, y, .95); c.strokeStyle = '#fff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(...P.p(x, y, .7)); c.lineTo(...a); c.stroke(); const bl = Math.sin(this.time * 8) > 0; c.fillStyle = bl ? '#ff6b5e' : '#7a2c2c'; c.beginPath(); c.arc(a[0], a[1], 3 * this.dpr, 0, TAU); c.fill(); return; }
    if (kind === 'truck') { box(c, P, x, y, .78, .38, .26, [2, 80, 52], { lit: 1, rot: h, stripe: '#ffe08a' }); box(c, P, x + Math.cos(h) * .22, y + Math.sin(h) * .22, .3, .36, .2, [210, 50, 80], { lit: 1, rot: h, z0: .26, glass: true }); const b = P.p(x, y, .6); const f = Math.sin(this.time * 14) > 0; c.fillStyle = f ? 'rgba(255,60,60,.9)' : 'rgba(60,120,255,.9)'; c.beginPath(); c.arc(b[0], b[1], 3.2 * this.dpr, 0, TAU); c.fill(); return; }
    box(c, P, x, y, .5, .26, .16, [hue, 70, 56], { lit: Math.max(.45, L), rot: h }); box(c, P, x - Math.cos(h) * .02, y - Math.sin(h) * .02, .26, .22, .12, [200, 30, 82], { lit: L, rot: h, z0: .16, glass: true });
    const hd = P.p(x + Math.cos(h) * .3, y + Math.sin(h) * .3, .1); c.fillStyle = `rgba(255,236,170,${.4 + .6 * L})`; c.beginPath(); c.arc(hd[0], hd[1], Math.max(1.2, P.k * .045), 0, TAU); c.fill();
  }
  _filler(c, P, it) {
    const L = this.litOf(it.district), dc = this.map.districts.find(d => d.id === it.district);
    if (it.t === 'tower') { shadow(c, P, it.x, it.y, it.w, it.d); box(c, P, it.x, it.y, it.w, it.d, it.h, [it.hue, it.sat, it.l], { lit: L, windows: .5 + .5 * L, seed: it.seed, glass: it.district === 'downtown' }); }
    else if (it.t === 'home') { shadow(c, P, it.x, it.y, it.w, it.d); box(c, P, it.x, it.y, it.w, it.d, it.h, [it.hue, it.sat, it.l], { lit: L, windows: .7, seed: it.seed }); pyramid(c, P, it.x, it.y, it.w + .12, it.d + .12, it.h, .5, [(it.hue + 12) % 360, it.sat + 8, 50], { lit: L }); }
    else if (it.t === 'tank') { shadow(c, P, it.r * 2, it.r * 2, 1); cylinder(c, P, it.x, it.y, it.r, it.h, [it.hue, it.sat, it.l], { lit: L }); }
    else if (it.t === 'tree') { shadow(c, P, it.x, it.y, .6, .6, .25); tree(c, P, it.x, it.y, it.sc, it.hue ?? 128, L, Math.sin(this.time * 1.6 + it.seed)); }
    else if (it.t === 'lamp') lamp(c, P, it.x, it.y, L);
    else if (it.t === 'crystal') { const b = P.p(it.x, it.y, 0), t = P.p(it.x, it.y, it.h + .4 * Math.sin(this.time * 2 + it.seed)); const g = c.createLinearGradient(b[0], b[1], t[0], t[1]); g.addColorStop(0, 'rgba(46,230,200,.2)'); g.addColorStop(1, `rgba(200,255,250,${.5 + .5 * L})`); c.fillStyle = g; c.beginPath(); c.moveTo(b[0] - P.k * .22, b[1]); c.lineTo(t[0], t[1]); c.lineTo(b[0] + P.k * .22, b[1]); c.lineTo(b[0], b[1] + P.k * .08); c.closePath(); c.fill(); }
  }
  _landmark(c, P, n) {
    const L = this.litOf(n.district), x = n.x, y = n.y, t = this.time, hov = this.hoverNode === n.id ? 1 : 0; const lift = hov * .12;
    const K = n.kind; shadow(c, P, x, y, 2, 1.7, .4);
    const B = (w, d, h, col, o = {}) => box(c, P, x, y, w, d, h, col, { lit: L, ...o });
    if (K === 'hall') { B(2, 1.5, 1.1, [215, 30, 74], { windows: .7, seed: 3 }); box(c, P, x, y, 1.2, 1, .4, [215, 35, 80], { lit: L, z0: 1.1 }); cylinder(c, P, x, y, .42, .35, [212, 30, 82], { lit: L, z0: 1.5 }); sphere(c, ...P.p(x, y, 2.2), P.k * .46, [350, 75, 56], { lit: L, rim: 'rgba(255,255,255,.4)' }); }
    else if (K === 'library') { B(2.1, 1.4, 1.1, [30, 45, 72], { windows: .6, seed: 5 }); pyramid(c, P, x, y, 2.2, 1.5, 1.1, .7, [12, 50, 46], { lit: L }); }
    else if (K === 'fire') { B(1.8, 1.4, .9, [2, 78, 54], { windows: .4, seed: 8, stripe: '#ffd24d' }); box(c, P, x + .6, y - .35, .5, .5, 2.0, [2, 70, 48], { lit: L }); const f = P.p(x + .6, y - .35, 2.15); c.fillStyle = `rgba(255,${160 + 60 * Math.sin(t * 9) | 0},60,${.5 + .5 * L})`; c.beginPath(); c.arc(f[0], f[1], P.k * .13, 0, TAU); c.fill(); }
    else if (K === 'hospital') { B(2, 1.5, 1.5, [200, 20, 90], { windows: .8, seed: 11, glass: true }); const r = P.p(x, y, 1.52); c.fillStyle = '#ff4a5e'; const w = P.k * .12, l = P.k * .42; c.fillRect(r[0] - l / 2, r[1] - w / 2, l, w); c.fillRect(r[0] - w / 2, r[1] - l / 2, w, l); }
    else if (K === 'school') { B(2.2, 1.1, .8, [38, 70, 66], { windows: .8, seed: 13 }); box(c, P, x, y, 1, .9, .5, [40, 60, 72], { lit: L, z0: .8 }); pyramid(c, P, x, y, 1.1, 1, 1.3, .45, [8, 60, 50], { lit: L }); const f = P.p(x + .9, y + .5, 1.8); c.fillStyle = '#ff6b5e'; c.fillRect(f[0], f[1] - P.k * .3, P.k * .22 + Math.sin(t * 4) * 2, P.k * .13); c.fillStyle = '#ccd'; c.fillRect(f[0] - 1, f[1] - P.k * .3, 2, P.k * .5); }
    else if (K === 'shop') { B(1.5, 1.2, .8, [345, 55, 74], { windows: .7, seed: 17, stripe: '#fff3c4' }); pyramid(c, P, x, y, 1.6, 1.3, .8, .35, [20, 60, 52], { lit: L }); }
    else if (K === 'house') { B(1.3, 1.1, .8, [28, 60, 74], { windows: .8, seed: 19 }); pyramid(c, P, x, y, 1.5, 1.3, .8, .7, [8, 65, 48], { lit: L }); }
    else if (K === 'warehouse') { B(2.3, 1.5, .9, [215, 14, 62], { windows: .2, seed: 23, stripe: '#ffcc33' }); box(c, P, x, y, 2.3, 1.5, .12, [215, 14, 50], { lit: L, z0: .9 }); }
    else if (K === 'factory') { B(2, 1.4, 1.1, [20, 25, 58], { windows: .5, seed: 29 }); cylinder(c, P, x - .5, y + .3, .18, 2.0, [10, 40, 52], { lit: L, z0: 0 }); cylinder(c, P, x + .1, y + .4, .15, 1.7, [10, 40, 52], { lit: L }); if (!this.reduced && Math.random() < .08 && L > .5) this.particles.push({ x: x - .5, y: y + .3, z: 2.1, vx: .15, vy: -.1, vz: .5, life: 1.4, hue: 220, s: 6, l: 70, size: 5 + Math.random() * 4, smoke: true }); }
    else if (K === 'silo') { cylinder(c, P, x - .35, y, .5, 1.6, [150, 40, 52], { lit: L }); cylinder(c, P, x + .45, y + .2, .4, 1.2, [150, 35, 46], { lit: L }); const r = P.p(x - .35, y, 1.7); c.strokeStyle = `rgba(120,255,160,${.5 + .5 * Math.sin(t * 3)})`; c.lineWidth = 2; c.beginPath(); c.ellipse(r[0], r[1], P.k * .3, P.k * .3 * P.tilt, 0, 0, TAU); c.stroke(); }
    else if (K === 'pond') { const o = P.p(x, y, .02); c.save(); c.translate(o[0], o[1]); c.scale(1, P.tilt); const g = c.createRadialGradient(-P.k * .2, -P.k * .2, 0, 0, 0, P.k * 1.1); g.addColorStop(0, hsl(188, 85, 68)); g.addColorStop(1, hsl(205, 75, 32)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, P.k * 1.05, 0, TAU); c.fill(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; for (let i = 0; i < 2; i++) { c.beginPath(); c.arc(Math.sin(t + i) * 3, 0, P.k * (.35 + .2 * ((t * .5 + i * .5) % 1)), 0, TAU); c.stroke(); } c.restore(); sphere(c, ...P.p(x + .25 * Math.sin(t * .7), y + .15, .2), P.k * .13, [48, 95, 60], { lit: L }); tree(c, P, x - .9, y - .6, .9, 126, L); tree(c, P, x + .9, y + .5, .8, 140, L); }
    else if (K === 'park') { tree(c, P, x - .7, y - .5, 1.1, 120, L, Math.sin(t + 1)); tree(c, P, x + .6, y - .6, 1.0, 138, L, Math.sin(t + 2)); tree(c, P, x, y + .7, 1.2, 110, L, Math.sin(t)); cylinder(c, P, x, y - .05, .28, .22, [200, 30, 70], { lit: L }); const w = P.p(x, y - .05, .5 + .25 * Math.sin(t * 3)); sphere(c, w[0], w[1], P.k * .1, [190, 80, 75], { lit: 1 }); }
    else if (K === 'tree') { tree(c, P, x, y, 2.3, 130, L, Math.sin(t * 1.2)); box(c, P, x, y, .55, .55, .4, [28, 50, 56], { lit: L, z0: 1.2 }); pyramid(c, P, x, y, .7, .7, 1.6, .3, [10, 60, 44], { lit: L }); }
    else if (K === 'station') { B(2.4, 1.3, .9, [270, 30, 70], { windows: .7, seed: 31, glass: true }); box(c, P, x + .7, y, .45, .45, 1.8, [270, 28, 62], { lit: L }); const f = P.p(x + .7, y, 1.5); sphere(c, f[0], f[1] - P.k * .3, P.k * .2, [48, 20, 92], { lit: 1, rim: '#445' }); }
    else if (K === 'bridge') { for (const s of [-.9, .9]) box(c, P, x + s * .9, y, .3, .5, 1.1, [270, 22, 56], { lit: L }); box(c, P, x, y, 2.4, .8, .22, [270, 26, 66], { lit: L, z0: 1.1, stripe: '#ffd24d' }); }
    else if (K === 'dock') { box(c, P, x, y, 2, 1.1, .25, [28, 40, 48], { lit: L }); box(c, P, x + 1.0, y + .7, 1.2, .5, .35, [215, 60, 52], { lit: L, z0: -.1 + .06 * Math.sin(t * 1.5) }); box(c, P, x - .7, y - .3, .25, .25, 1.6, [48, 90, 55], { lit: L }); box(c, P, x - .1, y - .3, 1.3, .15, .15, [48, 90, 55], { lit: L, z0: 1.55 }); }
    else if (K === 'core') { cylinder(c, P, x, y, 1.0, .3, [175, 50, 40], { lit: 1 }); const h = 3.0 + .2 * Math.sin(t * 1.5); box(c, P, x, y, .9, .9, h, [175, 70, 56], { lit: 1, z0: .3, glass: true, windows: .9, seed: 41, glow: 'rgba(46,230,200,' }); const o = P.p(x, y, 2.6); c.strokeStyle = `rgba(130,255,235,${.4 + .6 * L})`; c.lineWidth = 2.2 * this.dpr; c.beginPath(); c.ellipse(o[0], o[1], P.k * (1.0 + .1 * Math.sin(t * 2)), P.k * .5 * P.tilt, t * .8, 0, TAU); c.stroke(); sphere(c, ...P.p(x, y, 3.6 + .15 * Math.sin(t * 3)), P.k * .3, [175, 95, 62], { lit: 1, rim: 'rgba(255,255,255,.6)' }); }
    else if (K === 'power') { cylinder(c, P, x, y, .55, 1.6, [200, 40, 52], { lit: 1 }); const g = P.p(x, y, 1.8); const gg = c.createRadialGradient(g[0], g[1], 0, g[0], g[1], P.k * (.8 + .2 * Math.sin(t * 4))); gg.addColorStop(0, 'rgba(255,255,160,.95)'); gg.addColorStop(.4, 'rgba(120,255,235,.55)'); gg.addColorStop(1, 'rgba(46,230,200,0)'); c.fillStyle = gg; c.beginPath(); c.arc(g[0], g[1], P.k, 0, TAU); c.fill(); }
  }
  _particles(c, P) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (const p of this.particles) { const s = P.p(p.x, p.y, p.z); if (p.smoke) { c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgba(190,200,220,${.18 * p.life})`; c.beginPath(); c.arc(s[0], s[1], p.size * this.dpr * (2 - p.life), 0, TAU); c.fill(); c.globalCompositeOperation = 'lighter'; continue; }
      if (p.conf) { c.globalCompositeOperation = 'source-over'; c.fillStyle = hsl(p.hue, p.s, p.l, Math.min(1, p.life)); c.save(); c.translate(s[0], s[1]); c.rotate(p.x * 3); c.fillRect(-p.size, -p.size * .5, p.size * 2, p.size); c.restore(); c.globalCompositeOperation = 'lighter'; continue; }
      c.fillStyle = hsl(p.hue, p.s, p.l, Math.min(1, p.life)); c.beginPath(); c.arc(s[0], s[1], p.size * this.dpr * .6 * p.life, 0, TAU); c.fill(); }
    for (const w of this.walkers) if (w.trail.length > 1 && (w.kind === 'bot' || w.kind === 'pulse' || w.kind === 'truck')) { c.strokeStyle = 'rgba(120,255,235,.6)'; c.lineWidth = P.k * .12; c.lineCap = 'round'; c.beginPath(); w.trail.forEach(([x, y], i) => { const s = P.p(x, y, .3); i ? c.lineTo(...s) : c.moveTo(...s); }); c.stroke(); }
    c.restore();
  }
  _pins(c, P) {
    const V = this.vis, dpr = this.dpr; const list = [...this.g.nodes.values()].map(n => ({ n, d: P.depth(n.x, n.y) })).sort((a, b) => a.d - b.d);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const { n } of list) {
      c.globalAlpha = V.dimNodes?.has(n.id) ? .28 : 1;
      const hov = this.hoverNode === n.id, kb = this.kbNode === n.id, sel = this.selectedNode === n.id; const bob = (hov || kb ? .18 : 0) + (V.current === n.id ? .12 * Math.sin(this.time * 6) : 0);
      const top = P.p(n.x, n.y, (PIN_H[n.kind] ?? 1.5) + .55 + bob), base = P.p(n.x, n.y, (PIN_H[n.kind] ?? 1.5) + .1 + bob); const r = Math.max(10 * dpr, P.k * .4) * (hov ? 1.12 : 1);
      const L = this.litOf(n.district); let col = this.map.districts.find(d => d.id === n.district).color; let rim = 'rgba(255,255,255,.6)';
      if (V.current === n.id) { col = [255, 240, 150]; rim = '#fff'; } else if (V.goal === n.id) col = [255, 90, 160]; else if (V.start === n.id) col = [60, 225, 130]; else if (V.visited.has(n.id)) col = [46, 230, 200]; else if (V.frontier.has(n.id)) col = [255, 190, 70]; else if (V.candidates.has(n.id)) col = [255, 200, 80]; else if (V.selected.has(n.id)) col = [220, 120, 255];
      if (V.good.has(n.id)) col = [90, 230, 120]; if (V.bad.has(n.id)) col = [255, 80, 80];
      const hsl0 = rgbH(col); c.strokeStyle = `rgba(255,255,255,.35)`; c.lineWidth = 1.5 * dpr; c.beginPath(); c.moveTo(...P.p(n.x, n.y, (PIN_H[n.kind] ?? 1.5) * .5)); c.lineTo(...base); c.stroke();
      if (V.candidates.has(n.id)) { const pr = r * (1.45 + .25 * Math.sin(this.time * 6)); const gg = c.createRadialGradient(top[0], top[1], r * .6, top[0], top[1], pr); gg.addColorStop(0, 'rgba(255,200,80,.55)'); gg.addColorStop(1, 'rgba(255,200,80,0)'); c.fillStyle = gg; c.beginPath(); c.arc(top[0], top[1], pr, 0, TAU); c.fill(); }
      sphere(c, top[0], top[1], r, hsl0, { lit: Math.max(.55, L), rim: kb || sel ? '#fff' : rim, rimW: (kb || sel ? 3 : 1.5) * dpr });
      const ord = V.order.get(n.id); c.fillStyle = 'rgba(10,16,40,.9)'; c.font = `800 ${Math.round(r * (ord != null ? 1.0 : 1.05))}px system-ui, "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      c.fillText(ord != null ? String(ord) : ICON[n.kind] || '•', top[0], top[1] + 1 * dpr);
      if (this.labelsOn || hov || kb) {
        const fs = Math.round(Math.max(10.5 * dpr, P.k * .36)); c.font = `700 ${fs}px "Avenir Next", "Trebuchet MS", system-ui, sans-serif`; const txt = n.name, w = c.measureText(txt).width + 12 * dpr, h = fs + 7 * dpr, ly = base[1] + r * 1.2 + h * .35 + 4 * dpr;
        const bg = c.createLinearGradient(0, ly - h / 2, 0, ly + h / 2); bg.addColorStop(0, 'rgba(36,44,92,.92)'); bg.addColorStop(1, 'rgba(14,18,48,.92)'); c.fillStyle = bg; rr(c, top[0] - w / 2, ly - h / 2, w, h, h / 2); c.fill(); c.strokeStyle = `rgba(${col},.55)`; c.lineWidth = 1.2 * dpr; c.stroke(); c.fillStyle = '#eef2ff'; c.fillText(txt, top[0], ly + 1 * dpr);
        const lab = V.labels.get(n.id); if (lab != null) { const t = String(lab), tw = c.measureText(t).width + 10 * dpr, ty = top[1] - r * 1.55; c.fillStyle = 'rgba(255,214,102,.95)'; rr(c, top[0] - tw / 2, ty - h / 2, tw, h, h / 2); c.fill(); c.fillStyle = '#2a1d00'; c.fillText(t, top[0], ty + 1 * dpr); }
      }
    }
    c.globalAlpha = 1;
    if (V.showWeights) for (const e of this.g.edges.values()) { if (V.dimmed.has(e.id)) continue; const a = this.g.nodes.get(e.from), b = this.g.nodes.get(e.to), m = P.p((a.x + b.x) / 2, (a.y + b.y) / 2, .35); const st = V.edges.get(e.id); const fs = Math.round(Math.max(10 * dpr, P.k * .33)); const r = fs * .85;
      const g = c.createRadialGradient(m[0] - r * .3, m[1] - r * .3, 0, m[0], m[1], r); const hot = st === 'path' || st === 'tree' || st === 'candidate'; g.addColorStop(0, hot ? '#fff3b0' : '#fffaf0'); g.addColorStop(1, hot ? '#ffb02e' : '#cdd6f6'); c.fillStyle = g; c.beginPath(); c.arc(m[0], m[1], r, 0, TAU); c.fill(); c.strokeStyle = 'rgba(20,26,60,.6)'; c.lineWidth = 1.3 * dpr; c.stroke(); c.fillStyle = '#1b2250'; c.font = `800 ${fs}px system-ui, sans-serif`; c.fillText(String(e.weight), m[0], m[1] + 1 * dpr); }
  }
  _districtNames(c, P) {
    c.textAlign = 'center'; c.font = `800 ${Math.round(Math.max(11 * this.dpr, P.k * .42))}px "Avenir Next","Trebuchet MS",system-ui,sans-serif`; c.textBaseline = 'middle';
    for (const d of this.map.districts) { const [x0, y0, x1, y1] = d.rect; const p = P.p((x0 + x1) / 2, y1 - .15, 0); const L = this.litOf(d.id); c.fillStyle = `hsla(${d.color[0]},80%,${70 + 10 * L}%,${.1 + .2 * L})`; c.fillText(d.name.toUpperCase().split('').join(' '), p[0], p[1]); }
  }
}
const rgbH = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s * 100, l * 100]; };
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
