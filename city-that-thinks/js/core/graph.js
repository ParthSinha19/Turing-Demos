// Graph engine: pure data + queries. No rendering, no DOM.
export class Graph {
  constructor() { this.nodes = new Map(); this.edges = new Map(); this.order = new Map(); this._between = new Map(); this.hScale = 1; }
  addNode(n) { this.order.set(n.id, this.nodes.size); this.nodes.set(n.id, { ...n }); }
  addEdge(e) {
    const directed = !!e.directed;
    const id = e.id || `${e.from}-${e.to}`;
    const edge = { id, from: e.from, to: e.to, weight: e.weight ?? 1, directed, via: e.via || null };
    this.edges.set(id, edge);
    this._between.set(`${e.from}|${e.to}`, edge);
    this._between.set(`${e.to}|${e.from}`, edge); // lookup works both ways; direction is enforced by roads()
    return edge;
  }
  idx(id) { return this.order.get(id); }
  name(id) { return this.nodes.get(id)?.name ?? id; }
  edgeBetween(a, b) { return this._between.get(`${a}|${b}`) || null; }
  /** Outgoing roads from `id`, sorted by neighbour order. opts: {blocked:Set<edgeId>, twoWay:bool} */
  roads(id, opts = {}) {
    const blocked = opts.blocked || new Set(); const out = [];
    for (const e of this.edges.values()) {
      if (blocked.has(e.id)) continue;
      if (e.from === id) out.push({ to: e.to, weight: e.weight, edge: e });
      else if (e.to === id && (!e.directed || opts.twoWay)) out.push({ to: e.from, weight: e.weight, edge: e });
      else if (e.from === id) { /* handled */ }
    }
    // directed edges and twoWay: also allow reverse when twoWay
    out.sort((a, b) => this.idx(a.to) - this.idx(b.to));
    return out;
  }
  neighbours(id, opts) { return this.roads(id, opts).map(r => r.to); }
  dist2(a, b) { const p = this.nodes.get(a), q = this.nodes.get(b); return Math.hypot(p.x - q.x, p.y - q.y); }
  computeHeuristicScale() {
    let m = Infinity;
    for (const e of this.edges.values()) { const d = this.dist2(e.from, e.to); if (d > 0) m = Math.min(m, e.weight / d); }
    this.hScale = isFinite(m) ? m : 1;
  }
  /** Admissible & consistent straight-line estimate. */
  h(a, b) { return this.hScale * this.dist2(a, b); }
}

export function buildGraph(def) {
  const g = new Graph();
  def.nodes.forEach(n => g.addNode(n));
  def.edges.forEach(e => g.addEdge(e));
  g.computeHeuristicScale();
  return g;
}

export function validateMap(def) {
  const errs = []; const ids = new Set(); const dist = new Set(def.districts.map(d => d.id));
  for (const n of def.nodes) {
    if (ids.has(n.id)) errs.push(`duplicate node ${n.id}`);
    ids.add(n.id);
    if (!dist.has(n.district)) errs.push(`node ${n.id}: unknown district ${n.district}`);
    if (typeof n.x !== 'number' || typeof n.y !== 'number') errs.push(`node ${n.id}: bad position`);
  }
  const seen = new Set();
  for (const e of def.edges) {
    if (!ids.has(e.from) || !ids.has(e.to)) errs.push(`edge ${e.from}-${e.to}: unknown node`);
    if (e.from === e.to) errs.push(`edge ${e.from}: self loop`);
    if (!(e.weight > 0)) errs.push(`edge ${e.from}-${e.to}: weight must be > 0`);
    const k = [e.from, e.to].sort().join('|'); if (seen.has(k)) errs.push(`duplicate road ${k}`); seen.add(k);
  }
  return errs;
}
