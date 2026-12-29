import { esc } from './dom.js';
import { SERIES, MARKS, mark, icon } from './art.js';

/** points: [{x, y, series, id, title, ring}] ; series -1 = unlabelled */
export function scatter(points, { xLabel, yLabel, act = '', centres = [], height = 340 } = {}) {
  if (!points.length) return '<p class="muted">Nothing to plot.</p>';
  const w = 620, h = height, l = 56, r = 16, t = 14, b = 46;
  const ext = (k) => { const v = points.map((p) => p[k]); const lo = Math.min(...v), hi = Math.max(...v), pad = (hi - lo || 1) * 0.08; return [lo - pad, hi + pad]; };
  const [x0, x1] = ext('x'), [y0, y1] = ext('y');
  const X = (v) => l + ((v - x0) / (x1 - x0)) * (w - l - r), Y = (v) => h - b - ((v - y0) / (y1 - y0)) * (h - t - b);
  let s = `<svg class="plot" viewBox="0 0 ${w} ${h}" role="group" aria-label="Plot of ${esc(yLabel)} against ${esc(xLabel)}">`;
  for (let i = 0; i <= 4; i++) {
    const gx = x0 + ((x1 - x0) * i) / 4, gy = y0 + ((y1 - y0) * i) / 4;
    s += `<line class="grid" x1="${l}" x2="${w - r}" y1="${Y(gy)}" y2="${Y(gy)}"/><text x="${l - 6}" y="${Y(gy) + 4}" text-anchor="end">${Number(gy.toFixed(1))}</text><text x="${X(gx)}" y="${h - b + 16}" text-anchor="middle">${Number(gx.toFixed(1))}</text>`;
  }
  for (const p of points) {
    const c = p.series < 0 ? '#7d8f8b' : SERIES[p.series % SERIES.length];
    const attrs = `class="pt${p.ring ? ' ringed' : ''}" ${act ? `data-act="${act}" data-id="${esc(p.id)}" tabindex="0" role="button"` : ''} aria-label="${esc(p.title)}"`;
    s += `<g ${attrs}><title>${esc(p.title)}</title>${mark(p.series < 0 ? 'circle' : MARKS[p.series % MARKS.length], X(p.x), Y(p.y), 5, c)}</g>`;
  }
  centres.forEach((c, i) => { s += `<g class="centre"><circle cx="${X(c[0])}" cy="${Y(c[1])}" r="12" stroke="${SERIES[i]}" fill="#fff"/><text x="${X(c[0])}" y="${Y(c[1]) + 4}" text-anchor="middle">${i + 1}</text></g>`; });
  s += `<text class="axis" x="${(l + w - r) / 2}" y="${h - 6}" text-anchor="middle">${esc(xLabel)}</text><text class="axis" transform="rotate(-90 14 ${h / 2})" x="14" y="${h / 2}" text-anchor="middle">${esc(yLabel)}</text></svg>`;
  return s;
}

export const legend = (labels) => `<div class="legend">${labels.map((n, i) => `<span><svg width="16" height="16">${mark(MARKS[i % MARKS.length], 8, 8, 5, SERIES[i % SERIES.length])}</svg>${esc(n)}</span>`).join('')}</div>`;

/** How one feature is spread across each label. */
export function featureBars(rows, col, labels) {
  const known = rows.filter((r) => r[col.name] !== null);
  if (col.type === 'number') {
    const lo = Math.min(...known.map((r) => r[col.name])), hi = Math.max(...known.map((r) => r[col.name]));
    return `<table class="spread"><caption>${esc(col.label)}: each tick is one example (${Number(lo.toFixed(1))} to ${Number(hi.toFixed(1))})</caption>${labels.map((l, i) => `<tr><th>${icon(l)} ${esc(l)}</th><td><svg viewBox="0 0 300 22" preserveAspectRatio="none">${known.filter((r) => r.label === l).map((r) => `<rect x="${((r[col.name] - lo) / (hi - lo || 1)) * 294}" y="3" width="4" height="16" fill="${SERIES[i % SERIES.length]}" opacity=".6"/>`).join('')}</svg></td></tr>`).join('')}</table>`;
  }
  const values = [...new Set(known.map((r) => r[col.name]))].sort();
  return `<table class="counts"><caption>${esc(col.label)}: how many of each</caption><tr><th></th>${values.map((v) => `<th>${esc(v)}</th>`).join('')}</tr>${labels.map((l) => `<tr><th>${icon(l)} ${esc(l)}</th>${values.map((v) => { const n = known.filter((r) => r.label === l && r[col.name] === v).length; return `<td class="${n ? 'some' : ''}">${n || '·'}</td>`; }).join('')}</tr>`).join('')}</table>`;
}

export function confusion(matrix, labels) {
  return `<table class="confusion"><caption>Rows: true class. Columns: what the model said.</caption><tr><th></th>${labels.map((l) => `<th>${esc(l)}</th>`).join('')}</tr>${matrix.map((row, i) => `<tr><th>${esc(labels[i])}</th>${row.map((n, j) => `<td class="${n ? (i === j ? 'hit' : 'miss') : ''}">${n}</td>`).join('')}</tr>`).join('')}</table>`;
}
