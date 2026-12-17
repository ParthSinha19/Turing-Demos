import React, { Suspense, lazy, useMemo, useState } from 'react';
import { ComparisonEngine } from '../engine/simulation/index.js';
import { useBotStore } from '../context/BotStoreContext.jsx';
import { buildLiveBot, BASELINE_FACTORIES } from '../utils/botFactory.js';
const SceneCanvas = lazy(() => import('../three/SceneCanvas.jsx'));
import FizzSays from './FizzSays.jsx';
import Icon from './Icons.jsx';
import { MASCOT_NAME } from '../config/brand.js';
import { line } from '../data/fizzLines.js';

const PodiumScene = lazy(() => import('../three/PodiumScene.jsx'));

const MEDALS = ['#ffc93c', '#d5deec', '#f2a766'];

function PodiumFallback({ top }) {
  return (
    <div className="h-full flex items-end justify-center gap-3 pb-2">
      {[1, 0, 2].map((i) => top[i] && (
        <div key={i} className="w-24 rounded-t-2xl border-[3px] border-ink" style={{ height: 70 + (2 - i) * 40, background: MEDALS[i] }} />
      ))}
    </div>
  );
}

export default function PerformanceComparison({ sound }) {
  const { bots } = useBotStore();
  const allContenders = useMemo(() => {
    const baseline = Object.entries(BASELINE_FACTORIES).map(([key, v]) => ({
      id: `baseline:${key}`,
      name: v.label,
      factoryFn: v.create
    }));
    const custom = bots.map((b) => ({
      id: `custom:${b.id}`,
      name: `${b.name} · v${b.version ?? '1.0.0'}`,
      factoryFn: () => buildLiveBot({ ...b, id: `${b.id}-cmp` })
    }));
    return [...baseline, ...custom];
  }, [bots]);

  const [selected, setSelected] = useState(() => allContenders.slice(0, 3).map((c) => c.id));
  const [matchesPerPair, setMatchesPerPair] = useState(30);
  const [standings, setStandings] = useState(null);
  const [runKey, setRunKey] = useState(0);
  const [error, setError] = useState(null);
  const [running, setRunning] = useState(false);

  const toggle = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const runTournament = async () => {
    setError(null);
    setStandings(null);
    if (selected.length < 2) {
      setError('Pick at least two bots to compare.');
      return;
    }
    setRunning(true);
    try {
      const versions = selected.map((id) => {
        const contender = allContenders.find((c) => c.id === id);
        if (!contender) throw new Error('One of the selected bots is no longer available.');
        return { id: contender.id, name: contender.name, version: '1.0.0', factory: contender.factoryFn };
      });
      const engine = new ComparisonEngine({ seed: Date.now() % 100000 });
      const result = await engine.compareAsync({ versions, matchesPerPair, bestOf: 5 });
      setStandings(result);
      setRunKey((n) => n + 1);
      sound.play('win');
    } catch (err) {
      setError(`Comparison failed: ${err.message}`);
    } finally {
      setRunning(false);
    }
  };

  const top = standings ? standings.standings.slice(0, 3) : [];
  const order = [1, 0, 2]; // silver, gold, bronze — left to right

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
      <h2 className="font-display font-extrabold text-4xl mb-1">Champions</h2>
      <p className="text-ink-2 font-bold mb-5">Everyone plays everyone. Who will be the best bot?</p>

      <FizzSays mood={standings ? 'excited' : running ? 'thinking' : 'happy'} className="mb-6">
        {standings ? `And the champion is… ${standings.standings[0].name}!` : running ? 'The bots are battling it out…' : line('leaderboard', MASCOT_NAME)}
      </FizzSays>

      <div className="card p-5 mb-6">
        <span className="field-label">Choose your contenders (pick 2 or more)</span>
        <div className="flex flex-wrap gap-2 mb-5">
          {allContenders.map((c) => (
            <button key={c.id} type="button" className="chip" aria-pressed={selected.includes(c.id)} onClick={() => toggle(c.id)}>
              {selected.includes(c.id) && <Icon name="check" size={16} strokeWidth={3.5} />}
              {c.name}
            </button>
          ))}
        </div>
        <label className="field-label" htmlFor="pair-matches">
          Matches per pairing: <span className="font-display text-ink text-lg">{matchesPerPair}</span>
        </label>
        <input id="pair-matches" type="range" min={10} max={100} step={10} value={matchesPerPair} onChange={(e) => setMatchesPerPair(Number(e.target.value))} className="mb-5" />
        <button type="button" onClick={runTournament} disabled={running} className="btn btn-primary btn-lg">
          <Icon name="trophy" size={26} /> {running ? 'Playing matches…' : 'Start the tournament'}
        </button>
      </div>

      {error && (
        <div className="callout callout-error mb-6" role="alert">
          <Icon name="bolt" /> {error}
        </div>
      )}

      {standings && (
        <div className="page-enter space-y-6">
          <div className="card p-4 pb-3 overflow-hidden bg-gradient-to-b from-[#a8dfff] to-[#eaf8ff]">
            <Suspense fallback={<PodiumFallback top={top} />}>
              <SceneCanvas
                orthographic
                className="w-full h-[230px] sm:h-[280px]"
                camera={{ position: [0, 2.1, 20], zoom: 70 }}
                fallback={<PodiumFallback top={top} />}
                label={`Podium: first ${top[0]?.name}${top[1] ? `, second ${top[1].name}` : ''}${top[2] ? `, third ${top[2].name}` : ''}`}
              >
                <PodiumScene count={top.length} runKey={runKey} />
              </SceneCanvas>
            </Suspense>
            <div className="grid grid-cols-3 gap-2 text-center mt-1">
              {order.map((i) => (
                <div key={i} className="min-w-0">
                  {top[i] ? (
                    <>
                      <div className="font-display font-extrabold text-base sm:text-xl leading-tight truncate" title={top[i].name}>{top[i].name}</div>
                      <div className="text-xs sm:text-sm font-extrabold text-ink-2">{top[i].points} points</div>
                    </>
                  ) : null}
                </div>
              ))}
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-sun font-display">
                  <tr>
                    <th className="px-4 py-3">Place</th>
                    <th className="px-4 py-3">Bot</th>
                    <th className="px-4 py-3">Points</th>
                    <th className="px-4 py-3">Won</th>
                    <th className="px-4 py-3">Lost</th>
                    <th className="px-4 py-3">Drawn</th>
                  </tr>
                </thead>
                <tbody>
                  {standings.standings.map((s, i) => (
                    <tr key={s.id} className={`rise border-t-2 border-ink/15 ${i === 0 ? 'bg-sun/25' : ''}`} style={{ '--i': i }}>
                      <td className="px-4 py-2.5">
                        <span className="inline-grid place-items-center w-9 h-9 rounded-full border-[2.5px] border-ink font-display font-extrabold" style={{ background: MEDALS[i] || '#fff' }}>
                          {i + 1}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 font-extrabold">{s.name}</td>
                      <td className="px-4 py-2.5 font-display font-extrabold text-lg">{s.points}</td>
                      <td className="px-4 py-2.5 font-extrabold text-win">{s.wins}</td>
                      <td className="px-4 py-2.5 font-extrabold text-lose">{s.losses}</td>
                      <td className="px-4 py-2.5 font-extrabold text-draw">{s.draws}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="text-xs font-bold text-ink-2 px-4 py-3 border-t-2 border-ink/15">
              3 points for winning a match, 1 for a draw. Every pair of bots played {standings.matchesPerPair} matches (best of {standings.bestOf}).
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
