import React, { useMemo, useState } from 'react';
import { Simulator } from '../engine/simulation/index.js';
import { useBotStore } from '../context/BotStoreContext.jsx';
import { buildLiveBot, BASELINE_FACTORIES, ProgrammerCodeError } from '../utils/botFactory.js';
import MoveIcon, { MOVE_META } from './MoveIcon.jsx';
import FizzSays from './FizzSays.jsx';
import Icon from './Icons.jsx';
import { MASCOT_NAME } from '../config/brand.js';
import { line } from '../data/fizzLines.js';

const pct = (n) => Math.round(n * 100);

/** Win / draw / loss as one stacked bar — easier to read at a glance than three numbers. */
function ResultBar({ win, draw, loss, height = 'h-8', suffix = '' }) {
  const total = Math.max(1, win + draw + loss);
  const seg = [
    { v: win, c: '#35d6a8', label: 'Won' },
    { v: draw, c: '#ffd75e', label: 'Draw' },
    { v: loss, c: '#ff7a8a', label: 'Lost' }
  ];
  return (
    <div className={`flex ${height} rounded-full border-[3px] border-ink overflow-hidden bg-white`} role="img" aria-label={`${win} won, ${draw} drawn, ${loss} lost`}>
      {seg.map((s, i) =>
        s.v > 0 ? (
          <div key={s.label} className="bar-fill grid place-items-center font-display font-extrabold text-sm" style={{ width: `${(s.v / total) * 100}%`, background: s.c, '--i': i, borderRight: i < 2 ? '3px solid #1b2559' : 0 }}>
            {s.v / total > 0.09 ? `${s.v}${suffix}` : ''}
          </div>
        ) : null
      )}
    </div>
  );
}

function MoveBar({ move, value, max, i }) {
  const meta = MOVE_META[move];
  const w = max > 0 ? (value / max) * 100 : 0;
  return (
    <div className="flex items-center gap-2">
      <MoveIcon move={move} size={36} face={false} />
      <div className="flex-1 h-6 rounded-full bg-white border-[2.5px] border-ink overflow-hidden">
        <div className="bar-fill h-full rounded-r-full" style={{ width: `${w}%`, background: meta.color, '--i': i }} />
      </div>
      <div className="w-10 text-right font-display font-bold">{Math.round(value * 100) / 100}</div>
    </div>
  );
}

function Tile({ value, label, color }) {
  return (
    <div className="rounded-2xl border-[3px] border-ink p-3 text-center" style={{ background: color }}>
      <div className="font-display font-extrabold text-4xl leading-none">{value}</div>
      <div className="font-extrabold text-sm mt-1">{label}</div>
    </div>
  );
}

export default function TrainingArena({ sound, onNavigate }) {
  const { bots } = useBotStore();
  const [botKey, setBotKey] = useState(bots[0] ? `custom:${bots[0].id}` : '');
  const [opponentKeys, setOpponentKeys] = useState(['random', 'cycle', 'frequency']);
  const [matches, setMatches] = useState(40);
  const [report, setReport] = useState(null);
  const [error, setError] = useState(null);
  const [running, setRunning] = useState(false);

  const botOptions = useMemo(
    () => bots.map((b) => ({ value: `custom:${b.id}`, label: `${b.name} · v${b.version ?? '1.0.0'}` })),
    [bots]
  );

  const toggleOpponent = (key) => {
    setOpponentKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
  };

  const runSimulation = async () => {
    setError(null);
    setReport(null);
    if (!botKey) {
      setError('Save a bot in the Workshop first, then come back here to train it.');
      return;
    }
    if (opponentKeys.length === 0) {
      setError('Pick at least one opponent to train against.');
      return;
    }
    const id = botKey.split(':')[1];
    const descriptor = bots.find((b) => b.id === id);
    if (!descriptor) {
      setError('That saved bot could not be found. Choose another bot.');
      return;
    }

    setRunning(true);
    try {
      const botFactory = () => buildLiveBot({ ...descriptor, id: 'candidate-bot' });
      const opponents = opponentKeys.map((key) => ({
        name: BASELINE_FACTORIES[key].label,
        factory: () => BASELINE_FACTORIES[key].create()
      }));
      const sim = new Simulator({ seed: Date.now() % 100000 });
      const result = await sim.evaluateBotAsync({ botFactory, opponents, matchesPerOpponent: matches, bestOf: 5 });
      setReport(result);
      sound.play('reveal');
    } catch (err) {
      setError(err instanceof ProgrammerCodeError ? err.message : `Simulation failed: ${err.message}`);
    } finally {
      setRunning(false);
    }
  };

  const overallMood = !report ? 'happy' : report.rates.winRate >= 0.5 ? 'excited' : report.rates.winRate >= 0.33 ? 'thinking' : 'sad';

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
      <h2 className="font-display font-extrabold text-4xl mb-1">Training Lab</h2>
      <p className="text-ink-2 font-bold mb-5">Let your bot practise against other bots, then study how it did.</p>

      <FizzSays mood={running ? 'thinking' : overallMood} className="mb-6">
        {running
          ? 'Your bot is playing lots of quick matches. Almost there…'
          : report
          ? report.rates.winRate >= 0.5
            ? `Great training! Your bot won ${pct(report.rates.winRate)}% of its matches.`
            : `Your bot won ${pct(report.rates.winRate)}% of its matches. Can you improve it in the Workshop?`
          : botOptions.length === 0
          ? line('trainingEmpty', MASCOT_NAME)
          : line('training', MASCOT_NAME)}
      </FizzSays>

      <div className="card p-5 mb-6 grid md:grid-cols-[1fr_auto] gap-5">
        <div className="space-y-5">
          <div>
            <label className="field-label" htmlFor="train-bot">Bot to train</label>
            {botOptions.length === 0 ? (
              <div className="flex flex-wrap items-center gap-3">
                <p className="font-bold text-ink-2">No saved bots yet.</p>
                {onNavigate && (
                  <button type="button" className="btn btn-sun btn-sm" onClick={() => onNavigate('workshop')}>
                    <Icon name="wrench" size={18} /> Build one
                  </button>
                )}
              </div>
            ) : (
              <select id="train-bot" value={botKey} onChange={(e) => setBotKey(e.target.value)} className="field">
                {botOptions.map((o) => (
                  <option key={o.value} value={o.value}>{o.label}</option>
                ))}
              </select>
            )}
          </div>

          <div>
            <span className="field-label">Opponents to practise against</span>
            <div className="flex flex-wrap gap-2">
              {Object.entries(BASELINE_FACTORIES).map(([key, v]) => (
                <button key={key} type="button" className="chip" aria-pressed={opponentKeys.includes(key)} onClick={() => toggleOpponent(key)}>
                  {opponentKeys.includes(key) && <Icon name="check" size={16} strokeWidth={3.5} />}
                  {v.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label" htmlFor="train-matches">
              Matches against each opponent: <span className="font-display text-ink text-lg">{matches}</span>
            </label>
            <input id="train-matches" type="range" min={10} max={200} step={10} value={matches} onChange={(e) => setMatches(Number(e.target.value))} />
          </div>
        </div>

        <div className="flex items-end">
          <button type="button" onClick={runSimulation} disabled={running} className="btn btn-primary btn-lg w-full md:w-auto">
            <Icon name="play" size={26} /> {running ? 'Training…' : 'Start training'}
          </button>
        </div>
      </div>

      {error && (
        <div className="callout callout-error mb-6" role="alert">
          <Icon name="bolt" /> {error}
        </div>
      )}

      {report && (
        <div className="space-y-6 page-enter" aria-live="polite">
          <div className="card p-5">
            <h3 className="panel-title mb-3">Overall results</h3>
            <ResultBar win={pct(report.rates.winRate)} draw={pct(report.rates.drawRate)} loss={pct(report.rates.lossRate)} height="h-10" suffix="%" />
            <div className="grid grid-cols-3 gap-3 mt-4">
              <Tile value={`${pct(report.rates.winRate)}%`} label="matches won" color="#9af0d8" />
              <Tile value={`${pct(report.rates.drawRate)}%`} label="drawn" color="#ffe08a" />
              <Tile value={`${pct(report.rates.lossRate)}%`} label="lost" color="#ffb8c2" />
            </div>
          </div>

          {report.opponents.map((op, idx) => {
            const maxMove = Math.max(...Object.values(op.moveFrequencies), 1);
            return (
              <div key={op.opponent} className="rise card p-5" style={{ '--i': idx }}>
                <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                  <h4 className="font-display font-extrabold text-xl">vs {op.opponent}</h4>
                  <span className="text-sm font-extrabold text-ink-2">
                    Won {op.wins} · Drew {op.draws} · Lost {op.losses} · {op.matches} matches
                  </span>
                </div>
                <ResultBar win={op.wins} draw={op.draws} loss={op.losses} />

                <div className="grid md:grid-cols-2 gap-6 mt-5">
                  <div>
                    <div className="field-label">Moves your bot chose</div>
                    <div className="space-y-2">
                      {Object.entries(op.moveFrequencies).map(([move, count], i) => (
                        <MoveBar key={move} move={move} value={count} max={maxMove} i={i} />
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-col justify-center">
                    <div className="field-label">How good were its guesses?</div>
                    {op.predictionCount > 0 ? (
                      <>
                        <div className="font-display font-extrabold text-5xl text-grape">{pct(op.predictionAccuracy)}%</div>
                        <p className="text-sm font-bold text-ink-2 mt-1">
                          right, out of {op.predictionCount} guesses across {op.rounds} rounds
                        </p>
                      </>
                    ) : (
                      <p className="font-bold italic text-ink-2">
                        This bot doesn't make guesses. Add a Frequency or Pattern piece to see this.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
