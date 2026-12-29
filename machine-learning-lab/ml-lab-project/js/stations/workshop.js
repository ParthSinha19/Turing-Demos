// Stages 4 and 8: prepare (and later improve) the training examples.
import { esc, toast } from '../ui/dom.js';
import { specimen, icon, dotBot } from '../ui/art.js';
import { scatter, legend } from '../ui/plots.js';
import { resolved } from '../core/mission.js';
import { trainingRows, problemWith } from '../core/experiment.js';
import { demoFor } from '../ui/demo.js';

const cols = (ctx) => ctx.data.spec.columns.filter((c) => ctx.mission.features.includes(c.name));
const truth = (ctx, id) => ctx.data.rows.find((r) => r.id === id);

function featurePicker(ctx) {
  const p = ctx.progress.prep;
  if (!ctx.mission.choose) return `<p class="note">Dot will look at: <b>${p.features.join(' and ')}</b>.</p>`;
  return `<div class="toolbar"><strong>${ctx.level === 'junior' ? '👀 What can Dot look at?' : 'Features the model may use:'}</strong>${cols(ctx).map((c) => `<button class="chip ${p.features.includes(c.name) ? 'on' : ''}" aria-pressed="${p.features.includes(c.name)}" data-act="feature" data-id="${c.name}">${esc(c.label)}</button>`).join('')}</div>`;
}

function junior(ctx, parts) {
  const p = ctx.progress.prep;
  const pool = [...parts.box, ...(ctx.progress.crateOpen ? parts.crate : [])];
  const card = (r, where) => `<button class="spec ${ctx.ui.hold === r.id ? 'on' : ''}" draggable="true" data-act="${where === 'tray' ? 'hold' : 'unsort'}" data-id="${r.id}">${specimen(r, ctx.data.spec)}</button>`;
  const loose = pool.filter((r) => !p.include.includes(r.id));
  return `${featurePicker(ctx)}
    <p class="lead">Drag each picture into its basket. Or tap a picture, then tap a basket.</p>
    <div class="tray" data-drop="">${loose.map((r) => card(r, 'tray')).join('') || '<span class="muted">All sorted!</span>'}</div>
    ${parts.crate.length && !ctx.progress.crateOpen ? '<button class="btn quiet" data-act="crate">📦 Open the crate for more</button>' : ''}
    <div class="baskets">${ctx.mission.labels.map((l) => `<div class="basket" data-drop="${l}"><button class="basket-name" data-act="drop" data-id="${l}">${icon(l)} ${l}</button><div class="in">${pool.filter((r) => p.include.includes(r.id) && p.labels[r.id] === l).map((r) => card(r, 'basket')).join('')}</div></div>`).join('')}</div>`;
}

function balance(ctx, rows) {
  const counts = ctx.mission.labels.map((l) => [l, rows.filter((r) => r.label === l).length]);
  const max = Math.max(1, ...counts.map((c) => c[1]));
  return `<div class="balance"><strong>Examples per label</strong>${counts.map(([l, n]) => `<div><span>${icon(l)} ${esc(l)}</span><i style="width:${(n / max) * 60}%"></i><b>${n}</b></div>`).join('')}</div>`;
}

function researcher(ctx, parts) {
  const p = ctx.progress.prep;
  const card = (r) => {
    const used = p.include.includes(r.id), label = p.labels[r.id] ?? r.label;
    return `<div class="datacard ${used ? 'used' : ''}"><div class="dc-head">${specimen(r, ctx.data.spec)}<strong>${esc(r.name || 'Object')}</strong></div>
      <ul>${cols(ctx).map((c) => `<li class="${p.features.includes(c.name) ? 'chosen' : ''}"><span>${esc(c.label)}</span> ${esc(r[c.name] ?? '—')}</li>`).join('')}</ul>
      <label>Label <select data-change="relabel" data-id="${r.id}">${ctx.mission.labels.map((l) => `<option ${l === label ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <button class="chip ${used ? 'on' : ''}" data-act="use" data-id="${r.id}">${used ? '✓ Training' : '+ Add'}</button></div>`;
  };
  const rows = trainingRows(parts, p, []).rows;
  return `${featurePicker(ctx)}${balance(ctx, rows)}
    <h4>Field box ${ctx.mission.final ? '' : '<small>Check the labels. An intern wrote some of them.</small>'}</h4><div class="cards">${parts.box.map(card).join('')}</div>
    <h4>Extra field cards <small>Collected later. Choose ones that teach something new.</small></h4>
    ${ctx.progress.crateOpen ? `<div class="cards">${parts.crate.map(card).join('')}</div>` : '<button class="btn quiet" data-act="crate">📦 Collect extra field cards</button>'}
    <p class="note">🔐 Test examples are locked away. You cannot train on them.</p>`;
}

function senior(ctx, parts) {
  const p = ctx.progress.prep;
  const numeric = cols(ctx).filter((c) => c.type === 'number');
  const x = ctx.ui.x || (ctx.mission.id === 's-sensors' ? 'soil_moisture' : numeric[numeric.length > 3 ? 2 : 0].name), y = ctx.ui.y || (ctx.mission.id === 's-sensors' ? 'temperature_c' : numeric[numeric.length > 3 ? 3 : 1].name);
  const view = parts.box.map((r) => ({ ...r, label: p.labels[r.id] ?? r.label }));
  const live = view.filter((r) => !p.removed.includes(r.id));
  const sel = view.find((r) => r.id === ctx.ui.sel);
  const col = (n) => numeric.find((c) => c.name === n);
  const axis = (key, v) => `<select data-change="axis" data-id="${key}">${numeric.map((c) => `<option value="${c.name}" ${c.name === v ? 'selected' : ''}>${esc(c.label)}</option>`).join('')}</select>`;
  const seg = (name, options, value) => `<span class="seg">${options.map(([v, t]) => `<button class="chip ${value === v ? 'on' : ''}" data-act="set" data-key="${name}" data-v="${v}">${t}</button>`).join('')}</span>`;
  const used = trainingRows(parts, resolved(p, parts), cols(ctx).filter((c) => p.features.includes(c.name))).rows;
  const gaps = live.filter((r) => cols(ctx).some((c) => r[c.name] === null));
  return `${featurePicker(ctx)}
    <div class="settings">
      <div><strong>Test share</strong>${seg('testFraction', [[0.2, '20%'], [0.25, '25%'], [0.3, '30%'], [0.4, '40%']], p.testFraction)}</div>
      <div><strong>Missing values</strong>${seg('missing', [['drop', 'Drop those rows'], ['median', 'Fill with typical value']], p.missing)}</div>
      <div><strong>Model</strong>${seg('model', [['tree', 'Decision tree'], ['knn', 'Nearest neighbours']], p.model)}</div>
      <div>${p.model === 'tree' ? `<strong>Maximum depth</strong>${seg('depth', [1, 2, 3, 4, 6, 10].map((n) => [n, n]), p.depth)}` : `<strong>Neighbours (k)</strong>${seg('k', [1, 3, 5, 9, 15].map((n) => [n, n]), p.k)}`}</div>
    </div>
    <p>Training rows in use: <b>${used.length}</b> of ${parts.box.length} candidates. Test rows: <b>${parts.test.length}</b>. Sealed: <b>${parts.sealed.length}</b>. Rows with gaps: ${gaps.length}.</p>
    <div class="two"><div><div class="toolbar">x ${axis('x', x)} y ${axis('y', y)}</div>${legend(ctx.mission.labels)}${scatter(live.filter((r) => r[x] !== null && r[y] !== null).map((r) => ({ x: r[x], y: r[y], series: ctx.mission.labels.indexOf(r.label), id: r.id, ring: r.id === ctx.ui.sel, title: `${r.label}: ${r[x]}, ${r[y]}` })), { xLabel: col(x).label, yLabel: col(y).label, act: 'select' })}<p class="muted">Select any point to inspect that record.</p></div>
    <div>${sel ? `<div class="fieldcard"><h4>Record ${esc(sel.id.split('-').pop())}${p.removed.includes(sel.id) ? ' (removed)' : ''}</h4><table>${cols(ctx).map((c) => `<tr><th>${esc(c.label)}</th><td>${sel[c.name] === null ? '<em class="missing">missing</em>' : esc(sel[c.name])} ${esc(c.unit || '')}</td></tr>`).join('')}</table><label>Recorded label <select data-change="relabel" data-id="${sel.id}">${ctx.mission.labels.map((l) => `<option ${l === sel.label ? 'selected' : ''}>${l}</option>`).join('')}</select></label> <button class="btn quiet" data-act="remove" data-id="${sel.id}">${p.removed.includes(sel.id) ? 'Restore row' : 'Remove row'}</button></div>` : '<p class="muted">No record selected.</p>'}
    <h4>Records worth checking</h4><div class="rowlist">${view.filter((r) => cols(ctx).some((c) => r[c.name] === null)).map((r) => `<button class="chip" data-act="select" data-id="${r.id}">#${r.id.split('-').pop()} gap</button>`).join('') || '<span class="muted">No gaps.</span>'}${p.removed.map((id) => `<button class="chip on" data-act="select" data-id="${id}">#${id.split('-').pop()} removed</button>`).join('')}</div></div></div>`;
}

export default {
  id: 'workshop', title: 'Data Preparation Workshop', demo: 'sorting',
  demoId: (ctx) => ({ junior: 'sorting', researcher: 'labels', senior: 'cleaning' })[ctx.level],
  render(ctx) {
    const parts = ctx.parts();
    const prep = ctx.progress.prep;
    const last = ctx.progress.runs[ctx.progress.runs.length - 1];
    const cases = ctx.progress.cases.slice(-2);
    const banner = last ? `<div class="improve">${dotBot('ok', 56)}<div><strong>Improve the machine.</strong> Last test: ${last.correct}/${last.total} right.${cases.length ? ` Your case notes: ${cases.map((c) => `<em>${esc(c.causeText)}</em> (${esc(c.truth)})`).join('; ')}.` : ' Visit the Investigation Room to find out why.'} Change one thing, then teach and test again. <button class="link" data-act="demo" data-id="improve">Show me</button></div></div>` : '';
    const rows = trainingRows(parts, resolved(prep, parts), cols(ctx).filter((c) => prep.features.includes(c.name))).rows;
    const problem = problemWith(rows, prep.features);
    const unsorted = ctx.level === 'junior' ? parts.box.filter((r) => !prep.include.includes(r.id)).length : 0;
    const extra = ctx.level === 'senior' ? `<p><button class="link" data-act="demo" data-id="split">Show me: why split the data?</button> · <button class="link" data-act="demo" data-id="features">Show me: choosing features</button></p>` : `<p><button class="link" data-act="demo" data-id="features">Show me: choosing clues</button></p>`;
    const why = problem || (unsorted ? `Sort ${unsorted} more picture${unsorted > 1 ? 's' : ''} first.` : '');
    return `${banner}${{ junior, researcher, senior }[ctx.level](ctx, parts)}${extra}
      <div class="next"><span class="muted">${why}</span><button class="btn big-btn" data-act="ready" ${why ? 'disabled' : ''}>To the Training Chamber →</button></div>`;
  },
  actions: {
    feature(ctx, el) {
      const p = ctx.progress.prep, f = el.dataset.id;
      p.features = p.features.includes(f) ? p.features.filter((x) => x !== f) : ctx.mission.features.filter((x) => x === f || p.features.includes(x));
      ctx.update();
    },
    hold(ctx, el) { ctx.ui.hold = el.dataset.id; ctx.update(); },
    drop(ctx, el) { ctx.actions.sort(ctx, ctx.ui.hold, el.dataset.id); },
    sort(ctx, id, label) {
      if (!id) return toast('Tap a picture first, then a basket.');
      const p = ctx.progress.prep;
      if (!p.include.includes(id)) p.include.push(id);
      p.labels[id] = label;
      ctx.ui.hold = null;
      if (truth(ctx, id).label !== label) toast('Dot tilts its head: “Are you sure? I will believe whatever you tell me.” Tap the card to take it out.');
      ctx.update();
    },
    unsort(ctx, el) {
      const p = ctx.progress.prep;
      p.include = p.include.filter((i) => i !== el.dataset.id);
      delete p.labels[el.dataset.id];
      ctx.update();
    },
    crate(ctx) { ctx.progress.crateOpen = true; ctx.update(); },
    use(ctx, el) {
      const p = ctx.progress.prep, id = el.dataset.id;
      p.include = p.include.includes(id) ? p.include.filter((i) => i !== id) : [...p.include, id];
      ctx.update();
    },
    relabel(ctx, el) {
      const p = ctx.progress.prep, id = el.dataset.id;
      const row = [...ctx.parts().box, ...ctx.parts().crate].find((r) => r.id === id);
      if (el.value === row.label) delete p.labels[id];
      else {
        p.labels[id] = el.value;
        if (row.fault === 'mislabel' && el.value === truth(ctx, id).label) ctx.award(['wrongLabel']);
      }
      ctx.update();
    },
    set(ctx, el) {
      const { key, v } = el.dataset;
      ctx.progress.prep[key] = Number.isNaN(Number(v)) ? v : Number(v);
      ctx.update();
    },
    axis(ctx, el) { ctx.ui[el.dataset.id] = el.value; ctx.update(); },
    select(ctx, el) { ctx.ui.sel = el.dataset.id; ctx.update(); },
    remove(ctx, el) {
      const p = ctx.progress.prep, id = el.dataset.id;
      p.removed = p.removed.includes(id) ? p.removed.filter((i) => i !== id) : [...p.removed, id];
      ctx.update();
    },
    demo(ctx, el) { demoFor(el.dataset.id); },
    ready(ctx) { ctx.go('training'); },
  },
};
