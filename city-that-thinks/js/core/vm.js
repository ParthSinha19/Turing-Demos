// Block virtual machine. Runs a block program against the real graph and records
// events for the visualiser. Independent of rendering.
import { pathFromParent } from './algorithms.js';

export function runProgram(g, program, cfg, limit = 6000) {
  const opts = { blocked: cfg.blocked || new Set(), twoWay: cfg.twoWay !== false };
  const S = { kind: null, items: [], visited: new Set(), order: [], parent: new Map(), dist: new Map(), current: cfg.start, n: null, w: null, found: false, loop: false, error: null, halt: false, steps: 0, events: [], funcs: {}, seq: 0, kindUsed: null };
  const N = id => g.name(id);
  const frontierView = () => {
    const it = [...S.items];
    if (S.kind === 'queue') return it.map(x => x.node);
    if (S.kind === 'stack') return it.reverse().map(x => x.node);
    return it.sort((a, b) => a.key - b.key || a.seq - b.seq).map(x => x.node);
  };
  const ev = (t, b, extra = {}) => S.events.push({ t, block: b?.id ?? null, frontier: S.kind ? frontierView() : [], ...extra });
  const fail = (b, msg) => { if (!S.error) { S.error = msg; ev('error', b, { msg }); } S.halt = true; };
  const who = (b, w) => w === 'start' ? cfg.start : w === 'current' ? S.current : (S.n == null ? (fail(b, 'The neighbour n only exists inside a "for each road" block. Put this block inside it.'), null) : S.n);
  const dist = id => S.dist.has(id) ? S.dist.get(id) : Infinity;
  const hKey = id => dist(id) + (S.kind === 'astar' && cfg.goal ? g.h(id, cfg.goal) : 0);
  const cond = (b) => {
    switch (b.p.cond) {
      case 'nNew': if (S.n == null) { fail(b, 'The neighbour n only exists inside a "for each road" block.'); return false; } return !S.visited.has(S.n);
      case 'curNew': return !S.visited.has(S.current);
      case 'goal': return cfg.goal != null && S.current === cfg.goal;
      case 'cheaperCur': if (S.n == null) { fail(b, 'The neighbour n only exists inside a "for each road" block.'); return false; }
        if (!isFinite(dist(S.current))) { fail(b, `The distance of ${N(S.current)} is not set. Did you set the start's distance to 0 first?`); return false; }
        return dist(S.current) + S.w < dist(S.n);
      case 'cheaperRoad': if (S.n == null) { fail(b, 'The neighbour n only exists inside a "for each road" block.'); return false; } return S.w < dist(S.n);
      case 'loop': if (S.n == null) { fail(b, 'The neighbour n only exists inside a "for each road" block.'); return false; } return S.visited.has(S.n) && S.n !== (S.parent.get(S.current) ?? null);
    }
    return false;
  };
  const run = (list) => { for (const b of list) { if (S.halt) return; step(b); } };
  const step = (b) => {
    if (++S.steps > limit) { fail(b, 'Your program ran for too long. Does a loop never end?'); return; }
    switch (b.type) {
      case 'define': S.funcs[b.p.name] = b; break;
      case 'call': { const f = S.funcs[b.p.name]; if (!f) fail(b, 'That function is not defined yet. Add a "define function" block first.'); else { ev('call', b); run(f.body); } break; }
      case 'makeFrontier': S.kind = b.p.kind; S.kindUsed = b.p.kind; S.items = []; ev('make', b, { kind: S.kind }); break;
      case 'add': { if (!S.kind) return fail(b, 'Make a frontier first. Where would we keep the places to explore?'); const id = who(b, b.p.who); if (id == null) return;
        S.items.push({ node: id, key: S.kind === 'pq' || S.kind === 'astar' ? hKey(id) : 0, seq: S.seq++ }); ev('add', b, { node: id }); break; }
      case 'take': { if (!S.kind) return fail(b, 'Make a frontier first.'); if (!S.items.length) return fail(b, 'The frontier is empty, so there is nothing to take.');
        let it; if (S.kind === 'queue') it = S.items.shift(); else if (S.kind === 'stack') it = S.items.pop();
        else { let bi = 0; S.items.forEach((x, i) => { const y = S.items[bi]; if (x.key < y.key || (x.key === y.key && x.seq < y.seq)) bi = i; }); it = S.items.splice(bi, 1)[0]; }
        S.current = it.node; S.n = null; ev('take', b, { node: it.node, from: S.parent.get(it.node) ?? null }); break; }
      case 'markVisited': { const id = who(b, b.p.who); if (id == null) return; if (!S.visited.has(id)) { S.visited.add(id); S.order.push(id); } ev('visit', b, { node: id, from: S.parent.get(id) ?? null }); break; }
      case 'setParent': if (S.n == null) return fail(b, 'There is no neighbour n here. Put this block inside "for each road".'); S.parent.set(S.n, S.current); ev('parent', b, { node: S.n, from: S.current }); break;
      case 'setDist': { const id = who(b, b.p.who); if (id == null) return; let v;
        if (b.p.val === 'zero') v = 0; else if (b.p.val === 'road') { if (S.w == null) return fail(b, 'Road length only exists inside "for each road".'); v = S.w; }
        else { if (S.w == null) return fail(b, 'Road length only exists inside "for each road".'); v = dist(S.current) + S.w; }
        S.dist.set(id, v); ev('dist', b, { node: id, value: v }); break; }
      case 'whileFrontier': { if (!S.kind) return fail(b, 'Make a frontier before the loop.'); while (S.items.length && !S.halt) { if (++S.steps > limit) return fail(b, 'Your program ran for too long. Does a loop never end?'); run(b.body); } break; }
      case 'forEachRoad': { const roads = g.roads(S.current, opts); const keepN = S.n, keepW = S.w;
        for (const r of roads) { if (S.halt) break; S.n = r.to; S.w = r.weight; ev('edge', b, { from: S.current, to: r.to }); run(b.body); }
        S.n = keepN; S.w = keepW; break; }
      case 'if': ev('if', b); if (cond(b) && !S.halt) run(b.body); break;
      case 'stop': if (b.p.kind === 'loop') { S.loop = true; ev('loop', b, { node: S.current }); } else { S.found = true; ev('found', b, { node: S.current }); } S.halt = true; break;
    }
  };
  // register functions first so call-before-define works
  const hoist = l => l.forEach(b => { if (b.type === 'define') S.funcs[b.p.name] = b; });
  hoist(program); run(program.filter(b => b.type !== 'define'));
  const found = S.found && cfg.goal != null && S.current === cfg.goal;
  const path = found ? pathFromParent(S.parent, cfg.start, cfg.goal) : null;
  return { events: S.events, order: S.order, visited: S.visited, parent: S.parent, dist: S.dist, found, stoppedFound: S.found, loop: S.loop, error: S.error, path, kind: S.kindUsed, steps: S.steps };
}
