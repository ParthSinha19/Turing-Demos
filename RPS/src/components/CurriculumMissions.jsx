import React, { useState } from 'react';
import curriculum from '../data/curriculum.json';
import { useBotStore } from '../context/BotStoreContext.jsx';
import FizzSays from './FizzSays.jsx';
import Icon, { Star } from './Icons.jsx';
import { MASCOT_NAME } from '../config/brand.js';
import { line } from '../data/fizzLines.js';

const COLORS = ['#ffc93c', '#ff8fa3', '#5fe3cf', '#8ab8ff', '#c3b4ff', '#ffb36b'];
const TABS = [
  { id: 'idea', label: 'Big idea', icon: 'bulb' },
  { id: 'do', label: 'Do it', icon: 'wrench' },
  { id: 'challenges', label: 'Challenges', icon: 'target' },
  { id: 'hints', label: 'Hints', icon: 'search' },
  { id: 'check', label: 'Check it', icon: 'check' },
  { id: 'teacher', label: 'For teachers', icon: 'clipboard' }
];
const YEARS = ['3', '4', '5', '6'];

function loadYear() {
  try {
    const y = localStorage.getItem('rps_year');
    return YEARS.includes(y) ? y : '4';
  } catch {
    return '4';
  }
}

/** A big tickable card. Ticking a star plays a tiny pop. */
function Checklist({ items, values, onToggle, color = '#ffc93c' }) {
  return (
    <ul className="space-y-2.5">
      {items.map((item) => {
        const title = typeof item === 'string' ? item : item.title;
        const task = typeof item === 'string' ? null : item.task;
        const acceptance = typeof item === 'string' ? null : item.acceptance;
        const done = Boolean(values?.[title]);
        return (
          <li key={title}>
            <button
              type="button"
              role="checkbox"
              aria-checked={done}
              onClick={() => onToggle(title, !done)}
              className={`w-full flex items-start gap-3 text-left rounded-2xl border-[3px] border-ink p-3.5 transition-[transform,background-color] duration-150 ease-out active:scale-[0.98] ${done ? 'bg-[#d9fbf5]' : 'bg-white hover:bg-sun/15'}`}
            >
              <span key={String(done)} className={`mt-0.5 ${done ? 'star-pop' : ''}`}>
                <Star size={34} filled={done} />
              </span>
              <span className="min-w-0">
                <span className={`block font-display font-extrabold text-lg leading-tight ${done ? 'opacity-70' : ''}`}>{title}</span>
                {task && <span className="block font-bold text-ink-2 mt-1">{task}</span>}
                {acceptance && (
                  <span className="block text-sm font-extrabold mt-1.5">
                    <span className="pill !py-0 !text-xs mr-1.5" style={{ background: color }}>Done when</span>
                    {acceptance}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function Ring({ value, total, color, children }) {
  const r = 28;
  const c = 2 * Math.PI * r;
  const frac = total ? value / total : 0;
  return (
    <span className="relative inline-grid place-items-center w-[72px] h-[72px]">
      <svg viewBox="0 0 72 72" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="36" cy="36" r={r} fill="#fff" stroke="rgba(27,37,89,0.15)" strokeWidth="7" />
        <circle cx="36" cy="36" r={r} fill="none" stroke={color} strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - frac)} style={{ transition: 'stroke-dashoffset 500ms cubic-bezier(0.23,1,0.32,1)' }} />
      </svg>
      <span className="relative font-display font-extrabold text-2xl">{children}</span>
    </span>
  );
}

export default function CurriculumMissions({ onNavigate, sound }) {
  const { progress, markMissionItem } = useBotStore();
  const [openNumber, setOpenNumber] = useState(curriculum.missions[0].number);
  const [tab, setTab] = useState('idea');
  const [year, setYear] = useState(loadYear);
  const [hintCount, setHintCount] = useState({});

  const mission = curriculum.missions.find((m) => m.number === openNumber) || curriculum.missions[0];
  const color = COLORS[(mission.number - 1) % COLORS.length];

  const stats = (m) => {
    const p = progress[m.number] || {};
    const ch = m.botBuildingChallenges.filter((i) => p.challenges?.[i.title]).length;
    const ev = m.assessmentEvidence.filter((i) => p.evidence?.[i]).length;
    return { ch, chTotal: m.botBuildingChallenges.length, ev, evTotal: m.assessmentEvidence.length };
  };
  const totalStars = curriculum.missions.reduce((n, m) => n + stats(m).ch, 0);
  const maxStars = curriculum.missions.reduce((n, m) => n + m.botBuildingChallenges.length, 0);

  const toggle = (section) => (title, checked) => {
    markMissionItem(mission.number, section, title, checked);
    sound?.play(checked ? 'star' : 'tick');
  };

  const chooseYear = (y) => {
    setYear(y);
    try {
      localStorage.setItem('rps_year', y);
    } catch {
      /* ignore */
    }
  };

  const onTabKey = (e) => {
    const i = TABS.findIndex((t) => t.id === tab);
    if (e.key === 'ArrowRight') setTab(TABS[(i + 1) % TABS.length].id);
    else if (e.key === 'ArrowLeft') setTab(TABS[(i + TABS.length - 1) % TABS.length].id);
    else return;
    e.preventDefault();
  };

  const s = stats(mission);
  const hints = hintCount[mission.number] || 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
        <div>
          <h2 className="font-display font-extrabold text-4xl">{curriculum.title}</h2>
          <p className="text-ink-2 font-bold">Six missions for Years 3 to 6.</p>
        </div>
        <div className="card-soft px-4 py-2 flex items-center gap-2" aria-label={`${totalStars} of ${maxStars} stars collected`}>
          <Star size={32} />
          <span className="font-display font-extrabold text-2xl">{totalStars}<span className="text-ink-3">/{maxStars}</span></span>
          <span className="font-extrabold text-sm text-ink-2">stars</span>
        </div>
      </div>

      <FizzSays mood={totalStars === maxStars && maxStars > 0 ? 'excited' : 'happy'} className="mb-6">
        {line('missions', MASCOT_NAME)}
      </FizzSays>

      {/* Mission map */}
      <div className="scroll-x -mx-4 px-4 pb-2 mb-4">
        <ol className="flex gap-3 sm:gap-4 min-w-max sm:min-w-0 sm:grid sm:grid-cols-6">
          {curriculum.missions.map((m, i) => {
            const st = stats(m);
            const active = m.number === openNumber;
            const done = st.ch === st.chTotal && st.ev === st.evTotal;
            return (
              <li key={m.id} className="w-[104px] sm:w-auto">
                <button
                  type="button"
                  onClick={() => {
                    setOpenNumber(m.number);
                    setTab('idea');
                  }}
                  aria-current={active ? 'true' : undefined}
                  className={`rise w-full flex flex-col items-center gap-1.5 rounded-3xl border-[3px] border-ink px-2 pt-3 pb-2.5 transition-[transform,background-color] duration-150 ease-out active:scale-[0.97] ${active ? 'bg-white shadow-[0_6px_0_#1b2559] -translate-y-1' : 'bg-white/70 shadow-[0_3px_0_rgba(27,37,89,0.5)] hover:bg-white'}`}
                  style={{ '--i': i }}
                >
                  <Ring value={st.ch} total={st.chTotal} color={COLORS[i % COLORS.length]}>{done ? <Icon name="check" size={28} strokeWidth={4} /> : m.number}</Ring>
                  <span className="font-display font-bold text-sm leading-tight text-center line-clamp-2 min-h-[2.2em]">{m.title}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>

      {/* Mission panel */}
      <section key={mission.id} className="card overflow-hidden page-enter" aria-labelledby="mission-title">
        <div className="px-5 py-4 border-b-[3px] border-ink flex flex-wrap items-center gap-4" style={{ background: color }}>
          <span className="grid place-items-center w-14 h-14 rounded-2xl bg-white border-[3px] border-ink font-display font-extrabold text-3xl shrink-0">{mission.number}</span>
          <div className="min-w-0 flex-1">
            <h3 id="mission-title" className="font-display font-extrabold text-2xl sm:text-3xl">{mission.title}</h3>
            <p className="font-extrabold">{mission.bigQuestion}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="pill"><Icon name="sparkle" size={14} /> {mission.durationMinutes} minutes</span>
            <span className="pill">{s.ch}/{s.chTotal} stars</span>
          </div>
        </div>

        <div className="px-3 sm:px-5 pt-4">
          <div role="tablist" aria-label="Mission sections" onKeyDown={onTabKey} className="scroll-x flex gap-2 pb-2">
            {TABS.map((t) => (
              <button
                key={t.id}
                role="tab"
                id={`tab-${t.id}`}
                aria-selected={tab === t.id}
                aria-controls="mission-panel"
                tabIndex={tab === t.id ? 0 : -1}
                type="button"
                onClick={() => setTab(t.id)}
                className="chip shrink-0"
              >
                <Icon name={t.icon} size={18} /> {t.label}
              </button>
            ))}
          </div>
        </div>

        <div id="mission-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} key={`${mission.id}-${tab}`} className="px-5 pb-6 pt-3 fade space-y-6">
          {tab === 'idea' && (
            <>
              <p className="text-xl font-bold leading-relaxed">{mission.childExplanation}</p>
              <div>
                <h4 className="panel-title mb-2">I can…</h4>
                <ul className="space-y-1.5">
                  {mission.learningObjectives.map((o) => (
                    <li key={o} className="flex gap-2.5 font-bold">
                      <span className="grid place-items-center w-6 h-6 mt-0.5 rounded-full bg-mint border-2 border-ink shrink-0"><Icon name="check" size={14} strokeWidth={4} /></span>
                      {o}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <h4 className="panel-title mb-2">Key words</h4>
                <div className="grid sm:grid-cols-2 gap-3">
                  {mission.keyVocabulary.map((w, i) => (
                    <div key={w.term} className="rise rounded-2xl border-[3px] border-ink bg-[#fffbe8] p-3" style={{ '--i': i }}>
                      <div className="font-display font-extrabold text-lg text-grape-d">{w.term}</div>
                      <div className="font-bold text-ink-2">{w.meaning}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {tab === 'do' && (
            <>
              <div className="rounded-2xl border-[3px] border-ink bg-sun/30 p-4">
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="field-label !mb-0">Your year group</span>
                  <div className="flex gap-1.5" role="group" aria-label="Year group">
                    {YEARS.map((y) => (
                      <button key={y} type="button" className="chip !min-h-[38px] !px-3" aria-pressed={year === y} onClick={() => chooseYear(y)}>Year {y}</button>
                    ))}
                  </div>
                </div>
                <p className="font-bold">{mission.yearAdaptations[year]}</p>
              </div>
              <ol className="space-y-3">
                {mission.practicalActivities.map((a, i) => (
                  <li key={a} className="flex gap-3 items-start">
                    <span className="grid place-items-center w-9 h-9 rounded-full bg-grape text-white border-[3px] border-ink font-display font-extrabold shrink-0">{i + 1}</span>
                    <span className="font-bold pt-1">{a}</span>
                  </li>
                ))}
              </ol>
              <div className="flex flex-wrap gap-3 pt-1">
                <button type="button" className="btn btn-sun" onClick={() => onNavigate('workshop')}><Icon name="wrench" size={22} /> Go and build it</button>
                <button type="button" className="btn btn-primary" onClick={() => onNavigate('arena')}><Icon name="play" size={22} /> Test it</button>
                <button type="button" className="btn btn-mint" onClick={() => onNavigate('training')}><Icon name="flask" size={22} /> Train it</button>
              </div>
            </>
          )}

          {tab === 'challenges' && (
            <>
              <p className="font-bold text-ink-2">Tick a star when you finish a challenge.</p>
              <Checklist items={mission.botBuildingChallenges} values={progress[mission.number]?.challenges} onToggle={toggle('challenges')} color={color} />
            </>
          )}

          {tab === 'hints' && (
            <>
              <p className="font-bold text-ink-2">Stuck? Reveal one hint at a time. Try each one before you open the next.</p>
              <ul className="space-y-2.5">
                {mission.hints.slice(0, hints).map((h, i) => (
                  <li key={h} className="pop flex gap-3 items-start rounded-2xl border-[3px] border-ink bg-[#fff8dc] p-3.5">
                    <Icon name="bulb" size={26} className="mt-0.5" />
                    <span className="font-bold"><span className="font-display font-extrabold">Hint {i + 1}: </span>{h}</span>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-3">
                {hints < mission.hints.length && (
                  <button type="button" className="btn btn-sun" onClick={() => { setHintCount((p) => ({ ...p, [mission.number]: hints + 1 })); sound?.play('tick'); }}>
                    <Icon name="bulb" size={22} /> {hints === 0 ? 'Show me a hint' : `Next hint (${hints}/${mission.hints.length})`}
                  </button>
                )}
                {hints > 0 && (
                  <button type="button" className="btn btn-sm" onClick={() => setHintCount((p) => ({ ...p, [mission.number]: 0 }))}>Hide hints</button>
                )}
              </div>
            </>
          )}

          {tab === 'check' && (
            <>
              <div>
                <h4 className="panel-title mb-2">I know I've done it when…</h4>
                <ul className="space-y-1.5">
                  {mission.successCriteria.map((c) => (
                    <li key={c} className="flex gap-2.5 font-bold">
                      <Icon name="target" size={22} className="mt-0.5 text-grape" /> {c}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="grid md:grid-cols-3 gap-3">
                <div className="rounded-2xl border-[3px] border-ink bg-[#d9fbf5] p-4">
                  <h4 className="font-display font-extrabold text-lg mb-1">What went well</h4>
                  <p className="font-bold text-sm">{mission.feedback.correct}</p>
                </div>
                <div className="rounded-2xl border-[3px] border-ink bg-[#fff3c9] p-4">
                  <h4 className="font-display font-extrabold text-lg mb-1">Try again</h4>
                  <p className="font-bold text-sm">{mission.feedback.tryAgain}</p>
                </div>
                <div className="rounded-2xl border-[3px] border-ink bg-[#ece8ff] p-4">
                  <h4 className="font-display font-extrabold text-lg mb-1">Think about it</h4>
                  <p className="font-bold text-sm">{mission.feedback.reflection}</p>
                </div>
              </div>
              <div>
                <h4 className="panel-title mb-2">Super challenges</h4>
                <ul className="space-y-1.5">
                  {mission.extensionTasks.map((t) => (
                    <li key={t} className="flex gap-2.5 font-bold"><Star size={24} /> {t}</li>
                  ))}
                </ul>
              </div>
            </>
          )}

          {tab === 'teacher' && (
            <>
              <div>
                <h4 className="panel-title mb-1">Assessment evidence <span className="text-ink-3 text-base">({s.ev}/{s.evTotal})</span></h4>
                <p className="text-sm font-bold text-ink-2 mb-2">Tick each item when the learner's work has been reviewed or recorded.</p>
                <Checklist items={mission.assessmentEvidence} values={progress[mission.number]?.evidence} onToggle={toggle('evidence')} color={color} />
              </div>
              <div>
                <h4 className="panel-title mb-2">Year-group adaptations</h4>
                <div className="grid sm:grid-cols-2 gap-3">
                  {Object.entries(mission.yearAdaptations).map(([y, a]) => (
                    <div key={y} className={`rounded-2xl border-[3px] border-ink p-3 ${y === year ? 'bg-sun/35' : 'bg-white'}`}>
                      <div className="font-display font-extrabold">Year {y}</div>
                      <p className="font-bold text-sm text-ink-2">{a}</p>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
