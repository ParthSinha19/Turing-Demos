import { useEffect, useMemo, useState } from 'react';
import { useApp } from '../store/AppContext.jsx';
import {
  createBaselineBots,
  simulateBatch,
  evaluateAgainstBaselines,
  compareBotVersions,
} from '../engine/index.js';
import { MascotSays } from '../components/Mascot.jsx';

const BASELINES = createBaselineBots().map((bot, index) => ({
  key: ['random', 'tactical', 'perfect'][index],
  bot,
}));

function formatRate(rate) {
  return `${Math.round((rate ?? 0) * 100)}%`;
}

function StatsLine({ label, stats }) {
  return (
    <div className="score-chip">
      <strong>{label}</strong>
      <span>{stats.wins}W / {stats.losses}L / {stats.draws}D</span>
      <span>{formatRate(stats.winRate)} wins</span>
    </div>
  );
}

export default function Comparison() {
  const { botLibrary, refreshLibrary, loadBot, completeMission } = useApp();
  const [mode, setMode] = useState('head-to-head');
  const [leftKey, setLeftKey] = useState('');
  const [rightKey, setRightKey] = useState('tactical');
  const [benchmarkKey, setBenchmarkKey] = useState('');
  const [games, setGames] = useState(40);
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => { refreshLibrary(); }, [refreshLibrary]);

  const savedOptions = useMemo(() => botLibrary.map((bot) => ({
    value: `library:${bot.id}`,
    label: `${bot.name} · v${bot.version ?? 1} · ${bot.mode}`,
  })), [botLibrary]);
  const options = useMemo(() => [
    ...BASELINES.map((item) => ({ value: item.key, label: `${item.bot.name} (built-in)` })),
    ...savedOptions,
  ], [savedOptions]);
  const versionLeftBot = botLibrary.find((bot) => `library:${bot.id}` === leftKey);
  const versionRightOptions = versionLeftBot
    ? savedOptions.filter((option) => {
      const candidate = botLibrary.find((bot) => `library:${bot.id}` === option.value);
      return candidate && candidate.id !== versionLeftBot.id
        && candidate.mode === versionLeftBot.mode
        && candidate.name.trim().toLocaleLowerCase() === versionLeftBot.name.trim().toLocaleLowerCase();
    })
    : savedOptions;
  const leftSelectValue = mode === 'versions' && !savedOptions.some((option) => option.value === leftKey) ? '' : leftKey;
  const rightSelectOptions = mode === 'versions' ? versionRightOptions : options;
  const rightSelectValue = mode === 'versions' && !versionRightOptions.some((option) => option.value === rightKey) ? '' : rightKey;
  const versionSelectionValid = Boolean(versionLeftBot && versionRightOptions.some((option) => option.value === rightKey));

  useEffect(() => {
    if (!leftKey && options.length) setLeftKey(options[0].value);
    if (!rightKey && options.length > 1) setRightKey(options[1].value);
    if (!benchmarkKey && savedOptions.length) setBenchmarkKey(savedOptions[0].value);
  }, [options, savedOptions, leftKey, rightKey, benchmarkKey]);

  async function resolveBot(key) {
    if (key.startsWith('library:')) return loadBot(key.slice(8));
    return BASELINES.find((item) => item.key === key)?.bot ?? null;
  }

  async function run() {
    setRunning(true);
    setResult(null);
    setError('');
    const gameCount = Math.max(2, Math.min(200, Math.round(Number(games) || 40)));

    try {
      if (mode === 'benchmark') {
        const selected = await resolveBot(benchmarkKey);
        if (!selected) throw new Error('Choose a saved bot before running a benchmark.');
        const outcome = await evaluateAgainstBaselines(selected, BASELINES.map((item) => item.bot), {
          gamesPerBaseline: gameCount,
          swapSides: true,
          seed: 20261216,
        });
        setResult({ type: 'benchmark', bot: selected.name, outcome });
        completeMission('y6-evaluate');
        completeMission('y5-fair-tests');
      } else {
        const botA = await resolveBot(leftKey);
        const botB = await resolveBot(rightKey);
        if (!botA || !botB) throw new Error('Choose two bots before running the simulation.');

        if (mode === 'versions') {
          const sameBotSeries = botA.mode === botB.mode
            && botA.name.trim().toLocaleLowerCase() === botB.name.trim().toLocaleLowerCase();
          if (!sameBotSeries || (botA.version ?? 1) === (botB.version ?? 1)) {
            throw new Error('Choose two different versions with the same bot name and creation mode.');
          }
          const outcome = await compareBotVersions([botA, botB], {
            gamesPerPair: gameCount,
            swapSides: true,
            seed: 20261216,
          });
          setResult({ type: 'versions', outcome });
        } else {
          const outcome = await simulateBatch({
            botA,
            botB,
            games: gameCount,
            swapSides: true,
            seed: 20261216,
          });
          setResult({ type: 'head-to-head', botA: botA.name, botB: botB.name, outcome });
        }
        completeMission('y5-fair-tests');
      }
      completeMission('run-a-comparison');
    } catch (runError) {
      setError(runError?.message ?? 'The simulation could not be completed.');
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="screen">
      <h2 className="title-font">Training &amp; Simulation Arena</h2>
      <MascotSays size="small" text="Test a strategy, study the results and improve your bot. Byte keeps score!" />

      <div className="panel panel-tint arena-intro-note" style={{ marginTop: 16 }}>
        This is a rule-based bot studio, so bots improve when you change their strategies and test them again. The arena runs real, repeatable matches against built-in opponents and saved bots; it does not train a machine-learning model automatically.
      </div>

      <div className="arena-tabs" role="tablist" aria-label="Simulation type">
        <button type="button" role="tab" aria-selected={mode === 'head-to-head'} className={mode === 'head-to-head' ? 'active' : ''} onClick={() => { setMode('head-to-head'); setResult(null); }}>Head-to-head</button>
        <button type="button" role="tab" aria-selected={mode === 'benchmark'} className={mode === 'benchmark' ? 'active' : ''} onClick={() => { setMode('benchmark'); setResult(null); }}>Baseline training</button>
        <button type="button" role="tab" aria-selected={mode === 'versions'} className={mode === 'versions' ? 'active' : ''} onClick={() => { setMode('versions'); setResult(null); }}>Version comparison</button>
      </div>

      <div className="panel arena-controls">
        {mode === 'benchmark' ? (
          <label className="control-label">
            Choose your bot
            <select value={benchmarkKey} onChange={(event) => setBenchmarkKey(event.target.value)}>
              <option value="" disabled>Choose a saved bot…</option>
              {savedOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        ) : (
          <>
            <label className="control-label">
              {mode === 'versions' ? 'Bot version A' : 'Bot A'}
              <select value={leftSelectValue} onChange={(event) => { setLeftKey(event.target.value); if (mode === 'versions') setRightKey(''); }}>
                <option value="" disabled>Choose a bot…</option>
                {(mode === 'versions' ? savedOptions : options).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="control-label">
              {mode === 'versions' ? 'Bot version B' : 'Bot B'}
              <select value={rightSelectValue} onChange={(event) => setRightKey(event.target.value)}>
                <option value="" disabled>Choose a bot…</option>
                {rightSelectOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
          </>
        )}
        <label className="control-label">
          Matches per test
          <input type="number" min="2" max="200" value={games} onChange={(event) => setGames(event.target.value)} />
        </label>
        <button className="btn-primary" type="button" onClick={run} disabled={running || (mode === 'benchmark' ? !savedOptions.some((option) => option.value === benchmarkKey) : mode === 'versions' ? !versionSelectionValid : !leftKey || !rightKey)}>
          {running ? 'Running simulations…' : mode === 'benchmark' ? 'Run baseline benchmark' : mode === 'versions' ? 'Compare versions' : 'Run comparison'}
        </button>
      </div>

      {mode === 'versions' && (savedOptions.length < 2 || (versionLeftBot && versionRightOptions.length === 0)) && (
        <p className="lesson-hint">Save another bot with the same name and creation mode to compare its next version.</p>
      )}
      {mode === 'benchmark' && savedOptions.length === 0 && <p className="lesson-hint">Save a bot in the Workshop before running a benchmark.</p>}
      {error && <div className="panel" role="alert" style={{ marginTop: 16, borderLeft: '6px solid var(--x-color)' }}>{error}</div>}
      {result && <ResultPanel result={result} />}
    </div>
  );
}

function ResultPanel({ result }) {
  if (result.type === 'benchmark') {
    return (
      <section className="panel arena-result">
        <h3 className="title-font">Benchmark results: {result.bot}</h3>
        <p>Each row shows your bot’s results against one built-in opponent. The starting side is swapped across games.</p>
        <div className="benchmark-list">
          {result.outcome.results.map((item) => (
            <div className="benchmark-row" key={item.opponent.id}>
              <strong>{item.opponent.name}</strong>
              <StatsLine label={result.bot} stats={item.stats.A} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  if (result.type === 'versions') {
    return (
      <section className="panel arena-result">
        <h3 className="title-font">Version comparison</h3>
        <p>Versions are ranked by points (3 for a win, 1 for a draw), then win rate.</p>
        <div className="benchmark-list">
          {result.outcome.rankings.map((entry, index) => (
            <div className="benchmark-row" key={`${entry.botId}-${entry.version}`}>
              <strong>#{index + 1} {entry.name} · v{entry.version ?? 1}</strong>
              <StatsLine label="Results" stats={entry} />
            </div>
          ))}
        </div>
      </section>
    );
  }

  const { botA, botB, outcome } = result;
  const a = outcome.stats.A;
  const b = outcome.stats.B;
  const leader = a.points > b.points ? botA : b.points > a.points ? botB : null;
  return (
    <section className="panel arena-result">
      <h3 className="title-font">{botA} vs {botB}</h3>
      <p>{leader ? `${leader} finished ahead over ${outcome.games} matches.` : `The bots finished level over ${outcome.games} matches.`}</p>
      <div className="scoreboard">
        <StatsLine label={botA} stats={a} />
        <StatsLine label={botB} stats={b} />
      </div>
      <details style={{ marginTop: 14 }}>
        <summary>View simulation data</summary>
        <pre style={{ whiteSpace: 'pre-wrap', fontSize: '0.8rem', overflowWrap: 'anywhere' }}>{JSON.stringify(outcome, null, 2)}</pre>
      </details>
    </section>
  );
}
