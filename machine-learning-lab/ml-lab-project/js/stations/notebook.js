// The Research Notebook: discoveries, specimens, mission log and reports.
import { esc } from '../ui/dom.js';
import { DISCOVERIES } from '../content/discoveries.js';
import { missionsFor } from '../content/missions.js';
import { icon } from '../ui/art.js';
import { finalRun } from './report.js';

export default {
  id: 'notebook', title: 'Research Notebook', demo: null,
  render(ctx) {
    const pr = ctx.profile, list = missionsFor(pr.level);
    const found = pr.discoveries;
    const labels = list.filter((m) => pr.missions[m.id]?.done).flatMap((m) => m.labels);
    const ids = Object.keys(DISCOVERIES).filter((k) => pr.level !== 'junior' || !['overfit', 'generalise', 'cluster'].includes(k));
    return `<div class="notebook"><section><h3>💡 Discoveries (${found.filter((f) => ids.includes(f)).length}/${ids.length})</h3><div class="discoveries">${ids.map((k) => { const [e, t, d] = DISCOVERIES[k]; return found.includes(k) ? `<article><span>${e}</span><strong>${t}</strong><p>${d}</p></article>` : '<article class="unknown"><span>❔</span><strong>Not yet discovered</strong><p>Keep experimenting.</p></article>'; }).join('')}</div></section>
      <section><h3>🗂️ Specimens your machines learned</h3><p class="collection">${[...new Set(labels)].map((l) => `<span class="chip">${icon(l)} ${esc(l)}</span>`).join('') || '<span class="muted">Complete a mission to start your collection.</span>'}</p>
      <h3>📖 Mission log</h3><table class="runs"><tr><th>Mission</th><th>Experiments</th><th>Last result</th><th></th></tr>${list.map((m) => { const p = pr.missions[m.id], run = p && finalRun(p); return `<tr><td>${m.icon} ${esc(m.title)} ${p?.done ? '✅' : ''}</td><td>${p?.runs.length || 0}</td><td>${run ? `${run.correct}/${run.total}` : '—'}</td><td>${run ? `<button class="chip" data-act="report" data-id="${m.id}">Report</button>` : ''}</td></tr>`; }).join('')}</table>
      ${pr.cluster?.note ? `<h3>🫧 Cluster Garden note</h3><p>${esc(pr.cluster.note)}</p>` : ''}</section></div>`;
  },
  actions: {
    async report(ctx, el) { await ctx.setMission(el.dataset.id); ctx.go('report'); },
  },
};
