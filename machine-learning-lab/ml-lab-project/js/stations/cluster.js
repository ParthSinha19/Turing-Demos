// Stage 9: clustering. No labels are passed to the algorithm.
import { esc, toast } from '../ui/dom.js';
import { scatter, legend } from '../ui/plots.js';
import { icon, dotBot } from '../ui/art.js';
import { kmeans } from '../ml/kmeans.js';
import { loadDataset } from '../core/data.js';

const SENIOR = { iris: ['petal_length_cm', 'petal_width_cm'], penguins: ['flipper_length_mm', 'bill_length_mm'] };
const state = (ctx) => (ctx.profile.cluster ||= {});

function config(ctx) {
  const senior = ctx.level === 'senior';
  const set = senior ? ctx.ui.set || 'iris' : 'seeds';
  const data = ctx.ui.data?.[set];
  if (!data) return null;
  const nums = data.spec.columns.filter((c) => c.type === 'number' && c.name !== 'year');
  const def = senior ? SENIOR[set] : ['length_mm', 'width_mm'];
  const x = ctx.ui.cx?.[set] || def[0], y = ctx.ui.cy?.[set] || def[1];
  return { senior, set, data, nums, x, y, rows: data.rows.filter((r) => r[x] !== null && r[y] !== null), k: ctx.ui.k || 3 };
}

export default {
  id: 'cluster', title: 'Cluster Garden', demo: 'clustering',
  async enter(ctx) {
    ctx.ui.data ||= {};
    for (const id of ctx.level === 'senior' ? Object.keys(SENIOR) : ['seeds']) ctx.ui.data[id] = await loadDataset(id);
  },
  render(ctx) {
    const c = config(ctx);
    if (!c) return '<p>Loading…</p>';
    const { rows, x, y, k, senior } = c;
    const col = (n) => c.nums.find((q) => q.name === n);
    const found = ctx.ui.found && ctx.ui.found.key === `${c.set}|${x}|${y}|${k}` ? ctx.ui.found : null;
    const step = found ? Math.min(ctx.ui.step ?? found.res.history.length - 1, found.res.history.length - 1) : 0;
    const frame = found ? found.res.history[step] : null;
    const mine = (ctx.ui.mine ||= {});
    const manual = !senior && !found;
    const points = rows.map((r, i) => ({ x: r[x], y: r[y], id: r.id, series: frame ? frame.assignments[i] : manual && mine[r.id] !== undefined ? mine[r.id] : -1, title: `Specimen ${i + 1}: ${r[x]} by ${r[y]}` }));
    const axis = (key, v) => `<select data-change="caxis" data-id="${key}">${c.nums.map((q) => `<option value="${q.name}" ${q.name === v ? 'selected' : ''}>${esc(q.label)}</option>`).join('')}</select>`;
    let out = `<p class="lead"><b>Classification</b> learns from labelled examples. <b>Clustering</b> gets <b>no labels</b> and looks for things that are alike.</p>`;
    if (senior) out += `<div class="toolbar"><strong>Data</strong>${Object.keys(SENIOR).map((id) => `<button class="chip ${c.set === id ? 'on' : ''}" data-act="set" data-id="${id}">${id}</button>`).join('')} x ${axis('cx', x)} y ${axis('cy', y)}</div>`;
    else out += `<p>Mystery seeds from an unlabelled drawer. <b>First, you be the computer:</b> pick a colour, then tap seeds that belong together.</p><div class="toolbar"><strong>Paint with</strong>${[0, 1, 2, 3].map((g) => `<button class="chip g${g} ${(ctx.ui.brush || 0) === g ? 'on' : ''}" data-act="brush" data-id="${g}">Group ${g + 1}</button>`).join('')}<span class="muted">${Object.keys(mine).length} of ${rows.length} painted</span></div>`;
    out += `<div class="toolbar"><strong>${senior ? 'k' : 'How many groups should Dot find?'}</strong>${[2, 3, 4, 5].map((n) => `<button class="chip ${k === n ? 'on' : ''}" data-act="k" data-id="${n}">${n}</button>`).join('')}<button class="btn" data-act="run">${dotBot('ok', 22)} Find groups</button></div>`;
    out += `<div class="two"><div>${found ? legend(Array.from({ length: k }, (_, i) => `Group ${i + 1}`)) : ''}${scatter(points, { xLabel: col(x).label, yLabel: col(y).label, act: manual ? 'paint' : '', centres: frame ? frame.centres : [] })}</div><div>`;
    if (found) {
      const res = found.res;
      out += `<h4>Watch it think</h4><p>Step ${step} of ${res.history.length - 1}: ${step === 0 ? 'starting centres are placed.' : 'each point joins its nearest centre, then centres move to the middle of their group.'}</p><div class="toolbar"><button class="chip" data-act="step" data-id="-1">◀ Back</button><button class="chip" data-act="step" data-id="1">Next ▶</button></div>`;
      if (senior) {
        const elbow = [1, 2, 3, 4, 5, 6].map((n) => [n, kmeans(rows, [x, y], n).inertia]);
        const max = elbow[0][1];
        out += `<h4>Spread inside groups (inertia)</h4><div class="bars">${elbow.map(([n, v]) => `<div class="${n === k ? 'on' : ''}"><i style="height:${(v / max) * 100}px"></i><b>${n}</b><small>${v.toFixed(0)}</small></div>`).join('')}</div><p class="muted">Inertia always falls as k grows. Look for where the improvement slows.</p>`;
      }
      if (ctx.ui.reveal) {
        const labels = [...new Set(rows.map((r) => r.label))].sort();
        out += `<h4>Names people gave</h4><table class="confusion"><tr><th></th>${labels.map((l) => `<th>${icon(l)} ${esc(l)}</th>`).join('')}</tr>${Array.from({ length: k }, (_, g) => `<tr><th>Group ${g + 1}</th>${labels.map((l) => `<td>${rows.filter((r, i) => res.assignments[i] === g && r.label === l).length}</td>`).join('')}</tr>`).join('')}</table><p class="muted">These names were never given to the computer. Groups need not match them.</p>`;
      }
      out += `<button class="btn quiet" data-act="reveal">${ctx.ui.reveal ? 'Hide names' : 'Reveal the real names'}</button>`;
      if (!senior && Object.keys(mine).length) out += `<button class="btn quiet" data-act="again">Paint again</button>`;
    } else out += `<p class="muted">${senior ? 'Choose features and k, then run k-means.' : 'When you have painted some, ask Dot to find groups and compare.'}</p>`;
    out += `<label class="field">What did you notice?<textarea data-input="note" rows="2" maxlength="300">${esc(state(ctx).note || '')}</textarea></label></div></div>`;
    return out;
  },
  actions: {
    set(ctx, el) { ctx.ui.set = el.dataset.id; ctx.ui.step = undefined; ctx.ui.reveal = false; ctx.update(); },
    caxis(ctx, el) { (ctx.ui[el.dataset.id] ||= {})[config(ctx).set] = el.value; ctx.ui.reveal = false; ctx.update(); },
    brush(ctx, el) { ctx.ui.brush = Number(el.dataset.id); ctx.update(); },
    paint(ctx, el) { ctx.ui.mine[el.dataset.id] = ctx.ui.brush || 0; ctx.update(); },
    k(ctx, el) { ctx.ui.k = Number(el.dataset.id); ctx.ui.reveal = false; ctx.update(); },
    run(ctx) {
      const c = config(ctx);
      if (c.x === c.y) return toast('Choose two different measurements.');
      ctx.ui.found = { key: `${c.set}|${c.x}|${c.y}|${c.k}`, res: kmeans(c.rows, [c.x, c.y], c.k) };
      ctx.ui.step = undefined;
      state(ctx).ran = (state(ctx).ran || 0) + 1;
      ctx.award(['cluster']);
      ctx.update();
    },
    step(ctx, el) { const n = ctx.ui.found.res.history.length - 1; ctx.ui.step = Math.max(0, Math.min(n, (ctx.ui.step ?? n) + Number(el.dataset.id))); ctx.update(); },
    reveal(ctx) { ctx.ui.reveal = !ctx.ui.reveal; ctx.update(); },
    again(ctx) { ctx.ui.found = null; ctx.update(); },
    note(ctx, el) { state(ctx).note = el.value; ctx.save(); },
  },
};
