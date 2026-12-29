// Stage 12: the Researcher's Report, filled from what the child actually did.
import { esc, pct } from '../ui/dom.js';
import { specimen, icon } from '../ui/art.js';
import { confusion } from '../ui/plots.js';
import { experiment, goalMet } from '../core/mission.js';
import { score } from '../core/experiment.js';

const QUESTIONS = {
  junior: [['discovered', 'What did I discover?'], ['next', 'What would I show Dot next?']],
  researcher: [['why', 'Why did I choose those features?'], ['improve', 'How did I improve my model, and did it work?'], ['learnt', 'What did I learn about data?']],
  senior: [['justify', 'Justify your features, cleaning, split and model.'], ['limits', 'What are the strengths and limitations of your model and data?'], ['general', 'Did it generalise to unseen examples? What is your evidence?'], ['next', 'What would you investigate next?']],
};
const STARTERS = ['More different examples help Dot', 'Wrong baskets confuse Dot', 'Some clues are better than others', 'Dot can make mistakes'];

export const finalRun = (p) => p.runs.find((r) => r.n === p.final) || p.runs[p.runs.length - 1];

export function checklist(progress) {
  return [
    ['Investigated the data first', progress.discovered],
    ['Trained and tested on unseen examples', progress.runs.length > 0],
    ['Investigated a result with evidence', progress.cases.length > 0],
    ['Made a change and compared', progress.runs.length > 1],
    ['Explained thinking in own words', Object.values(progress.notes).some((v) => String(v).trim().length > 8)],
  ];
}

export default {
  id: 'report', title: 'Researcher’s Report', demo: null,
  render(ctx) {
    const p = ctx.progress, m = ctx.mission, level = ctx.level;
    const run = finalRun(p);
    if (!run) return '<p class="note">Finish some experiments first. Your report writes itself from them.</p>';
    const columns = ctx.data.spec.columns;
    const name = (f) => columns.find((c) => c.name === f).label.toLowerCase();
    const result = experiment(m, ctx.data, run.prep);
    const byLabel = m.labels.map((l) => `${icon(l)} ${esc(l)} × ${result.rows.filter((r) => r.label === l).length}`).join(' · ');
    const right = result.test.predictions.map((x, i) => ({ ...x, row: result.parts.test[i] })).filter((x) => x.actual === x.predicted);
    let body;
    if (level === 'junior') {
      body = `<h3>What did I teach my machine?</h3><p>To tell these apart: ${m.labels.map((l) => `${icon(l)} ${esc(l)}`).join(', ')}.</p>
        <h3>What examples did I use?</h3><p>${result.rows.length} pictures: ${byLabel}. Dot looked at ${run.features.map(name).join(', ')}.</p>
        <div class="strip">${result.rows.map((r) => specimen(r, ctx.data.spec)).join('')}</div>
        <h3>What did it recognise correctly?</h3><p>${run.correct} out of ${run.total}.</p><div class="strip">${right.map((x) => specimen(x.row, ctx.data.spec)).join('') || 'None yet.'}</div>`;
    } else {
      body = `<h3>${level === 'senior' ? 'Dataset and features' : 'What features did I choose?'}</h3><p>${level === 'senior' ? `${esc(ctx.data.spec.attribution)}<br>` : ''}Features: <b>${run.features.map(name).join(', ')}</b>.</p>
        <h3>${level === 'senior' ? 'Which model did I train?' : 'How did I train the machine?'}</h3><p>A ${esc(run.model)} trained on ${run.examples} examples (${byLabel}).${level === 'senior' ? ` Test share ${Math.round(run.prep.testFraction * 100)}%. Missing values: ${run.prep.missing === 'drop' ? 'rows dropped' : 'filled with the training median or commonest value'}. ${run.prep.removed.length} row(s) removed, ${Object.keys(run.prep.labels).length} relabelled.` : ''}</p>
        <h3>How well did it perform?</h3><p><b>${run.correct} of ${run.total}</b> unseen examples correct (${pct(run.accuracy)}). ${goalMet(m, run) ? 'Goal reached.' : 'Goal not reached.'}${level === 'senior' ? ` Training accuracy ${pct(run.trainAccuracy)}.` : ''}</p>${level === 'senior' ? confusion(run.matrix, m.labels) : ''}
        <h3>What mistakes did it make?</h3>${run.mistakes.length ? `<ul>${run.mistakes.slice(0, 10).map((x) => `<li>Said ${esc(x.predicted)} for a ${esc(x.actual)}${result.parts.test.find((r) => r.id === x.id)?.name ? ` (${esc(result.parts.test.find((r) => r.id === x.id).name)})` : ''}</li>`).join('')}${run.mistakes.length > 10 ? `<li>…and ${run.mistakes.length - 10} more</li>` : ''}</ul>` : '<p>None on this test set.</p>'}`;
    }
    body += `<h3>My experiments</h3><table class="runs"><tr><th>#</th><th>What changed</th><th>Unseen test</th>${level === 'senior' ? '<th>Training</th><th>Model</th>' : ''}</tr>${p.runs.map((r) => `<tr class="${r.n === run.n ? 'final-row' : ''}"><td>${r.n}${r.n === run.n ? ' ★' : ''}</td><td>${r.changes.map(esc).join('; ')}</td><td>${r.correct}/${r.total}</td>${level === 'senior' ? `<td>${pct(r.trainAccuracy)}</td><td>${esc(r.model)}</td>` : ''}</tr>`).join('')}</table>
      <h3>My case files</h3>${p.cases.length ? `<ul>${p.cases.map((c) => `<li>Experiment ${c.run}, ${esc(c.name)}: ${esc(c.causeText)}${c.cause === 'right' ? '' : c.supported ? ' (evidence supported it)' : ' (evidence ruled it out)'}</li>`).join('')}</ul>` : '<p>No cases filed.</p>'}`;
    if (level !== 'junior') {
      const s = p.sealed;
      body += `<h3>The sealed box</h3>${s ? `<p>On ${s.total} completely fresh examples, experiment ${s.run} scored <b>${s.correct}/${s.total}</b> (${pct(s.correct / s.total)}), compared with ${pct(s.testAccuracy)} on the test set.</p>` : p.done && m.id !== 'practice' ? `<p class="no-print">${result.parts.sealed.length} examples have never been seen by you or the model. You can open this once.</p><button class="btn" data-act="seal">🔓 Open the sealed box</button>` : '<p>Submit your results to open it.</p>'}`;
    }
    if (p.hypothesis) body += `<h3>My early prediction</h3><p>${esc(p.hypothesis)}</p>`;
    body += `<h3>In my own words</h3>${level === 'junior' ? `<div class="toolbar no-print">${STARTERS.map((t) => `<button class="chip ${p.notes.pick === t ? 'on' : ''}" data-act="starter" data-id="${esc(t)}">${t}</button>`).join('')}</div>${p.notes.pick ? `<p>✏️ ${esc(p.notes.pick)}</p>` : ''}` : ''}${QUESTIONS[level].map(([k, q]) => `<label class="field">${q}<textarea data-input="write" data-id="${k}" rows="3" maxlength="600">${esc(p.notes[k] || '')}</textarea><span class="print-only">${esc(p.notes[k] || '')}</span></label>`).join('')}
      <h3>Research process</h3><ul class="todo">${checklist(p).map(([t, ok]) => `<li>${ok ? '✅' : '⬜'} ${t}</li>`).join('')}</ul>
      <div class="teacher-box"><h4>Teacher comment</h4><div class="lines"></div></div>`;
    return `<div class="report"><header><h2>${m.icon} ${esc(m.title)}</h2><p>Researcher: <b>${esc(ctx.profile.name)}</b> · ${esc(ctx.profile.level)} level · ${new Date().toLocaleDateString('en-GB')}</p></header>${body}</div>
      <div class="next no-print"><button class="btn quiet" data-act="board">Mission board</button><button class="btn big-btn" data-act="print">🖨️ Print or save as PDF</button></div>`;
  },
  actions: {
    starter(ctx, el) { ctx.progress.notes.pick = el.dataset.id; ctx.update(); },
    write(ctx, el) { ctx.progress.notes[el.dataset.id] = el.value; ctx.save(); const span = el.nextElementSibling; if (span) span.textContent = el.value; },
    seal(ctx) {
      const run = finalRun(ctx.progress);
      const r = experiment(ctx.mission, ctx.data, run.prep);
      const s = score(r.model, r.parts.sealed, r.features, r.fill, ctx.mission.labels);
      ctx.progress.sealed = { run: run.n, correct: s.correct, total: s.total, testAccuracy: run.accuracy };
      ctx.award(['generalise']);
      ctx.update();
    },
    board(ctx) { ctx.go('board'); },
    print() { window.print(); },
  },
};
