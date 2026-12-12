// Explorer-mode interactions: every task reads the same graph/level data as block mode.
import * as A from '../core/algorithms.js';
import { audio } from './audio.js';
import { fill } from '../levels/index.js';

const MIN_KEY = { bfs: null, dfs: null };
export const DS_KIND = { bfs: 'queue', dfs: 'stack', dijkstra: 'pq', astar: 'astar' };
export const DS_LABEL = { queue: 'Queue (front → back)', stack: 'Stack (top → bottom)', pq: 'Priority queue (cheapest first)', astar: 'Priority queue (distance + guess)' };

/** Put a trace snapshot (state after step i) onto the renderer. */
export function showTrace(G, tr, i, cfg) {
  const V = G.r.vis, g = G.g; V.visited = new Set(); V.frontier = new Set(); V.current = null; V.edges = new Map(); V.labels = new Map(); V.order = new Map();
  if (i >= 0) { const s = tr.steps[i];
    if (tr.algo === 'prim') { s.tree.forEach((n, k) => { V.visited.add(n); V.order.set(n, k + 1); }); s.chosen.forEach(id => V.edges.set(id, 'tree')); V.current = s.node; V.edges.set(s.edge, 'active'); }
    else if (tr.algo === 'kruskal') { for (let k = 0; k <= i; k++) if (!tr.steps[k].accept) V.edges.set(tr.steps[k].edge, 'rejected'); s.chosen.forEach(id => { V.edges.set(id, 'tree'); const e = g.edges.get(id); V.visited.add(e.from); V.visited.add(e.to); }); V.edges.set(s.edge, s.accept ? 'good' : 'bad'); }
    else { s.visited.forEach((n, k) => { V.visited.add(n); V.order.set(n, k + 1); }); s.frontierAfter.forEach(n => { if (!V.visited.has(n)) V.frontier.add(n); }); V.current = s.node;
      for (const n of V.visited) { const p = tr.parent.get(n); if (p != null && V.visited.has(p)) { const e = g.edgeBetween(p, n); if (e) V.edges.set(e.id, 'tree'); } }
      if (s.dist) for (const n of [...V.visited, ...V.frontier]) V.labels.set(n, s.dist.get(n));
      if (s.frontierInfo && tr.algo === 'astar') for (const f of s.frontierInfo) V.labels.set(f.node, `${f.g}+${f.h.toFixed(1)}`);
      if (s.found && tr.path) for (let k = 0; k + 1 < tr.path.length; k++) V.edges.set(g.edgeBetween(tr.path[k], tr.path[k + 1]).id, 'path'); }
  } else if (tr.algo === 'prim') { V.visited.add(cfg.start); V.order.set(cfg.start, 1); } else if (DS_KIND[tr.algo]) { V.frontier.add(cfg.start); }
  const kind = DS_KIND[tr.algo]; G.renderDS(kind, kind ? (i >= 0 ? tr.steps[i].frontierAfter : [cfg.start]) : [], tr, i);
}
export const stepDelay = (tr, i) => tr.algo === 'dfs' ? 650 + 350 * Math.max(0, (tr.steps[i].walk?.length || 2) - 2) : 900;
export function animateStep(G, tr, i) {
  const s = tr.steps[i]; if (!s.walk || s.walk.length < 2) return; audio.tick(); G.r.clearWalkers();
  G.r.spawnWalker(s.walk, tr.algo === 'dfs' ? 'bot' : 'pulse', { speed: tr.algo === 'dfs' ? 3.4 : 4.5 });
}

/* ---------- ask one step: candidates on the map + accessible buttons ---------- */
function minSet(tr, s) {
  if (tr.algo === 'dijkstra' || tr.algo === 'astar') { const m = Math.min(...s.frontierInfo.map(f => f.f)); return new Set(s.frontierInfo.filter(f => f.f === m).map(f => f.node)); }
  return new Set([s.node]);
}
function why(G, tr, s, picked) {
  const N = n => G.g.name(n);
  if (tr.algo === 'bfs') return `A queue gives back the place that has waited longest: ${N(s.node)}. ${N(picked)} joined the queue later.`;
  if (tr.algo === 'dfs') return `A stack gives back the most recently added place, the one on top: ${N(s.node)}.`;
  if (tr.algo === 'dijkstra') { const a = s.frontierInfo.find(f => f.node === s.node), b = s.frontierInfo.find(f => f.node === picked); return `Dijkstra picks the lowest total cost so far. ${N(s.node)} costs ${a.g}, but ${N(picked)} costs ${b.g}.`; }
  if (tr.algo === 'astar') { const a = s.frontierInfo.find(f => f.node === s.node), b = s.frontierInfo.find(f => f.node === picked); return `A* picks the lowest distance + guess. ${N(s.node)} scores ${a.f.toFixed(1)}, but ${N(picked)} scores ${b.f.toFixed(1)}.`; }
  return 'Not that one.';
}
/** Returns {then(cb)}-style promise. mode 'strict' (decide) or 'predict'. */
export function askStep(G, tr, i, opts = {}) {
  const g = G.g, s = tr.steps[i], N = n => g.name(n), V = G.r.vis; const q = G.$('#q'); let mistakes = 0;
  G.ask = { tr, s, i };
  return new Promise(resolve => {
    const done = (ok, extra) => { G.ask = null; V.candidates = new Set(); V.edges.forEach((v, k) => { if (v === 'candidate') V.edges.delete(k); }); G.task = null; q.innerHTML = ''; resolve({ firstTry: mistakes === 0, mistakes, extra }); };
    const wrong = (msg) => { mistakes++; audio.bad(); G.say(msg, 'bad'); if (opts.onWrong) opts.onWrong(); if (mistakes >= 3 && !q.querySelector('.reveal')) { const b = document.createElement('button'); b.className = 'btn small alt reveal'; b.textContent = 'Show me the answer'; b.onclick = () => { G.say(`The answer: ${tr.algo === 'kruskal' ? (s.accept ? 'build' : 'skip') : s.node ? N(s.node) : g.name(g.edges.get(s.edge).from)}. ${s.text}`, 'tip'); right(s.node ?? s.edge, true); }; q.append(b); } };
    const right = (pick, forced) => { audio.good(); if (s.node) { const n = g.nodes.get(s.node); G.r.burst(n.x, n.y, 1, [46, 230, 200], 16); } G.say(forced ? s.text : `Correct! ${s.text}`, 'good'); done(true, pick); };
    if (tr.algo === 'kruskal') {
      const e = g.edges.get(s.edge); G.r.vis.edges.set(s.edge, 'candidate');
      q.innerHTML = `<p class="q-text">Next cheapest road: <strong>${N(e.from)} — ${N(e.to)}</strong> (cost ${s.weight}). Build it or skip it?</p><div class="q-btns"></div>`;
      for (const [label, acc] of [['Build it', true], ['Skip it', false]]) { const b = document.createElement('button'); b.className = 'btn ' + (acc ? '' : 'alt'); b.textContent = label; b.onclick = () => { if (acc === s.accept) right(null); else wrong(acc ? 'Not quite. Both ends are already connected, so building it would make a loop.' : 'Not quite. This road joins two separate groups, so we need it.'); }; q.querySelector('.q-btns').append(b); }
      G.task = { onNode() {}, onEdge() {} }; return;
    }
    if (tr.algo === 'prim') {
      const cands = s.candidates, minW = Math.min(...cands.map(id => g.edges.get(id).weight)); cands.forEach(id => V.edges.set(id, 'candidate'));
      const pick = id => { if (!cands.includes(id)) return wrong('That road does not reach a new place. Pick one of the glowing roads.'); const w = g.edges.get(id).weight; if (w === minW) { if (id !== s.edge) tr.__swap = id; right(id); } else wrong(`That road costs ${w}, but the cheapest road that reaches a new place costs ${minW}.`); };
      q.innerHTML = `<p class="q-text">Click the <strong>cheapest glowing road</strong> that reaches a new place.</p><div class="q-btns"></div>`;
      cands.forEach(id => { const e = g.edges.get(id), b = document.createElement('button'); b.className = 'btn small alt'; b.textContent = `${N(e.from)} — ${N(e.to)} (${e.weight})`; b.onclick = () => pick(id); q.querySelector('.q-btns').append(b); });
      G.task = { onNode() {}, onEdge: pick }; return;
    }
    const cands = s.frontierBefore; const ok = minSet(tr, s); cands.forEach(n => V.candidates.add(n));
    const pick = n => { if (!V.candidates.has(n)) return wrong('Pick one of the glowing places: those are in the ' + (tr.algo === 'dfs' ? 'stack' : tr.algo === 'bfs' ? 'queue' : 'frontier') + '.'); if (ok.has(n)) { if (n !== s.node) opts.swapTo = n; right(n); } else wrong(why(G, tr, s, n)); };
    q.innerHTML = `<p class="q-text">${opts.prompt || 'Which place is visited <strong>next</strong>?'}</p><div class="q-btns"></div>`;
    cands.forEach(n => { const info = s.frontierInfo?.find(f => f.node === n); const b = document.createElement('button'); b.className = 'btn small alt'; b.textContent = N(n) + (info ? ` (${tr.algo === 'astar' ? info.f.toFixed(1) : info.g})` : ''); b.onclick = () => pick(n); q.querySelector('.q-btns').append(b); });
    G.task = { onNode: pick, onEdge() {} };
  });
}

/* ---------- quiz questions (computed from the real graph, never hard-coded) ---------- */
export function buildQuiz(G, qd, cfg) {
  const g = G.g, N = n => g.name(n); const c = { ...cfg, blocked: new Set([...(cfg.blocked || []), ...(qd.blocked || [])]) };
  const nums = (v, lo = 0) => { const o = new Set([v]); for (const d of [1, -1, 2, 3, -2]) if (o.size < 4 && v + d >= lo) o.add(v + d); return [...o].sort((a, b) => a - b).map(String); };
  const yn = ['Yes', 'No'];
  switch (qd.type) {
    case 'degree': { const v = g.roads(qd.node, cfg).length; return { text: `How many roads can you take **from ${N(qd.node)}**?`, opts: nums(v, 0), ans: String(v), why: `${N(qd.node)} has ${v} outgoing road${v === 1 ? '' : 's'}: its neighbours are ${g.neighbours(qd.node, cfg).map(N).join(', ')}.`, sel: [qd.node], hl: g.neighbours(qd.node, cfg) }; }
    case 'adjacent': { const v = g.roads(qd.a, cfg).some(r => r.to === qd.b); return { text: `Can you drive **straight from ${N(qd.a)} to ${N(qd.b)}** along one road?`, opts: yn, ans: v ? 'Yes' : 'No', why: v ? 'Yes, they share a road you are allowed to use, so they are neighbours.' : 'No. There is no road you can take in that direction, so they are not neighbours.', sel: [qd.a, qd.b] }; }
    case 'reachable': { const v = A.reachable(g, qd.a, c).has(qd.b); return { text: `Can a vehicle get from **${N(qd.a)}** to **${N(qd.b)}** (by any number of roads)?`, opts: yn, ans: v ? 'Yes' : 'No', why: v ? 'Yes: some chain of open roads joins them.' : 'No. Every road between those groups is closed.', sel: [qd.a, qd.b], hl: [...A.reachable(g, qd.a, c)] }; }
    case 'components': { const v = A.components(g, c).length; return { text: 'How many **separate groups** of places are there?', opts: nums(v, 1), ans: String(v), why: `There are ${v} groups: places inside a group can reach each other, but not places in another group.` }; }
    case 'loop': { const v = A.hasLoop(g, c, qd.a); return { text: `Is there a **loop** (cycle) in the part of the city around **${N(qd.a)}**?`, opts: yn, ans: v ? 'Yes' : 'No', why: v ? 'Yes: you can leave and come back by a different road.' : 'No loops: only one path joins any two places here, so it is a tree.', sel: [qd.a], hl: [...A.reachable(g, qd.a, c)], blocked: qd.blocked }; }
  }
}
export function neighbourTask(G, cfg, ask) { // click the right set of places
  const g = G.g, V = G.r.vis; const want = new Set(ask === 'reach' ? [...A.reachable(g, cfg.start, cfg)].filter(n => n !== cfg.start) : g.neighbours(cfg.start, cfg)); V.selected = new Set();
  const toggle = n => { if (n === cfg.start) return G.say('That is the starting place. Tap the places you can reach from it.', 'tip'); V.selected.has(n) ? V.selected.delete(n) : V.selected.add(n); audio.pop(); renderChips(); };
  const q = G.$('#q'); const renderChips = () => { q.querySelector('.count').textContent = `${V.selected.size} selected`; };
  q.innerHTML = `<div class="q-btns"><span class="count">0 selected</span><button class="btn check">Check</button><button class="btn small alt clear">Clear</button></div>`;
  q.querySelector('.clear').onclick = () => { V.selected.clear(); renderChips(); };
  G.task = { onNode: toggle, onEdge() {} };
  return new Promise(resolve => { let mistakes = 0;
    q.querySelector('.check').onclick = () => { const miss = [...want].filter(n => !V.selected.has(n)), extra = [...V.selected].filter(n => !want.has(n)); V.good = new Set([...V.selected].filter(n => want.has(n))); V.bad = new Set(extra);
      if (!miss.length && !extra.length) { audio.good(); G.say(`Perfect! ${ask === 'reach' ? 'Those are all the places connected to the start.' : `${want.size} neighbours: ${[...want].map(n => g.name(n)).join(', ')}.`}`, 'good'); V.good.forEach(n => { const p = g.nodes.get(n); G.r.burst(p.x, p.y, 1, [46, 230, 200], 10); }); G.task = null; resolve({ mistakes }); }
      else { mistakes++; audio.bad(); G.say(`${miss.length ? `Still missing ${miss.length} place${miss.length > 1 ? 's' : ''}.` : ''} ${extra.length ? `${extra.map(n => g.name(n)).join(', ')} ${extra.length > 1 ? 'are' : 'is'} not ${ask === 'reach' ? 'reachable' : 'a neighbour'}${cfg.twoWay === false ? ' (check the arrows)' : ''}.` : ''}`, 'bad'); setTimeout(() => { V.good = new Set(); V.bad = new Set(); }, 1400); } }; });
}
export function routeTask(G, cfg, goalKind) {
  const g = G.g, V = G.r.vis, N = n => g.name(n); let path = [cfg.start]; const opt = goalKind === 'fewest' ? A.bfs(g, cfg) : A.dijkstra(g, cfg); let tries = 0, mistakes = 0;
  const q = G.$('#q'); const draw = () => { V.edges = new Map(); for (let k = 0; k + 1 < path.length; k++) V.edges.set(g.edgeBetween(path[k], path[k + 1]).id, 'path'); V.visited = new Set(path); V.order = new Map(path.map((n, k) => [n, k + 1])); V.current = path[path.length - 1];
    const cost = A.pathCost(g, path); q.querySelector('.stat').innerHTML = `Roads: <strong>${path.length - 1}</strong>${cfg.showWeights ? ` · Cost: <strong>${cost}</strong>` : ''}`; };
  q.innerHTML = `<div class="q-btns"><span class="stat"></span><button class="btn check">Done</button><button class="btn small alt undo">Undo</button><button class="btn small alt reset">Start again</button></div>`;
  const next = n => { const last = path[path.length - 1]; if (n === last) return; if (path.includes(n) && n === path[path.length - 2]) return undo(); if (!g.roads(last, cfg).some(r => r.to === n)) { audio.bad(); return G.say(`You cannot drive from ${N(last)} to ${N(n)}: ${g.edgeBetween(last, n) ? (cfg.blocked.has(g.edgeBetween(last, n).id) ? 'that road is closed.' : 'it is one-way the other way.') : 'there is no road between them.'}`, 'bad'); }
    path.push(n); audio.tick(); G.r.clearWalkers(); G.r.spawnWalker([last, n], 'truck', { speed: 5 }); draw(); };
  const undo = () => { if (path.length > 1) path.pop(); draw(); };
  q.querySelector('.undo').onclick = undo; q.querySelector('.reset').onclick = () => { path = [cfg.start]; draw(); };
  G.task = { onNode: next, onEdge: id => { const e = g.edges.get(id), last = path[path.length - 1]; if (e.from === last) next(e.to); else if (e.to === last) next(e.from); } };
  draw();
  return new Promise(resolve => { q.querySelector('.check').onclick = () => {
    if (path[path.length - 1] !== cfg.goal) { audio.bad(); return G.say(`Keep going: the route must end at ${N(cfg.goal)}.`, 'bad'); }
    const mine = goalKind === 'fewest' ? path.length - 1 : A.pathCost(g, path), best = goalKind === 'fewest' ? opt.path.length - 1 : opt.cost;
    if (mine === best) { audio.good(); G.say(`Excellent! ${goalKind === 'fewest' ? `${best} roads is the fewest possible.` : `Cost ${best} is the cheapest possible.`}`, 'good'); G.r.confetti(40); G.task = null; resolve({ mistakes }); }
    else { mistakes++; tries++; audio.bad(); G.say(`That works, but ${goalKind === 'fewest' ? `it uses ${mine} roads and there is a route with fewer.` : `it costs ${mine} and a cheaper route exists.`} Try another way!`, 'bad');
      if (tries >= 2 && !q.querySelector('.show')) { const b = document.createElement('button'); b.className = 'btn small alt show'; b.textContent = 'Show the best route'; b.onclick = () => { path = [...opt.path]; draw(); G.say('This is the best route. ' + (goalKind === 'fewest' ? 'BFS finds it by exploring in rings.' : 'Dijkstra finds it by always exploring the cheapest place first.'), 'tip'); }; q.querySelector('.q-btns').append(b); } } }; });
}
export function loopTask(G, cfg, need = 3) {
  const g = G.g, V = G.r.vis, N = n => g.name(n); const le = A.loopEdges(g, cfg); const found = new Set(); let mistakes = 0; const q = G.$('#q');
  q.innerHTML = `<div class="q-btns"><span class="stat">Loop roads found: <strong>0</strong> / ${need}</span></div><details class="picker"><summary>Pick a road by name</summary><select aria-label="road"></select> <button class="btn small alt go">Choose</button></details>`;
  const sel = q.querySelector('select'); for (const e of g.edges.values()) if (!cfg.blocked.has(e.id)) { const o = document.createElement('option'); o.value = e.id; o.textContent = `${N(e.from)} — ${N(e.to)}`; sel.append(o); }
  return new Promise(resolve => { const pick = id => { const e = g.edges.get(id); if (cfg.blocked.has(id) || found.has(id)) return;
    if (le.has(id)) { found.add(id); V.edges.set(id, 'good'); audio.good(); G.say(`Yes! ${N(e.from)} — ${N(e.to)} is on a loop: if you close it, you can still get between its two ends.`, 'good'); q.querySelector('strong').textContent = found.size; if (found.size >= need) { G.task = null; resolve({ mistakes }); } }
    else { mistakes++; V.edges.set(id, 'bad'); audio.bad(); G.say(`${N(e.from)} — ${N(e.to)} is a bridge: close it and the two ends can no longer reach each other. No loop here.`, 'bad'); setTimeout(() => { if (V.edges.get(id) === 'bad') V.edges.delete(id); }, 1500); } };
    q.querySelector('.go').onclick = () => pick(sel.value); G.task = { onNode() {}, onEdge: pick }; });
}
