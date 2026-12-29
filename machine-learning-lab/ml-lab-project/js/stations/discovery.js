// Stage 3: look at the data before teaching. Test examples are never shown here.
import { esc, toast } from '../ui/dom.js';
import { specimen, icon } from '../ui/art.js';
import { scatter, legend, featureBars } from '../ui/plots.js';
import { partsFor, defaultPrep } from '../core/mission.js';

const boxRows = (ctx) => partsFor(ctx.mission, ctx.data.rows, ctx.progress.prep || defaultPrep(ctx.mission, ctx.level, partsFor(ctx.mission, ctx.data.rows))).box;
const cols = (ctx) => ctx.data.spec.columns.filter((c) => ctx.mission.features.includes(c.name));
const show = (v) => (v === null || v === undefined ? '<em class="missing">missing</em>' : esc(v));

function need(ctx, rows) {
  const e = ctx.progress.explored, level = ctx.level;
  const have = (prefix) => Object.keys(e).filter((k) => k.startsWith(prefix)).length;
  if (level === 'junior') return [[have('look:'), 3, 'look closely at 3 things'], [have('group:'), 2, 'sort them 2 different ways']];
  if (level === 'researcher') return [[have('look:'), Math.min(5, rows.length), 'open field cards'], [have('feat:'), 2, 'compare 2 features']];
  return [[have('feat:'), 2, 'inspect 2 feature distributions'], [ctx.progress.hypothesis ? 1 : 0, 1, 'record a prediction']];
}

function junior(ctx, rows) {
  const by = ctx.ui.group;
  const card = (r) => `<button class="spec ${ctx.ui.sel === r.id ? 'on' : ''}" data-act="look" data-id="${r.id}">${specimen(r, ctx.data.spec)}<span>${icon(r.label)} ${esc(r.label)}</span></button>`;
  const groups = by ? [...new Set(rows.map((r) => (by === 'size' ? (r.size > 6 ? 'big' : 'small') : r[by])))].sort().map((v) => `<div class="group"><h4>${esc(v)}</h4>${rows.filter((r) => (by === 'size' ? (r.size > 6 ? 'big' : 'small') : r[by]) === v).map(card).join('')}</div>`).join('') : `<div class="group">${rows.map(card).join('')}</div>`;
  const sel = rows.find((r) => r.id === ctx.ui.sel);
  return `<div class="toolbar"><strong>Put them in groups by:</strong>${ctx.mission.features.map((f) => `<button class="chip ${by === f ? 'on' : ''}" data-act="group" data-id="${f}">${{ colour: '🎨', shape: '🔷', size: '📏' }[f] || ''} ${f}</button>`).join('')}</div>
    <div class="groups">${groups}</div>
    ${sel ? `<div class="inspect">${specimen(sel, ctx.data.spec)}<p><b>${esc(sel.label)}</b><br>🎨 ${esc(sel.colour)} · 🔷 ${esc(sel.shape)}${ctx.mission.features.includes('size') ? ` · 📏 ${sel.size > 6 ? 'big' : 'small'}` : ''}</p></div>` : '<p class="muted">Tap a picture to look closely.</p>'}`;
}

function researcher(ctx, rows) {
  const sel = rows.find((r) => r.id === ctx.ui.sel);
  const feat = cols(ctx).find((c) => c.name === ctx.ui.feat);
  return `<p>These cards are exactly as the field team wrote them.</p>
    <div class="two"><div><div class="shelf">${rows.map((r) => `<button class="spec small ${ctx.ui.sel === r.id ? 'on' : ''} ${ctx.progress.explored[`look:${r.id}`] ? 'seen' : ''}" data-act="look" data-id="${r.id}">${specimen(r, ctx.data.spec)}<span>${esc(r.name || `Item ${Number(r.id.split('-').pop()) + 1}`)}</span></button>`).join('')}</div></div>
    <div>${sel ? `<div class="fieldcard"><h4>${specimen(sel, ctx.data.spec)} ${esc(sel.name || 'Object')}</h4><table>${cols(ctx).map((c) => `<tr><th>${esc(c.label)}</th><td>${show(sel[c.name])} ${esc(c.unit || '')}</td></tr>`).join('')}<tr><th>Written label</th><td><b>${esc(sel.label)}</b></td></tr></table></div>` : '<p class="muted">Open a card to read its features.</p>'}
    <div class="toolbar"><strong>Compare:</strong>${cols(ctx).map((c) => `<button class="chip ${ctx.ui.feat === c.name ? 'on' : ''}" data-act="feat" data-id="${c.name}">${esc(c.label)}</button>`).join('')}</div>
    ${feat ? featureBars(rows, feat, ctx.mission.labels) : '<p class="muted">Which feature separates the groups best?</p>'}</div></div>`;
}

function senior(ctx, rows) {
  const numeric = cols(ctx).filter((c) => c.type === 'number');
  const x = ctx.ui.x || numeric[0].name, y = ctx.ui.y || numeric[1].name;
  const feat = cols(ctx).find((c) => c.name === ctx.ui.feat) || null;
  const plotRows = rows.filter((r) => r[x] !== null && r[y] !== null);
  const col = (n) => numeric.find((c) => c.name === n);
  const select = (key, v) => `<select data-change="axis" data-id="${key}">${numeric.map((c) => `<option value="${c.name}" ${c.name === v ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select>`;
  const missing = rows.filter((r) => cols(ctx).some((c) => r[c.name] === null)).length;
  return `<p>${rows.length} training candidates. <b>${missing}</b> have at least one missing value. The test and sealed sets stay hidden. <span class="muted">${esc(ctx.data.spec.attribution)}</span></p>
    <div class="two"><div><div class="toolbar">x ${select('x', x)} y ${select('y', y)}</div>${legend(ctx.mission.labels)}${scatter(plotRows.map((r) => ({ x: r[x], y: r[y], series: ctx.mission.labels.indexOf(r.label), id: r.id, title: `${r.label}: ${r[x]}, ${r[y]}` })), { xLabel: col(x).label, yLabel: col(y).label })}</div>
    <div><div class="toolbar"><strong>Distributions:</strong>${cols(ctx).map((c) => `<button class="chip ${ctx.ui.feat === c.name ? 'on' : ''}" data-act="feat" data-id="${c.name}">${esc(c.label)}</button>`).join('')}</div>
    ${feat ? featureBars(rows, feat, ctx.mission.labels) : '<p class="muted">Choose a feature.</p>'}
    <label class="field">My prediction: which features will matter most, and what problems do I see?<textarea data-input="hypothesis" maxlength="400" rows="3">${esc(ctx.progress.hypothesis)}</textarea></label></div></div>`;
}

export default {
  id: 'discovery', title: 'Data Discovery Room', demo: 'discovery',
  render(ctx) {
    const rows = boxRows(ctx);
    const body = { junior, researcher, senior }[ctx.level](ctx, rows);
    const todo = need(ctx, rows);
    const ready = todo.every(([n, t]) => n >= t) || ctx.progress.discovered;
    return `${body}<div class="next"><ul class="todo">${todo.map(([n, t, s]) => `<li class="${n >= t ? 'done' : ''}">${n >= t ? '✅' : '⬜'} ${s} (${Math.min(n, t)}/${t})</li>`).join('')}</ul><button class="btn big-btn" data-act="done" ${ready ? '' : 'disabled'}>To the Workshop →</button></div>`;
  },
  actions: {
    look(ctx, el) { ctx.ui.sel = el.dataset.id; ctx.progress.explored[`look:${el.dataset.id}`] = 1; ctx.update(); },
    group(ctx, el) { ctx.ui.group = el.dataset.id; ctx.progress.explored[`group:${el.dataset.id}`] = 1; ctx.update(); },
    feat(ctx, el) { ctx.ui.feat = el.dataset.id; ctx.progress.explored[`feat:${el.dataset.id}`] = 1; ctx.update(); },
    axis(ctx, el) { ctx.ui[el.dataset.id] = el.value; ctx.update(); },
    hypothesis(ctx, el) { ctx.progress.hypothesis = el.value.slice(0, 400); ctx.save(); ctx.refreshFooter(); },
    done(ctx) { ctx.progress.discovered = true; ctx.save(); toast('Discovery notes saved in your notebook.'); ctx.go('workshop'); },
  },
};
