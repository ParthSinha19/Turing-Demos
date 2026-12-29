// Stage 6: predictions on examples the model has never seen.
import { esc, pct } from '../ui/dom.js';
import { specimen, icon, dotBot } from '../ui/art.js';
import { confusion } from '../ui/plots.js';
import { recordRun, signature, goalMet } from '../core/mission.js';

export default {
  id: 'testing', title: 'Testing Arena', demo: 'testing',
  render(ctx) {
    const r = ctx.result();
    if (!r || r.problem) return '<p class="note">Train the model first.</p><button class="btn" data-act="train">← Training Chamber</button>';
    const level = ctx.level;
    const sig = signature(ctx.progress.prep);
    const all = ctx.progress.testedSig === sig;
    const total = r.test.predictions.length;
    const shown = all ? total : ctx.ui.sig === sig ? ctx.ui.shown || 0 : 0;
    const big = total > 30;
    const card = (p, i) => {
      const row = r.parts.test[i], ok = p.actual === p.predicted;
      return `<div class="test-card ${ok ? 'ok' : 'no'} ${!all && i === shown - 1 ? 'pop' : ''}">${specimen(row, ctx.data.spec, level === 'senior')}<div>Dot says <b>${icon(p.predicted)} ${esc(p.predicted)}</b></div><div>${ok ? '✅ Correct' : `🔍 It was <b>${esc(p.actual)}</b>`}</div>${row.name ? `<small>${esc(row.name)}</small>` : ''}</div>`;
    };
    const next = r.parts.test[shown];
    let out = `<p>${total} examples that were <b>never</b> used for training.</p>`;
    if (!all && !big && next) out += `<div class="arena">${dotBot('ok', 100)}<div class="mystery">${specimen(next, ctx.data.spec, true)}<p class="lead">What will Dot say? <span class="muted">Guess first!</span></p></div></div>`;
    if (!all) out += `<div class="next">${big ? '' : '<button class="btn big-btn" data-act="one">Ask Dot</button>'}<button class="btn ${big ? 'big-btn' : 'quiet'}" data-act="all">${big ? `Evaluate all ${total}` : 'Show them all'}</button></div>`;
    if (all) {
      const t = r.test, runs = ctx.progress.runs, prev = runs[runs.length - 2], cur = runs[runs.length - 1];
      const met = goalMet(ctx.mission, t);
      out += `<div class="score ${met ? 'met' : ''}">${dotBot(met ? 'happy' : 'sad', 90)}<div><strong>${t.correct} / ${t.total}</strong><span>${level === 'junior' ? 'right answers' : `${pct(t.accuracy)} accuracy`}</span><p>${met ? '🎯 Research goal reached!' : 'Not at the goal yet. The mistakes are your clues.'}</p></div></div>`;
      if (prev) out += `<div class="compare"><div><small>Experiment ${prev.n}</small><strong>${prev.correct}/${prev.total}</strong></div><span>→</span><div class="${cur.correct > prev.correct ? 'up' : cur.correct < prev.correct ? 'down' : ''}"><small>Experiment ${cur.n}</small><strong>${cur.correct}/${cur.total}</strong></div><ul>${cur.changes.map((c) => `<li>${esc(c)}</li>`).join('')}</ul></div>`;
      out += `<table class="per-class"><tr><th>Kind</th><th>Right</th>${level === 'senior' ? '<th>Recall</th><th>Precision</th>' : ''}</tr>${t.perClass.map((c) => `<tr><th>${icon(c.label)} ${esc(c.label)}</th><td>${c.correct} of ${c.total}</td>${level === 'senior' ? `<td>${c.recall === null ? '—' : pct(c.recall)}</td><td>${c.precision === null ? '—' : pct(c.precision)}</td>` : ''}</tr>`).join('')}</table>`;
      if (level === 'senior') {
        const gap = r.onTraining.accuracy - t.accuracy;
        const base = Math.max(...t.perClass.map((c) => c.total)) / t.total;
        out += `<p>Training ${pct(r.onTraining.accuracy)} vs test ${pct(t.accuracy)}: a gap of <b>${Math.round(gap * 100)} points</b>${gap > 0.15 ? ', a sign of overfitting' : ''}. Always guessing the commonest class would score ${pct(base)}.</p>${confusion(t.matrix, t.labels)}`;
        if (runs.length >= 3) out += '<p class="note">You have tested several times against this same test set. Choosing settings to suit it can make the score flattering. That is why a sealed set waits in your report.</p>';
      }
      const wrong = t.predictions.length - t.correct;
      out += `<div class="next"><button class="btn big-btn" data-act="investigate">${wrong ? `🔎 Investigate ${wrong} mistake${wrong > 1 ? 's' : ''}` : '🔎 Investigation Room'} →</button></div>`;
    }
    const cards = r.test.predictions.slice(0, shown).map(card).join('');
    return out + (big && all ? `<details><summary>See every prediction</summary><div class="test-grid">${cards}</div></details>` : `<div class="test-grid">${cards}</div>`);
  },
  actions: {
    one(ctx) { const sig = signature(ctx.progress.prep); ctx.ui.shown = (ctx.ui.sig === sig ? ctx.ui.shown || 0 : 0) + 1; ctx.ui.sig = sig; this.finish(ctx, ctx.ui.shown); },
    all(ctx) { this.finish(ctx, Infinity); },
    finish(ctx, shown) {
      const r = ctx.result();
      if (shown >= r.test.predictions.length) ctx.award(recordRun(ctx.mission, ctx.progress, r, ctx.data));
      ctx.update();
    },
    train(ctx) { ctx.go('training'); },
    investigate(ctx) { ctx.go('investigate'); },
  },
};
