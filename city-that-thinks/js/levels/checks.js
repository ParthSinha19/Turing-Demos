// Validates a student's block program result against ground-truth algorithms.
import * as A from '../core/algorithms.js';

const sameSet = (a, b) => a.size === b.size && [...a].every(x => b.has(x));
const ok = (text) => ({ ok: true, msgs: [{ k: 'ok', text }] });
const bad = (...t) => ({ ok: false, msgs: t.map(text => ({ k: 'bad', text })) });

export function checkProgram(spec, g, cfg, res) {
  const N = id => g.name(id);
  if (res.error) return bad(res.error);
  if (!res.events.length) return bad('Your program is empty. Drag some blocks into the workspace and press Run.');
  const t = spec.type;
  const reach = () => A.reachable(g, cfg.start, cfg);
  if (t === 'neighbours') {
    const want = new Set(g.neighbours(cfg.start, cfg));
    if (sameSet(res.visited, want)) return ok(`Every neighbour of ${N(cfg.start)} is marked. That is what "for each road" does: it visits each neighbour once.`);
    const miss = [...want].filter(x => !res.visited.has(x)), extra = [...res.visited].filter(x => !want.has(x));
    return bad(miss.length ? `Not marked yet: ${miss.map(N).join(', ')}.` : `These are not neighbours of ${N(cfg.start)}: ${extra.map(N).join(', ')}.`, 'Hint: put a "mark as visited" block inside the "for each road" loop.');
  }
  if (t === 'flood') {
    const want = reach();
    if (sameSet(res.visited, want)) return ok(`Marked ${want.size} places reachable from ${N(cfg.start)}. Anything unmarked is cut off.`);
    const miss = [...want].filter(x => !res.visited.has(x));
    return bad(`${miss.length ? `Missed ${miss.map(N).join(', ')}, which can be reached.` : 'You marked places that cannot be reached.'}`, 'Make sure every newly found neighbour is marked and added to the frontier.');
  }
  if (t === 'loop') {
    const want = A.hasLoop(g, cfg, cfg.start);
    if (res.loop === want) return ok(want ? 'Loop found! A visited place that is not where we came from means two routes meet: a cycle.' : 'No loop here, and your program correctly kept going until the frontier was empty.');
    return bad(want ? 'There is a loop in this part of the city but your program did not report it.' : 'Your program reported a loop where there is none. Check that you skip the place we just came from.');
  }
  // route-finding checks
  const goal = cfg.goal;
  const needFound = () => {
    if (!res.found) return [res.stoppedFound ? 'You stopped, but not at the destination. Check "current is the goal" before stopping.' : `Your program finished without reaching ${N(goal)}. Add "if current is the goal → stop: route found".`];
    if (!res.path) return ['The route cannot be traced back. Add "remember we reached n from current" when you add a neighbour.'];
    return null;
  };
  if (t === 'bfs') {
    const p = needFound(); if (p) return bad(...p);
    if (res.kind === 'stack') return bad('You used a stack. A stack dives deep (that is DFS). Shortest routes by number of roads need a queue: first in, first out.');
    const d = A.bfsDistances(g, cfg); let last = -1;
    for (const n of res.order) { const dd = d.get(n); if (dd < last) return bad(`${N(n)} was visited too late or too early: BFS must visit every place 1 road away, then 2 roads away, and so on.`, 'Check that you are using a queue.'); last = dd; }
    const ref = A.bfs(g, cfg);
    if (res.path.length !== ref.path.length) return bad(`Your route uses ${res.path.length - 1} roads but the fewest possible is ${ref.path.length - 1}.`);
    return ok(`Shortest route found: ${res.path.map(N).join(' → ')} (${res.path.length - 1} roads).`);
  }
  if (t === 'dfs') {
    const p = needFound(); if (p) return bad(...p);
    const ref = A.dfs(g, cfg); const k = Math.min(ref.order.length, res.order.length);
    for (let i = 0; i < k; i++) if (res.order[i] !== ref.order[i]) {
      if (res.kind === 'queue') return bad('You used a queue, which spreads out level by level (that is BFS). DFS needs a stack: last in, first out.');
      return bad(`DFS should have visited ${N(ref.order[i])} at step ${i + 1}, but your program visited ${N(res.order[i])}.`, 'In DFS a place is marked visited when it is taken off the stack, not when it is added.');
    }
    return ok(`The robot searched deep and found ${N(goal)} after visiting ${res.order.length} places.`);
  }
  if (t === 'dijkstra' || t === 'astar') {
    const p = needFound(); if (p) return bad(...p);
    const refD = A.dijkstra(g, cfg);
    if (!A.pathValid(g, res.path, cfg)) return bad('The route you traced uses a road that does not exist or is blocked.');
    const c = A.pathCost(g, res.path);
    if (c > refD.cost) return bad(`Your route costs ${c} but the cheapest costs ${refD.cost}.`, res.kind === 'queue' || res.kind === 'stack' ? 'A queue or stack ignores road lengths. Use a priority queue so the cheapest place comes out first.' : 'Check the distance update: distance(current) + road < distance(n).');
    if (t === 'astar') {
      if (res.kind !== 'astar') return bad(`Cheapest route found (cost ${c}), but with a plain priority queue. Switch to "distance + guess" so the search heads towards ${N(goal)}.`);
      if (res.order.length > refD.order.length) return bad('Your A* visited more places than Dijkstra. Check the frontier type.');
      return ok(`Cheapest route, cost ${c}, visiting only ${res.order.length} places (Dijkstra needs ${refD.order.length}).`);
    }
    return ok(`Cheapest route: ${res.path.map(N).join(' → ')}, cost ${c}.`);
  }
  if (t === 'prim') {
    const want = reach(); if (!sameSet(res.visited, want)) return bad('Not every connected place was added to the network.');
    const w = A.prim(g, cfg).total; let sum = 0;
    for (const n of res.order) { if (n === cfg.start) continue; const par = res.parent.get(n); const e = par && g.edgeBetween(par, n); if (!e) return bad(`${N(n)} has no recorded parent road. Add "remember we reached n from current".`); sum += e.weight; }
    if (sum !== w) return bad(`Your network costs ${sum} but the cheapest connecting network costs ${w}.`, 'Prim picks the cheapest single road that reaches a new place: use "road length" as the priority, not the total distance.');
    return ok(`Cheapest network: cost ${w}, connecting all ${want.size} places.`);
  }
  return bad('Unknown check.');
}
