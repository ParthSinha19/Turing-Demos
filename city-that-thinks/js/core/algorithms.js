// Reference graph algorithms. Pure functions: each returns a step-by-step trace that
// the UI replays. Nothing here touches the DOM or the renderer.
const ro = cfg => ({ blocked: cfg.blocked || new Set(), twoWay: cfg.twoWay !== false });
const uniq = a => { const s = new Set(); return a.filter(x => (s.has(x) ? false : (s.add(x), true))); };

export function pathFromParent(parent, start, goal) {
  if (goal == null) return null;
  if (goal !== start && !parent.has(goal)) return null;
  const p = [goal]; let c = goal, guard = 0;
  while (c !== start && guard++ < 500) { c = parent.get(c); if (c == null) return null; p.push(c); }
  return p.reverse();
}
export function pathCost(g, path) {
  let t = 0; for (let i = 0; i + 1 < path.length; i++) { const e = g.edgeBetween(path[i], path[i + 1]); if (!e) return Infinity; t += e.weight; } return t;
}
export function pathValid(g, path, cfg) {
  if (!path || !path.length) return false;
  for (let i = 0; i + 1 < path.length; i++) if (!g.roads(path[i], ro(cfg)).some(r => r.to === path[i + 1])) return false;
  return true;
}
const walkTo = (parent, prev, p, node) => {
  if (prev == null) return [node];
  const chain = []; let c = prev; while (c != null) { chain.push(c); if (c === p) break; c = parent.get(c); }
  return chain[chain.length - 1] === p ? [...chain, node] : [prev, node];
};

export function bfs(g, cfg) {
  const { start, goal } = cfg, opts = ro(cfg); const N = n => g.name(n);
  const queue = [start], seen = new Set([start]), parent = new Map(), steps = [], visited = [];
  let found = false;
  while (queue.length) {
    const before = [...queue]; const cur = queue.shift(); visited.push(cur);
    const added = [];
    if (cur === goal) { steps.push({ node: cur, from: parent.get(cur) ?? null, frontierBefore: before, frontierAfter: [...queue], visited: [...visited], added, walk: parent.has(cur) ? [parent.get(cur), cur] : [cur], found: true, text: `Take ${N(cur)} from the front of the queue. It is the destination, so we stop. Found it!` }); found = true; break; }
    for (const r of g.roads(cur, opts)) if (!seen.has(r.to)) { seen.add(r.to); parent.set(r.to, cur); queue.push(r.to); added.push(r.to); }
    steps.push({ node: cur, from: parent.get(cur) ?? null, frontierBefore: before, frontierAfter: [...queue], visited: [...visited], added, walk: parent.has(cur) ? [parent.get(cur), cur] : [cur],
      text: `Take ${N(cur)} from the front of the queue. ` + (added.length ? `New neighbours: ${added.map(N).join(', ')}. They join the back of the queue.` : `No new neighbours.`) });
  }
  const path = found ? pathFromParent(parent, start, goal) : null;
  return { algo: 'bfs', steps, order: visited, parent, found, path, markOrder: [...seen] };
}

export function dfs(g, cfg) {
  const { start, goal } = cfg, opts = ro(cfg); const N = n => g.name(n);
  const stack = [start], parent = new Map(), visited = [], vset = new Set(), steps = []; let prev = null, found = false;
  while (stack.length) {
    const cur = stack.pop(); if (vset.has(cur)) continue;
    const before = uniq([...stack, cur].reverse().filter(n => !vset.has(n)));
    vset.add(cur); visited.push(cur);
    const p = parent.get(cur) ?? null; const walk = walkTo(parent, prev, p, cur); const back = Math.max(0, walk.length - 2);
    const added = [];
    if (cur === goal) { steps.push({ node: cur, from: p, frontierBefore: before, frontierAfter: [], visited: [...visited], added, walk, backtrack: back, found: true, text: `Take ${N(cur)} from the top of the stack. That is where we were heading. Found it!` }); found = true; break; }
    for (const r of g.roads(cur, opts)) if (!vset.has(r.to)) { parent.set(r.to, cur); stack.push(r.to); added.push(r.to); }
    const after = uniq([...stack].reverse().filter(n => !vset.has(n)));
    steps.push({ node: cur, from: p, frontierBefore: before, frontierAfter: after, visited: [...visited], added, walk, backtrack: back,
      text: `Take ${N(cur)} from the top of the stack. ` + (back ? `The robot backtracked ${back} step${back > 1 ? 's' : ''} first. ` : '') + (added.length ? `Push ${added.map(N).join(', ')}. The last one pushed is explored first.` : `Dead end! Nothing new here, so we backtrack.`) });
    prev = cur;
  }
  const path = found ? pathFromParent(parent, start, goal) : null;
  return { algo: 'dfs', steps, order: visited, parent, found, path };
}

function bestFirst(g, cfg, useH) {
  const { start, goal } = cfg, opts = ro(cfg); const N = n => g.name(n);
  const dist = new Map([[start, 0]]), parent = new Map(), done = new Set(), steps = [], order = []; let found = false; const picks = (cfg.picks || []);
  const key = n => dist.get(n) + (useH && goal ? g.h(n, goal) : 0);
  const open = () => [...dist.keys()].filter(n => !done.has(n)).sort((a, b) => key(a) - key(b) || (useH ? g.h(a, goal) - g.h(b, goal) : 0) || g.idx(a) - g.idx(b));
  while (true) {
    const fr = open(); if (!fr.length) break;
    const pk = picks[steps.length]; const cur = pk && fr.includes(pk) && key(pk) === key(fr[0]) ? pk : fr[0]; done.add(cur); order.push(cur);
    const info = fr.map(n => ({ node: n, g: dist.get(n), h: useH && goal ? g.h(n, goal) : 0, f: key(n) }));
    if (cur === goal) { steps.push({ node: cur, from: parent.get(cur) ?? null, frontierBefore: fr, frontierInfo: info, frontierAfter: open(), visited: [...order], relaxed: [], dist: new Map(dist), walk: parent.has(cur) ? [parent.get(cur), cur] : [cur], found: true, text: `${N(cur)} is the cheapest place left to explore, and it is the destination. Cost: ${dist.get(cur)}. Done!` }); found = true; break; }
    const relaxed = [];
    for (const r of g.roads(cur, opts)) {
      if (done.has(r.to)) continue; const nd = dist.get(cur) + r.weight;
      if (!dist.has(r.to) || nd < dist.get(r.to)) { relaxed.push({ node: r.to, old: dist.get(r.to) ?? Infinity, new: nd }); dist.set(r.to, nd); parent.set(r.to, cur); }
    }
    steps.push({ node: cur, from: parent.get(cur) ?? null, frontierBefore: fr, frontierInfo: info, frontierAfter: open(), visited: [...order], relaxed, dist: new Map(dist), walk: parent.has(cur) ? [parent.get(cur), cur] : [cur],
      text: `${N(cur)} has the lowest ${useH ? 'distance + guess' : 'distance'} (${useH ? key(cur).toFixed(1) : dist.get(cur)}). ` + (relaxed.length ? `Updated: ${relaxed.map(x => `${N(x.node)} → ${x.new}`).join(', ')}.` : 'No shorter routes found from here.') });
  }
  const path = found ? pathFromParent(parent, start, goal) : null;
  return { algo: useH ? 'astar' : 'dijkstra', steps, order, parent, dist, found, path, cost: found ? dist.get(goal) : null };
}
export const dijkstra = (g, cfg) => bestFirst(g, cfg, false);
export const astar = (g, cfg) => bestFirst(g, cfg, true);

/** Prim: grow a tree from start, always adding the cheapest road leaving the tree. */
export function prim(g, cfg) {
  const { start } = cfg; const blocked = cfg.blocked || new Set(); const N = n => g.name(n);
  const inT = new Set([start]), steps = [], chosen = []; let total = 0;
  const edges = [...g.edges.values()].filter(e => !blocked.has(e.id));
  const eidx = new Map(edges.map((e, i) => [e.id, i]));
  while (true) {
    const cand = edges.filter(e => inT.has(e.from) !== inT.has(e.to)).sort((a, b) => a.weight - b.weight || eidx.get(a.id) - eidx.get(b.id));
    if (!cand.length) break;
    const pk = (cfg.picks || [])[steps.length]; const e = pk && cand.find(c => c.id === pk && c.weight === cand[0].weight) || cand[0], node = inT.has(e.from) ? e.to : e.from, from = inT.has(e.from) ? e.from : e.to;
    inT.add(node); chosen.push(e.id); total += e.weight;
    steps.push({ edge: e.id, node, from, candidates: cand.map(c => c.id), weight: e.weight, total, tree: [...inT], chosen: [...chosen], walk: [from, node],
      text: `Cheapest road leaving the connected group: ${N(from)} — ${N(node)} (cost ${e.weight}). Add it. Total cost so far: ${total}.` });
  }
  return { algo: 'prim', steps, total, chosen, size: inT.size };
}

/** Kruskal with optional repair-cost overrides. opts.cost(edge)->number, opts.preJoined:Set<edgeId> */
export function kruskal(g, cfg, opts = {}) {
  const blocked = cfg.blocked || new Set(); const N = n => g.name(n);
  const cost = opts.cost || (e => e.weight); const pre = opts.preJoined || new Set();
  const uf = new Map([...g.nodes.keys()].map(k => [k, k])); const find = x => { while (uf.get(x) !== x) { uf.set(x, uf.get(uf.get(x))); x = uf.get(x); } return x; };
  const all = [...g.edges.values()].filter(e => !blocked.has(e.id) || opts.includeBlocked);
  const eidx = new Map(all.map((e, i) => [e.id, i]));
  for (const e of all) if (pre.has(e.id)) uf.set(find(e.from), find(e.to));
  const list = all.filter(e => !pre.has(e.id)).sort((a, b) => cost(a) - cost(b) || eidx.get(a.id) - eidx.get(b.id));
  const steps = [], chosen = []; let total = 0;
  for (const e of list) {
    const a = find(e.from), b = find(e.to), accept = a !== b;
    if (accept) { uf.set(a, b); chosen.push(e.id); total += cost(e); }
    steps.push({ edge: e.id, node: null, accept, weight: cost(e), total, chosen: [...chosen], sorted: list.map(x => x.id), 
      text: accept ? `Road ${N(e.from)} — ${N(e.to)} (cost ${cost(e)}) joins two separate groups. Build it!` : `Road ${N(e.from)} — ${N(e.to)} (cost ${cost(e)}) would make a loop, because both ends are already connected. Skip it.` });
  }
  return { algo: 'kruskal', steps, total, chosen };
}

export function reachable(g, start, cfg) {
  const opts = ro(cfg), seen = new Set([start]), q = [start];
  while (q.length) { const c = q.shift(); for (const r of g.roads(c, opts)) if (!seen.has(r.to)) { seen.add(r.to); q.push(r.to); } }
  return seen;
}
export function components(g, cfg) {
  const opts = { ...ro(cfg), twoWay: true }, seen = new Set(), out = [];
  for (const id of g.nodes.keys()) { if (seen.has(id)) continue; const comp = [...reachable(g, id, { ...cfg, twoWay: true })]; comp.forEach(n => seen.add(n)); out.push(comp.sort((a, b) => g.idx(a) - g.idx(b))); }
  return out;
}
const connectedWithout = (g, a, b, blocked, skip) => { const bl = new Set(blocked); bl.add(skip); return reachable(g, a, { blocked: bl, twoWay: true }).has(b); };
/** Roads that lie on a loop (removing them keeps their ends connected). */
export function loopEdges(g, cfg) {
  const blocked = cfg.blocked || new Set(); const out = new Set();
  for (const e of g.edges.values()) if (!blocked.has(e.id) && connectedWithout(g, e.from, e.to, blocked, e.id)) out.add(e.id);
  return out;
}
export function hasLoop(g, cfg, from = null) {
  const le = loopEdges(g, cfg); if (!from) return le.size > 0;
  const comp = reachable(g, from, { ...cfg, twoWay: true });
  return [...le].some(id => comp.has(g.edges.get(id).from));
}
export function mstWeight(g, cfg) { return prim(g, cfg).total; }
export function bfsDistances(g, cfg) {
  const opts = ro(cfg), d = new Map([[cfg.start, 0]]), q = [cfg.start];
  while (q.length) { const c = q.shift(); for (const r of g.roads(c, opts)) if (!d.has(r.to)) { d.set(r.to, d.get(c) + 1); q.push(r.to); } }
  return d;
}
export const ALGOS = { bfs, dfs, dijkstra, astar, prim, kruskal };
