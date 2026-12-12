// Block language definitions (shared by the editor UI and the VM) + reference solutions.
const WHO3 = { start: 'the start', current: 'current', n: 'neighbour n' };
export const DEFS = {
  makeFrontier: { cat: 'data', tpl: ['make an empty', { p: 'kind', def: 'queue', opts: { queue: 'queue', stack: 'stack', pq: 'priority queue (by distance)', astar: 'priority queue (distance + guess)' } }, 'called the frontier'] },
  add:          { cat: 'data', tpl: ['add', { p: 'who', def: 'n', opts: WHO3 }, 'to the frontier'] },
  take:         { cat: 'data', tpl: ['take the next place from the frontier → current'] },
  markVisited:  { cat: 'graph', tpl: ['mark', { p: 'who', def: 'current', opts: WHO3 }, 'as visited'] },
  setParent:    { cat: 'graph', tpl: ['remember we reached n from current'] },
  setDist:      { cat: 'graph', tpl: ['set distance of', { p: 'who', def: 'n', opts: WHO3 }, 'to', { p: 'val', def: 'cur+road', opts: { zero: '0', 'cur+road': 'distance(current) + road', road: 'road length' } }] },
  whileFrontier:{ cat: 'loops', c: true, tpl: ['repeat while the frontier is not empty'] },
  forEachRoad:  { cat: 'loops', c: true, tpl: ['for each road leaving current → neighbour n'] },
  if:           { cat: 'logic', c: true, tpl: ['if', { p: 'cond', def: 'nNew', opts: { nNew: 'n is not visited', curNew: 'current is not visited', goal: 'current is the goal', cheaperCur: 'distance(current) + road < distance(n)', cheaperRoad: 'road length < distance(n)', loop: 'n is visited and is not where we came from' } }] },
  stop:         { cat: 'control', tpl: ['stop:', { p: 'kind', def: 'found', opts: { found: 'route found', loop: 'loop found' } }] },
  define:       { cat: 'functions', c: true, tpl: ['define function', { p: 'name', def: 'f1', opts: { f1: 'explore', f2: 'relax' } }] },
  call:         { cat: 'functions', tpl: ['call function', { p: 'name', def: 'f1', opts: { f1: 'explore', f2: 'relax' } }] },
};
export const CATS = { data: 'Frontier', graph: 'City memory', loops: 'Loops', logic: 'Decisions', control: 'Finish', functions: 'Functions' };
export const ALL_TYPES = Object.keys(DEFS);
let _id = 1; export const newId = () => 'b' + (_id++);
export const mk = (type, p = {}, body) => { const d = DEFS[type]; const params = {}; d.tpl.filter(t => typeof t === 'object').forEach(t => { params[t.p] = p[t.p] ?? t.def; }); const b = { id: newId(), type, p: params }; if (d.c) b.body = body || []; return b; };

// Reference solutions. g:true marks blocks removed in Programmer mode (a gap to fill).
const B = mk;
export const SOLUTIONS = {
  neighbours: () => [ { ...B('forEachRoad', {}, [ { ...B('markVisited', { who: 'n' }), g: true } ]) } ],
  bfs: () => [
    { ...B('makeFrontier', { kind: 'queue' }), g: true }, B('markVisited', { who: 'start' }), B('add', { who: 'start' }),
    B('whileFrontier', {}, [ B('take'), B('if', { cond: 'goal' }, [ B('stop', { kind: 'found' }) ]),
      B('forEachRoad', {}, [ B('if', { cond: 'nNew' }, [ B('markVisited', { who: 'n' }), { ...B('setParent'), g: true }, B('add', { who: 'n' }) ]) ]) ]),
  ],
  dfs: () => [
    { ...B('makeFrontier', { kind: 'stack' }), g: true }, B('add', { who: 'start' }),
    B('whileFrontier', {}, [ B('take'), B('if', { cond: 'curNew' }, [ { ...B('markVisited', { who: 'current' }), g: true }, B('if', { cond: 'goal' }, [ B('stop', { kind: 'found' }) ]),
      B('forEachRoad', {}, [ B('if', { cond: 'nNew' }, [ B('setParent'), { ...B('add', { who: 'n' }), g: true } ]) ]) ]) ]),
  ],
  dijkstra: () => [
    { ...B('makeFrontier', { kind: 'pq' }), g: true }, { ...B('setDist', { who: 'start', val: 'zero' }), g: true }, B('add', { who: 'start' }),
    B('whileFrontier', {}, [ B('take'), B('if', { cond: 'curNew' }, [ B('markVisited', { who: 'current' }), B('if', { cond: 'goal' }, [ B('stop', { kind: 'found' }) ]),
      B('forEachRoad', {}, [ B('if', { cond: 'cheaperCur' }, [ { ...B('setDist', { who: 'n', val: 'cur+road' }), g: true }, B('setParent'), B('add', { who: 'n' }) ]) ]) ]) ]),
  ],
  astar: () => [
    { ...B('makeFrontier', { kind: 'astar' }), g: true }, B('setDist', { who: 'start', val: 'zero' }), B('add', { who: 'start' }),
    B('whileFrontier', {}, [ B('take'), B('if', { cond: 'curNew' }, [ B('markVisited', { who: 'current' }), B('if', { cond: 'goal' }, [ B('stop', { kind: 'found' }) ]),
      B('forEachRoad', {}, [ B('if', { cond: 'cheaperCur' }, [ B('setDist', { who: 'n', val: 'cur+road' }), B('setParent'), { ...B('add', { who: 'n' }), g: true } ]) ]) ]) ]),
  ],
  flood: () => [
    { ...B('makeFrontier', { kind: 'queue' }), g: true }, B('markVisited', { who: 'start' }), B('add', { who: 'start' }),
    B('whileFrontier', {}, [ B('take'), B('forEachRoad', {}, [ B('if', { cond: 'nNew' }, [ { ...B('markVisited', { who: 'n' }), g: true }, B('add', { who: 'n' }) ]) ]) ]),
  ],
  loop: () => [
    { ...B('makeFrontier', { kind: 'stack' }), g: true }, B('add', { who: 'start' }),
    B('whileFrontier', {}, [ B('take'), B('if', { cond: 'curNew' }, [ B('markVisited', { who: 'current' }),
      B('forEachRoad', {}, [ B('if', { cond: 'loop' }, [ { ...B('stop', { kind: 'loop' }), g: true } ]), B('if', { cond: 'nNew' }, [ B('setParent'), B('add', { who: 'n' }) ]) ]) ]) ]),
  ],
  prim: () => [
    { ...B('makeFrontier', { kind: 'pq' }), g: true }, B('setDist', { who: 'start', val: 'zero' }), B('add', { who: 'start' }),
    B('whileFrontier', {}, [ B('take'), B('if', { cond: 'curNew' }, [ B('markVisited', { who: 'current' }),
      B('forEachRoad', {}, [ B('if', { cond: 'nNew' }, [ B('if', { cond: 'cheaperRoad' }, [ { ...B('setDist', { who: 'n', val: 'road' }), g: true }, B('setParent'), B('add', { who: 'n' }) ]) ]) ]) ]) ]),
  ],
};
/** Instantiate a reference solution; if gaps=true, strip blocks flagged g (Programmer scaffold). */
export function loadSolution(name, gaps) {
  const conv = list => list.map(b => { if (gaps && b.g) return { id: newId(), type: 'gap', p: {}, need: CATS[DEFS[b.type].cat] }; const c = { ...b }; delete c.g; if (c.body) c.body = conv(c.body); return c; });
  return conv(SOLUTIONS[name]());
}
export function gapHints(name) {
  const out = []; (function walk(l) { l.forEach(b => { if (b.g) out.push(b); if (b.body) walk(b.body); }); })(SOLUTIONS[name]()); return out;
}
