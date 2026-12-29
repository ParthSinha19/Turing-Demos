// Stage 7: why did the model get it wrong? Theories are checked against the training data.
import { esc, toast, dialog } from '../ui/dom.js';
import { specimen, icon, dotBot } from '../ui/art.js';
import { treeSvg } from '../ui/tree-view.js';
import { diagnose, CAUSES, canSubmit, signature } from '../core/mission.js';
import { train, predict, trainingRows } from '../core/experiment.js';
import { walkTree } from '../ml/tree.js';
import { predictKnn } from '../ml/knn.js';

const value = (v) => (v === null ? 'missing' : v);

export function submitPanel(ctx) {
  if (ctx.progress.done) return '<div class="next"><span>✅ Results submitted.</span><button class="btn big-btn" data-act="report">Open the report →</button></div>';
  const s = canSubmit(ctx.mission, ctx.progress);
  return `<div class="next"><span class="muted">${s.ok ? 'Your research is ready.' : `Still to do: ${s.reasons.join(' · ')}`}</span><button class="btn quiet" data-act="improve">🔧 Improve the machine</button><button class="btn big-btn" data-act="submit" ${s.ok ? '' : 'disabled'}>📨 Submit results</button></div>`;
}

export default {
  id: 'investigate', title: 'Investigation Room', demo: 'investigation',
  render(ctx) {
    const r = ctx.result();
    if (!r || r.problem || ctx.progress.testedSig !== signature(ctx.progress.prep)) return '<p class="note">Test the current model first, then come back with its results.</p><button class="btn" data-act="test">← Testing Arena</button>';
    const columns = ctx.data.spec.columns;
    const preds = r.test.predictions.map((p, i) => ({ ...p, row: r.parts.test[i] }));
    const wrong = preds.filter((p) => p.actual !== p.predicted);
    const list = wrong.length ? wrong : preds.slice(0, 6);
    const sel = list.find((p) => p.id === ctx.ui.sel);
    let out = `<p class="lead">${wrong.length ? `Case files: ${wrong.length} mistake${wrong.length > 1 ? 's' : ''}. Pick one.` : 'No mistakes this time! A good researcher still checks <em>why</em> it was right. Pick one.'}</p>
      <div class="casefiles">${list.map((p) => `<button class="spec ${ctx.ui.sel === p.id ? 'on' : ''}" data-act="open" data-id="${p.id}">${specimen(p.row, ctx.data.spec)}<span>${p.actual === p.predicted ? '✅' : '❓'} ${esc(p.row.name || p.actual)}</span></button>`).join('')}</div>`;
    if (sel) {
      const row = sel.row, ok = sel.actual === sel.predicted;
      const d = ctx.ui.verdict?.id === sel.id ? ctx.ui.verdict : null;
      const near = diagnose('unseen', r, row).near;
      let how;
      if (r.model.type === 'tree') how = `<h4>The questions Dot asked</h4>${treeSvg(r.model.tree, columns, { path: walkTree(r.model.tree, row) })}`;
      else how = `<h4>The neighbours that voted</h4><p>${predictKnn(r.model.knn, row).near.map((n) => `<span class="chip">${icon(n.row.label)} ${esc(n.row.label)} (distance ${n.d.toFixed(2)})</span>`).join(' ')}</p>`;
      const table = (rows) => `<div class="scroll"><table class="evidence"><tr><th></th>${r.features.map((f) => `<th>${esc(f.label)}</th>`).join('')}<th>Label</th></tr><tr class="case"><th>This case</th>${r.features.map((f) => `<td>${esc(value(row[f.name]))}</td>`).join('')}<td>${esc(sel.actual)}</td></tr>${rows.map((n) => `<tr class="${d && d.wrongIds.includes(n.id) ? 'badlabel' : ''}"><th>${esc(n.name || 'Training')}</th>${r.features.map((f) => `<td class="${n[f.name] === row[f.name] ? 'match' : ''}">${esc(value(n[f.name]))}</td>`).join('')}<td>${esc(n.label)}${d && d.wrongIds.includes(n.id) ? ' ⚠️ wrong!' : ''}</td></tr>`).join('')}</table></div>`;
      out += `<div class="casebook"><div class="verdict">${specimen(row, ctx.data.spec)}<div><h3>${esc(row.name || 'Unnamed specimen')}</h3><p>Dot said <b>${icon(sel.predicted)} ${esc(sel.predicted)}</b>. ${ok ? 'It was right.' : `It was really <b>${icon(sel.actual)} ${esc(sel.actual)}</b>.`}</p></div>${dotBot(ok ? 'happy' : 'sad', 70)}</div>
        ${how}
        <h4>The training examples most like it</h4>${table(near)}
        ${ctx.level === 'junior' ? '' : `<h4>What if a clue were hidden?</h4>${r.features.length < 2 ? '<p class="muted">Dot only uses one feature.</p>' : `<button class="btn quiet" data-act="whatif">Retrain without each feature and ask again</button>${ctx.ui.whatif === sel.id ? `<ul>${r.features.map((f) => { const rest = r.features.filter((x) => x !== f); const t = trainingRows(r.parts, { ...ctx.progress.prep, include: r.rows.map((x) => x.id) }, rest); const m = train(t.rows, rest, ctx.progress.prep); return `<li>Without <b>${esc(f.label.toLowerCase())}</b>: “${esc(predict(m, row, rest, t.fill).predicted)}”</li>`; }).join('')}</ul>` : ''}`}`}
        ${ok ? `<button class="btn" data-act="confirm" data-id="${sel.id}">📌 Record what made this one easy</button>` : `<h4>Your theory: why did this happen?</h4><div class="causes">${Object.entries(CAUSES).map(([k, v]) => `<button class="chip ${d?.cause === k ? 'on' : ''}" data-act="cause" data-id="${k}">${v}</button>`).join('')}</div>
        ${d ? `<p class="evidence-result ${d.supported ? 'yes' : 'no'}">${d.supported ? '🟢' : '🟠'} ${esc(d.text)}${d.supported ? '' : ' Good scientists test theories and rule them out. Try another, or note that it is an unusual example.'}</p><button class="btn" data-act="file" data-id="${sel.id}">📌 File this case</button>` : ''}`}
      </div>`;
    }
    if (ctx.progress.cases.length) out += `<h4>Filed cases</h4><ul>${ctx.progress.cases.map((c) => `<li>${esc(c.name)}: ${esc(c.causeText)}${c.supported ? ' ✓ supported' : ' (ruled out)'}</li>`).join('')}</ul>`;
    return out + submitPanel(ctx);
  },
  actions: {
    open(ctx, el) { ctx.ui.sel = el.dataset.id; ctx.ui.verdict = null; ctx.ui.whatif = null; ctx.update(); },
    whatif(ctx) { ctx.ui.whatif = ctx.ui.sel; ctx.update(); },
    cause(ctx, el) {
      const r = ctx.result();
      const row = r.parts.test.find((x) => x.id === ctx.ui.sel);
      const found = diagnose(el.dataset.id, r, row);
      ctx.ui.verdict = { ...found, id: row.id, cause: el.dataset.id };
      if (found.supported && el.dataset.id === 'label') ctx.award(['wrongLabel']);
      if (found.supported && el.dataset.id === 'unseen') ctx.award(['gap']);
      ctx.update();
    },
    file(ctx, el) {
      const row = ctx.result().parts.test.find((x) => x.id === el.dataset.id), v = ctx.ui.verdict;
      ctx.progress.cases.push({ run: ctx.progress.runs.length, truth: row.label, name: row.name || `a ${row.label}`, cause: v.cause, causeText: CAUSES[v.cause], supported: v.supported, evidence: v.text });
      ctx.ui.verdict = null;
      toast('Case filed in your notebook.');
      ctx.update();
    },
    confirm(ctx, el) {
      const row = ctx.result().parts.test.find((x) => x.id === el.dataset.id);
      ctx.progress.cases.push({ run: ctx.progress.runs.length, truth: row.label, name: row.name || `a ${row.label}`, cause: 'right', causeText: 'Checked a correct answer: the training examples were similar', supported: true, evidence: '' });
      ctx.update();
    },
    improve(ctx) { ctx.go('workshop'); },
    test(ctx) { ctx.go('testing'); },
    report(ctx) { ctx.go('report'); },
    submit(ctx) {
      const run = [...ctx.progress.runs].reverse().find((x) => signature(x.prep) === ctx.progress.testedSig);
      ctx.progress.final = run ? run.n : ctx.progress.runs.length;
      ctx.progress.done = true;
      ctx.save();
      if (ctx.mission.id === 'practice') {
        dialog(`${dotBot('happy', 100)}<h3>You know the whole loop!</h3><p>Explore, prepare, train, test, investigate, improve. One last stop: walk to your Research Notebook.</p>`, [{ label: 'Follow the footprints', run: () => ctx.go('notebook') }]);
        return;
      }
      dialog(`${dotBot('happy', 100)}<h3>Mission complete!</h3><p>A new part of the Glasshouse has bloomed.${ctx.mission.final ? ' You have finished the Classification Challenge.' : ' A new mission is waiting on the board.'}</p>`, [{ label: 'Write my report', run: () => ctx.go('report') }]);
    },
  },
};
