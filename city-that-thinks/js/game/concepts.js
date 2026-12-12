// Small interactive and static diagrams shown in the Discover phase.
const el = (html) => { const d = document.createElement('div'); d.innerHTML = html.trim(); return d.firstElementChild; };
const NODE = (x, y, c, t = '') => `<circle cx="${x}" cy="${y}" r="11" fill="url(#g${c})" stroke="#fff6" stroke-width="1.5"/><text x="${x}" y="${y + 4}" text-anchor="middle" font-size="11" font-weight="800" fill="#0b1738">${t}</text>`;
const GRADS = `<defs>${[['a', '#a8c8ff', '#3b6cff'], ['b', '#bffff0', '#10b5a5'], ['c', '#ffe9a0', '#f2a115'], ['d', '#ffc0e0', '#e0468d']].map(([i, a, b]) => `<radialGradient id="g${i}" cx=".35" cy=".3" r=".9"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></radialGradient>`).join('')}</defs>`;
const svg = (w, h, inner) => `<svg viewBox="0 0 ${w} ${h}" class="concept-svg" role="img">${GRADS}${inner}</svg>`;
const line = (a, b, x, y, extra = '') => `<line x1="${a}" y1="${b}" x2="${x}" y2="${y}" stroke="#9fb1ff" stroke-width="3" stroke-linecap="round" ${extra}/>`;

export function miniDS(kind) {
  const label = { queue: 'Queue: first in, first out', stack: 'Stack: last in, first out', pq: 'Priority queue: lowest number out first' }[kind];
  const root = el(`<div class="mini-ds"><div class="mini-title">${label}</div><div class="mini-lane ${kind}" aria-live="polite"></div><div class="mini-btns"></div><div class="mini-msg">Add some items, then take one out.</div></div>`);
  const lane = root.querySelector('.mini-lane'), btns = root.querySelector('.mini-btns'), msg = root.querySelector('.mini-msg'); let n = 0; const items = [];
  const colors = ['#4f8bff', '#2ee6c5', '#ffb547', '#ff6b9a', '#9b7bff'];
  const draw = () => { lane.innerHTML = ''; const view = kind === 'stack' ? [...items].reverse() : kind === 'pq' ? [...items].sort((a, b) => a.v - b.v) : items;
    view.forEach((it, i) => { const c = el(`<span class="chip" style="--c:${it.c}">${kind === 'pq' ? it.v : it.id}</span>`); if (it.fresh) { c.classList.add('pop'); it.fresh = false; } lane.append(c); });
    if (!items.length) lane.append(el('<span class="empty">empty</span>')); };
  const add = el('<button class="btn small">Add</button>'), take = el(`<button class="btn small alt">Take ${kind === 'stack' ? 'from top' : kind === 'pq' ? 'lowest' : 'from front'}</button>`);
  add.onclick = () => { if (items.length > 6) return; n++; items.push({ id: n, v: 1 + Math.floor(Math.random() * 9), c: colors[n % 5], fresh: true }); msg.textContent = kind === 'queue' ? `Item ${n} joined the back.` : kind === 'stack' ? `Item ${n} went on top.` : 'Added with a random cost.'; draw(); };
  take.onclick = () => { if (!items.length) { msg.textContent = 'Nothing to take. It is empty.'; return; } let it; if (kind === 'queue') it = items.shift(); else if (kind === 'stack') it = items.pop(); else { items.sort((a, b) => a.v - b.v); it = items.shift(); } msg.textContent = kind === 'pq' ? `Took the item with the lowest cost: ${it.v}.` : `Took item ${it.id}.`; draw(); };
  btns.append(add, take); draw(); return root;
}
export function diagram(kind) {
  const D = {
    graph: svg(300, 120, `${line(40, 60, 110, 30)}${line(110, 30, 190, 70)}${line(40, 60, 120, 95)}${line(120, 95, 190, 70)}${line(190, 70, 260, 45)}${NODE(40, 60, 'a', 'A')}${NODE(110, 30, 'b', 'B')}${NODE(190, 70, 'c', 'C')}${NODE(120, 95, 'a', 'D')}${NODE(260, 45, 'd', 'E')}<text x="150" y="14" fill="#cfe3ff" font-size="11" text-anchor="middle">nodes are circles, edges are lines</text>`),
    oneway: svg(300, 90, `${line(50, 45, 150, 45)}<polygon points="150,36 172,45 150,54" fill="#ffb547"/>${line(172, 45, 250, 45)}${NODE(40, 45, 'a', 'A')}${NODE(260, 45, 'b', 'B')}<text x="150" y="78" fill="#cfe3ff" font-size="11" text-anchor="middle">A → B only. You cannot drive B → A.</text>`),
    blocked: svg(300, 90, `${line(50, 45, 120, 45)}${line(180, 45, 250, 45, 'stroke-dasharray="3 7" opacity=".5"')}<rect x="132" y="30" width="36" height="30" rx="6" fill="#ff5a5a"/><path d="M138 54L162 36" stroke="#fff" stroke-width="4"/>${NODE(40, 45, 'a', 'A')}${NODE(260, 45, 'b', 'B')}`),
    weights: svg(300, 110, `${line(50, 55, 140, 25)}${line(140, 25, 250, 55)}${line(50, 55, 250, 55)}<text x="90" y="30" fill="#ffd166" font-size="13" font-weight="800">2</text><text x="200" y="30" fill="#ffd166" font-size="13" font-weight="800">2</text><text x="150" y="72" fill="#ffd166" font-size="13" font-weight="800">9</text>${NODE(40, 55, 'a', 'A')}${NODE(140, 25, 'b', 'B')}${NODE(260, 55, 'c', 'C')}<text x="150" y="100" fill="#cfe3ff" font-size="11" text-anchor="middle">A → B → C costs 4. The direct road costs 9.</text>`),
    components: svg(300, 110, `${line(40, 40, 90, 70)}${line(90, 70, 130, 35)}${line(200, 40, 260, 60)}${NODE(40, 40, 'a')}${NODE(90, 70, 'a')}${NODE(130, 35, 'a')}${NODE(200, 40, 'b')}${NODE(260, 60, 'b')}<text x="150" y="102" fill="#cfe3ff" font-size="11" text-anchor="middle">two separate groups = two components</text>`),
    loops: svg(300, 110, `${line(60, 30, 140, 30)}${line(140, 30, 140, 80)}${line(140, 80, 60, 80)}${line(60, 80, 60, 30)}${line(140, 55, 230, 55)}${NODE(60, 30, 'a')}${NODE(140, 30, 'a')}${NODE(140, 80, 'a')}${NODE(60, 80, 'a')}${NODE(230, 55, 'd')}<text x="100" y="58" fill="#cfe3ff" font-size="10" text-anchor="middle">loop</text><text x="190" y="46" fill="#cfe3ff" font-size="10" text-anchor="middle">bridge</text>`),
    mst: svg(300, 120, `${line(40, 60, 110, 25)}${line(110, 25, 200, 60)}${line(40, 60, 120, 98)}${line(120, 98, 200, 60)}${line(200, 60, 265, 60)}<path d="M40 60L110 25L200 60L265 60M120 98L200 60" stroke="#2ee6c5" stroke-width="5" fill="none" stroke-linecap="round"/>${NODE(40, 60, 'a')}${NODE(110, 25, 'b')}${NODE(200, 60, 'c')}${NODE(120, 98, 'a')}${NODE(265, 60, 'd')}<text x="150" y="14" fill="#cfe3ff" font-size="11" text-anchor="middle">teal roads connect everything with no loops</text>`),
    astar: svg(300, 110, `${line(40, 80, 150, 40)}${line(150, 40, 260, 30)}<path d="M40 80Q150 100 260 30" stroke="#ffd166" stroke-width="2" fill="none" stroke-dasharray="4 6"/>${NODE(40, 80, 'a', 'S')}${NODE(150, 40, 'c')}${NODE(260, 30, 'd', 'G')}<text x="150" y="104" fill="#cfe3ff" font-size="11" text-anchor="middle">the guess points straight at the goal</text>`),
    final: svg(300, 90, `${NODE(40, 45, 'a', '1')}${NODE(110, 45, 'b', '2')}${NODE(180, 45, 'c', '3')}${NODE(250, 45, 'd', '4')}${line(52, 45, 98, 45)}${line(122, 45, 168, 45)}${line(192, 45, 238, 45)}`),
  };
  return el(`<div class="concept">${D[kind] || ''}</div>`);
}
