// Stages 2, 10, 11: mission board and briefings.
import { esc, speak } from '../ui/dom.js';
import { missionsFor } from '../content/missions.js';
import { goalText } from '../core/mission.js';
import { fern } from '../ui/art.js';

export function unlocked(profile, mission) {
  if (profile.unlockAll || mission.id === 'practice') return true;
  const list = missionsFor(mission.level);
  const i = list.findIndex((m) => m.id === mission.id);
  return list.slice(0, i).every((m) => profile.missions[m.id]?.done);
}

export default {
  id: 'board', title: 'Mission Board', demo: null,
  render(ctx) {
    const list = missionsFor(ctx.profile.level);
    const cards = list.map((m, i) => {
      const p = ctx.profile.missions[m.id], open = unlocked(ctx.profile, m);
      const status = p?.done ? '✅ Complete' : !open ? '🔒 Locked' : p?.briefed ? '⏳ In progress' : '✨ New';
      return `<button class="mission-card ${ctx.mission?.id === m.id ? 'on' : ''} ${m.final ? 'final' : ''}" data-act="pick" data-id="${m.id}" ${open ? '' : 'disabled'}><span class="big">${m.icon}</span><small>${m.final ? 'Final challenge' : `Mission ${i + 1}`}</small><strong>${esc(m.title)}</strong><em>${status}</em></button>`;
    }).join('');
    const m = ctx.mission;
    const brief = !m ? '<p class="lead">Choose a mission card.</p>' : `<div class="brief">${fern()}<div><h3>${m.icon} ${esc(m.title)}</h3><p class="lead">“${esc(m.brief)}” <button class="say" data-act="say" aria-label="Read aloud">🔊</button></p>
      <dl><dt>🎯 Teach the machine to</dt><dd>${esc(m.need)}</dd><dt>📦 You have</dt><dd>${esc(m.have)}</dd><dt>🏁 Success</dt><dd>${esc(goalText(m, ctx.data?.rows.filter((r) => r.pool === 'test').length))}</dd>
      <dt>✔️ To finish</dt><dd>Test, solve a case, make a change, test again, then submit. If the goal is not reached, three experiments also count: careful research matters most.</dd></dl>
      ${m.final ? '<p class="note">This is your independent challenge. Fern will give fewer hints.</p>' : ''}
      <button class="btn big-btn" data-act="accept">${ctx.progress.briefed ? 'Carry on' : 'Accept mission'} →</button></div></div>`;
    return `<div class="board">${cards}</div>${brief}`;
  },
  actions: {
    pick(ctx, el) { ctx.setMission(el.dataset.id); },
    say(ctx) { speak(`${ctx.mission.title}. ${ctx.mission.brief}`); },
    accept(ctx) { const p = ctx.progress; p.briefed = true; ctx.save(); ctx.go(p.done ? 'report' : p.discovered ? 'workshop' : 'discovery'); },
  },
};
