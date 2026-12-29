// Draws the REAL trained tree as a plant: each fork is a question, each leaf an answer.
import { esc } from './dom.js';
import { icon } from './art.js';

export function question(node, columns) {
  const col = columns.find((c) => c.name === node.feature);
  if (node.kind === 'number') return [col.label, `≤ ${Number(node.threshold.toFixed(1))}?`];
  return [col.label, `is ${node.value}?`];
}

export function treeSvg(tree, columns, { path = null, animate = false } = {}) {
  const W = 128, H = 104;
  let leaf = 0, depth = 0;
  const nodes = [], edges = [];
  const onPath = new Set();
  if (path) { path.path.forEach((p) => onPath.add(p.node)); onPath.add(path.leaf); }
  (function place(n, d) {
    depth = Math.max(depth, d);
    let x;
    if (n.feature) {
      const l = place(n.left, d + 1), r = place(n.right, d + 1);
      x = (l.x + r.x) / 2;
      edges.push([x, d, l.x, 'yes', n.left], [x, d, r.x, 'no', n.right]);
    } else x = leaf++ * W + W / 2;
    nodes.push({ n, x, d });
    return { x };
  })(tree, 0);
  const width = Math.max(leaf * W, W * 2), height = (depth + 1) * H;
  const shift = (width - leaf * W) / 2;
  const delay = (d) => (animate ? `style="animation-delay:${d * 0.7}s" class="grow"` : '');
  const e = edges.map(([x1, d, x2, word, child]) => {
    const a = x1 + shift, b = x2 + shift, y1 = d * H + 58, y2 = (d + 1) * H + 12;
    const lit = onPath.has(child);
    return `<g ${delay(d + 0.5)}><path d="M${a} ${y1}C${a} ${y1 + 26} ${b} ${y2 - 26} ${b} ${y2}" fill="none" stroke="${lit ? '#e2702f' : '#5c8f5a'}" stroke-width="${lit ? 7 : 4}" stroke-linecap="round"/><text x="${(a + b) / 2}" y="${(y1 + y2) / 2 + 4}" class="edge-word">${word}</text></g>`;
  }).join('');
  const v = nodes.map(({ n, x, d }) => {
    const cx = x + shift, y = d * H + 12, lit = onPath.has(n) ? ' lit' : '';
    if (n.feature) {
      const [a, b] = question(n, columns);
      return `<g ${delay(d)}><g class="q${lit}"><rect x="${cx - 60}" y="${y}" width="120" height="46" rx="12"/><text x="${cx}" y="${y + 19}">${esc(a)}</text><text x="${cx}" y="${y + 36}">${esc(b)}</text></g></g>`;
    }
    const mix = Object.entries(n.counts).map(([l, c]) => `${l} ${c}`).join(', ');
    return `<g ${delay(d)}><g class="leafnode${lit}"><title>${esc(mix)}</title><path d="M${cx - 56} ${y + 23}q56-42 112 0q-56 42-112 0z"/><text x="${cx}" y="${y + 21}">${icon(n.label)} ${esc(n.label)}</text><text x="${cx}" y="${y + 36}" class="small">${n.counts[n.label]} of ${n.count}</text></g></g>`;
  }).join('');
  return `<div class="tree-scroll"><svg class="tree" viewBox="0 0 ${width} ${height}" style="min-width:${Math.min(width, 1600) * 0.75}px;max-width:${width}px" role="img" aria-label="The model’s decision tree with ${leaf} answer leaves">${e}${v}</svg></div>`;
}
