// Stage 5: a real model is fitted here, and what it learned is drawn.
import { esc, pct } from '../ui/dom.js';
import { dotBot, icon } from '../ui/art.js';
import { treeSvg, question } from '../ui/tree-view.js';
import { scatter, legend } from '../ui/plots.js';
import { signature } from '../core/mission.js';

function rules(tree, columns, prefix = []) {
  if (!tree.feature) return [`${prefix.length ? `If ${prefix.join(' and ')}, ` : ''}say <b>${icon(tree.label)} ${esc(tree.label)}</b>.`];
  const [a, b] = question(tree, columns);
  const q = `${a.toLowerCase()} ${b.replace('?', '')}`;
  return [...rules(tree.left, columns, [...prefix, esc(q)]), ...rules(tree.right, columns, [...prefix, `not (${esc(q)})`])];
}

export default {
  id: 'training', title: 'Training Chamber', demo: 'training',
  render(ctx) {
    const result = ctx.result();
    const junior = ctx.level === 'junior';
    if (!result) return `<div class="chamber">${dotBot('ok', 130)}<p class="lead">The examples are ready. Dot has not learned them yet.</p><button class="btn big-btn" data-act="train">${junior ? '🌱 Teach Dot' : '⚡ Train the model'}</button></div>`;
    if (result.problem) return `<p class="note">${esc(result.problem)}</p><button class="btn" data-act="back">← Back to the Workshop</button>`;
    const columns = ctx.data.spec.columns;
    const fresh = ctx.ui.fresh;
    let learned;
    if (result.model.type === 'tree') {
      learned = `<p>${junior ? 'Dot grew a question tree from your examples.' : `The algorithm chose each question by finding the split that best separates the labels. It grew <b>${result.model.leaves}</b> answer leaves, <b>${result.model.depth}</b> questions deep.`} ${result.model.tree.feature ? '' : 'It could not find any useful question, so it will always give the same answer!'}</p>${treeSvg(result.model.tree, columns, { animate: fresh })}${junior ? '' : `<details><summary>Read it as rules</summary><ul>${rules(result.model.tree, columns).map((r) => `<li>${r}</li>`).join('')}</ul></details>`}`;
    } else {
      const num = result.features.filter((f) => f.type === 'number');
      learned = `<p>Nearest neighbours does not build rules. It <b>stores</b> all ${result.rows.length} examples, rescales the numbers, and lets the ${result.model.k} closest ones vote.</p>${num.length >= 2 ? `${legend(ctx.mission.labels)}${scatter(result.rows.map((r) => ({ x: r[num[0].name], y: r[num[1].name], series: ctx.mission.labels.indexOf(r.label), id: r.id, title: r.label })), { xLabel: num[0].label, yLabel: num[1].label })}` : ''}`;
    }
    return `<div class="trained">${dotBot('happy', 80)}<div><p class="lead">${junior ? `Dot looked at ${result.rows.length} pictures.` : `Trained on ${result.rows.length} examples using ${result.features.map((f) => esc(f.label.toLowerCase())).join(', ')}.`}</p>${ctx.level === 'senior' ? `<p>Score on its own training examples: <b>${pct(result.onTraining.accuracy)}</b>. <span class="muted">This says nothing yet about new data.</span></p>` : ''}</div></div>${learned}
      <div class="next"><button class="btn quiet" data-act="back">← Change the examples</button><button class="btn big-btn" data-act="test">To the Testing Arena →</button></div>`;
  },
  after(ctx) { ctx.ui.fresh = false; },
  actions: {
    train(ctx) { ctx.progress.trainedSig = signature(ctx.progress.prep); ctx.ui.fresh = true; ctx.update(); },
    back(ctx) { ctx.go('workshop'); },
    test(ctx) { ctx.go('testing'); },
  },
};
