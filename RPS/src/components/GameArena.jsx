import React, { Suspense, lazy, useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { GameEngine, MOVES } from '../engine/game/index.js';
import Mascot from './Mascot.jsx';
import MoveIcon, { MoveGlyph, MOVE_META } from './MoveIcon.jsx';
import ResultBanner from './ResultBanner.jsx';
import FizzSays from './FizzSays.jsx';
import Icon, { Star } from './Icons.jsx';
const SceneCanvas = lazy(() => import('../three/SceneCanvas.jsx'));
import { useBotStore } from '../context/BotStoreContext.jsx';
import { useCalm } from '../hooks/useCalmMode.jsx';
import { buildLiveBot, BASELINE_FACTORIES, ProgrammerCodeError } from '../utils/botFactory.js';
import { MASCOT_NAME } from '../config/brand.js';
import { line } from '../data/fizzLines.js';

const ArenaStage = lazy(() => import('../three/ArenaStage.jsx'));

const KEYS = { 1: 'rock', r: 'rock', 2: 'paper', p: 'paper', 3: 'scissors', s: 'scissors' };
const WORDS = ['Rock!', 'Paper!', 'Scissors!', 'SHOOT!'];

function StageFallback({ phase, humanMove, botMove }) {
  const shown = phase === 'revealed';
  return (
    <div className="w-full h-full flex items-center justify-around px-6">
      {shown && humanMove ? <MoveIcon move={humanMove} size={120} /> : <Mascot mood="happy" size={100} bob />}
      {shown && botMove ? <MoveIcon move={botMove} size={120} /> : <Mascot mood="thinking" size={100} bob />}
    </div>
  );
}

function ScoreSide({ name, stats, needed, align = 'left', tint }) {
  return (
    <div className={`min-w-0 ${align === 'right' ? 'text-right' : 'text-left'}`}>
      <div className="font-display font-extrabold text-lg sm:text-2xl truncate" style={{ color: tint }}>{name}</div>
      <div className={`flex gap-0.5 ${align === 'right' ? 'justify-end' : ''}`} aria-label={`${stats.wins} of ${needed} round wins`}>
        {Array.from({ length: needed }, (_, i) => (
          <Star key={i} size={28} filled={i < stats.wins} className={i < stats.wins ? 'star-pop' : ''} />
        ))}
      </div>
      <div className="text-xs font-extrabold text-ink-2">
        Won {stats.wins} · Lost {stats.losses} · Draws {stats.draws}
      </div>
    </div>
  );
}

export default function GameArena({ sound }) {
  const { bots } = useBotStore();
  const { calm } = useCalm();
  const [opponentKey, setOpponentKey] = useState('baseline:random');
  const [bestOf, setBestOf] = useState(5);
  const [match, setMatch] = useState(null);
  const [liveOpponent, setLiveOpponent] = useState(null);
  const [humanMove, setHumanMove] = useState(null);
  const [phase, setPhase] = useState('choosing'); // choosing | revealing | revealed
  const [lastRound, setLastRound] = useState(null);
  const [roundKey, setRoundKey] = useState(0);
  const [celebrateKey, setCelebrateKey] = useState(0);
  const [error, setError] = useState(null);
  const [settingsOpen, setSettingsOpen] = useState(() => typeof window === 'undefined' || window.innerWidth >= 768);
  const timeoutsRef = useRef([]);
  const activeBotRef = useRef(null);
  const pendingMoveRef = useRef(false);
  const matchGenerationRef = useRef(0);

  const opponentOptions = useMemo(() => {
    const baseline = Object.entries(BASELINE_FACTORIES).map(([key, v]) => ({
      value: `baseline:${key}`,
      label: `${v.label} (built-in)`
    }));
    const custom = bots.map((b) => ({ value: `custom:${b.id}`, label: `${b.name} (your bot)` }));
    return [...baseline, ...custom];
  }, [bots]);

  const engine = useMemo(() => new GameEngine(), []);

  const startMatch = useCallback(() => {
    setError(null);
    matchGenerationRef.current += 1;
    pendingMoveRef.current = false;
    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];
    activeBotRef.current?.dispose?.();
    activeBotRef.current = null;
    setMatch(null);
    setLiveOpponent(null);
    setLastRound(null);
    setHumanMove(null);
    setPhase('choosing');
    let opponentBot;
    try {
      if (opponentKey.startsWith('baseline:')) {
        const key = opponentKey.split(':')[1];
        opponentBot = BASELINE_FACTORIES[key].create();
      } else {
        const id = opponentKey.split(':')[1];
        const descriptor = bots.find((b) => b.id === id);
        if (!descriptor) throw new Error('That bot could not be found. Pick another opponent.');
        opponentBot = buildLiveBot({ ...descriptor, id: 'opponent-' + descriptor.id });
      }
    } catch (err) {
      setError(err instanceof ProgrammerCodeError ? err.message : 'Could not load that bot.');
      return;
    }
    const newMatch = engine.createMatch({
      players: [{ id: 'human', name: 'You' }, opponentBot],
      bestOf,
      seed: Date.now() % 100000
    });
    setMatch(newMatch);
    setLiveOpponent(opponentBot);
    activeBotRef.current = opponentBot;
    setLastRound(null);
    setPhase('choosing');
    sound.play('whoosh');
  }, [opponentKey, bestOf, bots, engine, sound]);

  useEffect(() => {
    startMatch();
    return () => {
      matchGenerationRef.current += 1;
      timeoutsRef.current.forEach(clearTimeout);
      activeBotRef.current?.dispose?.();
      activeBotRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const chooseMove = useCallback(
    (move) => {
      if (!match || phase !== 'choosing' || match.status !== 'active' || pendingMoveRef.current) return;
      pendingMoveRef.current = true;
      const matchGeneration = matchGenerationRef.current;
      setHumanMove(move);
      setPhase('revealing');
      sound.play('select');

      const revealMs = calm ? 250 : 900; // time for the "Rock… Paper… Scissors… SHOOT!" shake
      const holdMs = calm ? 1200 : 1900; // how long the result stays on screen before the next round
      const started = Date.now();

      (async () => {
        try {
          const record = await match.playRoundAsync({ playerA: move });
          if (matchGeneration !== matchGenerationRef.current) return;
          const wait = Math.max(0, revealMs - (Date.now() - started));
          await new Promise((resolve) => {
            timeoutsRef.current.push(setTimeout(resolve, wait));
          });
          if (matchGeneration !== matchGenerationRef.current) return;

          setLastRound(record);
          setRoundKey((n) => n + 1);
          setPhase('revealed');
          if (record.outcome === 'draw') sound.play('draw');
          else if (record.winnerId === 'human') sound.play('win');
          else sound.play('lose');
          if (match.status === 'completed' && match.winnerId === 'human') setCelebrateKey((n) => n + 1);

          // After the final round we keep the result on stage; otherwise get ready for the next round.
          if (match.status !== 'completed') {
            timeoutsRef.current.push(
              setTimeout(() => {
                pendingMoveRef.current = false;
                setPhase('choosing');
                setHumanMove(null);
              }, holdMs)
            );
          }
        } catch (err) {
          if (matchGeneration !== matchGenerationRef.current) return;
          pendingMoveRef.current = false;
          setError(err.message || 'The round could not be completed.');
          setPhase('choosing');
          setHumanMove(null);
        }
      })();
    },
    [match, phase, sound, calm]
  );

  // Keyboard shortcuts: 1 / 2 / 3 or R / P / S.
  useEffect(() => {
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (/^(INPUT|SELECT|TEXTAREA|BUTTON)$/.test(e.target?.tagName) && e.target.tagName !== 'BUTTON') return;
      const move = KEYS[e.key.toLowerCase()];
      if (move) chooseMove(move);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chooseMove]);

  if (!match) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-14 text-center">
        <h2 className="font-display font-extrabold text-4xl mb-3">Game Arena</h2>
        <p className="mb-5">{error || 'Getting your match ready…'}</p>
        <button type="button" onClick={startMatch} className="btn btn-primary btn-lg">Start match</button>
      </div>
    );
  }

  const humanStats = match.stats.human;
  const opponentStats = match.stats[liveOpponent.id];
  const matchOver = match.status === 'completed';
  const needed = Math.floor(bestOf / 2) + 1;
  const opponentName = liveOpponent.name || liveOpponent.id;
  const outcome =
    phase === 'revealed' && lastRound ? (lastRound.outcome === 'draw' ? 'draw' : lastRound.winnerId === 'human' ? 'win' : 'lose') : null;
  const roundNumber = Math.min(match.rounds.length + (matchOver ? 0 : 1), bestOf * 2);

  const fizzMood = phase === 'revealing' ? 'thinking' : outcome === 'win' ? 'excited' : outcome === 'lose' ? 'sad' : outcome === 'draw' ? 'thinking' : 'happy';
  let fizzText = line('arenaStart', MASCOT_NAME);
  if (phase === 'revealing') fizzText = line('arenaThinking', MASCOT_NAME);
  else if (matchOver && phase === 'revealed') fizzText = match.winnerId === 'human' ? line('matchWon') : match.winnerId ? line('matchLost') : line('matchDrawn');
  else if (outcome) fizzText = line(outcome, MASCOT_NAME, lastRound.round);
  const thought = phase === 'revealed' ? lastRound?.explanations?.[liveOpponent.id] : null;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display font-extrabold text-4xl">Game Arena</h2>
          <p className="text-ink-2 font-bold">Best of {bestOf}: the first to win {needed} rounds wins the match.</p>
        </div>
        <details className="card-soft p-3 w-full md:w-auto group" open={settingsOpen} onToggle={(e) => setSettingsOpen(e.currentTarget.open)}>
          <summary className="md:hidden cursor-pointer select-none list-none [&::-webkit-details-marker]:hidden flex items-center justify-between gap-2 font-display font-extrabold text-lg">
            <span>Opponent: {opponentOptions.find((o) => o.value === opponentKey)?.label.replace(' (built-in)', '').replace(' (your bot)', '')} · Best of {bestOf}</span>
            <Icon name="chevron" size={22} className="transition-transform duration-200 ease-out group-open:rotate-180" />
          </summary>
          <div className="flex flex-wrap gap-3 items-end mt-3 md:mt-0">
          <div className="min-w-[210px]">
            <label className="field-label" htmlFor="opponent">Your opponent</label>
            <select id="opponent" value={opponentKey} onChange={(e) => setOpponentKey(e.target.value)} className="field !min-h-[48px]">
              {opponentOptions.map((o) => (
                <option key={o.value} value={o.value}>{o.label}</option>
              ))}
            </select>
          </div>
          <div>
            <span className="field-label">Match length</span>
            <div className="flex gap-1.5" role="group" aria-label="Best of">
              {[3, 5, 7, 9].map((n) => (
                <button key={n} type="button" className="chip !px-3.5" aria-pressed={bestOf === n} onClick={() => setBestOf(n)}>{n}</button>
              ))}
            </div>
          </div>
          <button type="button" onClick={startMatch} className="btn btn-mint btn-sm">
            <Icon name="refresh" size={20} /> New match
          </button>
          </div>
        </details>
      </div>

      {error && (
        <div className="callout callout-error mb-4" role="alert">
          <Icon name="bolt" /> {error}
        </div>
      )}

      {/* Scoreboard */}
      <div className="card px-4 sm:px-6 py-2 mb-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
        <ScoreSide name="You" stats={humanStats} needed={needed} tint="#4b30d6" />
        <div className="text-center">
          <div className="text-xs font-extrabold text-ink-2 tracking-widest">{matchOver ? 'FINAL' : 'ROUND'}</div>
          <div className="font-display font-extrabold text-4xl leading-none">{matchOver ? <Star size={38} className="mx-auto" /> : roundNumber}</div>
        </div>
        <ScoreSide name={opponentName} stats={opponentStats} needed={needed} align="right" tint="#d93a52" />
      </div>

      {/* 3D stage */}
      <div className="card relative overflow-hidden h-[290px] sm:h-[340px] bg-gradient-to-b from-[#8fd8ff] via-[#c9eeff] to-[#f4fbff]">
        <Suspense fallback={<StageFallback phase="choosing" />}>
          <SceneCanvas
            className="absolute inset-0"
            camera={{ position: [0, 3.2, 11], fov: 34 }}
            fallback={<StageFallback phase={phase} humanMove={lastRound?.moveA} botMove={lastRound?.moveB} />}
            label="The arena where your move and the bot's move meet"
          >
            <ArenaStage
              phase={phase}
              humanMove={lastRound?.moveA}
              botMove={lastRound?.moveB}
              outcome={outcome}
              roundKey={roundKey}
              celebrateKey={celebrateKey}
              matchOver={matchOver && match.winnerId === 'human'}
            />
          </SceneCanvas>
        </Suspense>

        <span className="pill absolute left-3 bottom-3 !bg-grape !text-white">You</span>
        <span className="pill absolute right-3 bottom-3 !bg-coral max-w-[45%] truncate">{opponentName}</span>

        <div className="absolute inset-x-0 top-3 flex justify-center pointer-events-none px-3">
          {phase === 'revealing' ? (
            calm ? (
              <span className="font-display font-extrabold text-3xl title-3d">Get ready…</span>
            ) : (
              <div className="relative h-14 w-full">
                {WORDS.map((w, i) => (
                  <span
                    key={w}
                    className="absolute inset-0 flex justify-center font-display font-extrabold text-4xl sm:text-5xl title-3d"
                    style={{ color: i === 3 ? '#ffc93c' : '#fff', opacity: 0, animation: `countdown ${i === 3 ? 400 : 260}ms var(--ease-out) ${i * 210}ms both` }}
                  >
                    {w}
                  </span>
                ))}
              </div>
            )
          ) : (
            <ResultBanner outcome={outcome} roundKey={roundKey} />
          )}
        </div>
      </div>

      {/* Picker or match-over */}
      {matchOver ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ type: 'spring', duration: 0.45, bounce: 0.25, delay: calm ? 0 : 0.5 }}
          className="card mt-5 p-5 text-center bg-sun"
        >
          <p className="font-display font-extrabold text-3xl sm:text-4xl">
            {match.winnerId === 'human' ? 'You won the match!' : match.winnerId ? `${opponentName} won the match.` : "It's a tied match!"}
          </p>
          <div className="mt-4 flex flex-wrap gap-3 justify-center">
            <button type="button" onClick={startMatch} className="btn btn-primary btn-lg">
              <Icon name="refresh" size={26} /> Play again
            </button>
          </div>
        </motion.div>
      ) : (
        <div className="mt-5 grid grid-cols-3 gap-3 sm:gap-5" role="group" aria-label="Choose your move">
          {MOVES.map((m, i) => {
            const meta = MOVE_META[m];
            const picked = humanMove === m;
            return (
              <button
                key={m}
                type="button"
                disabled={phase !== 'choosing'}
                onClick={() => chooseMove(m)}
                className={`btn flex-col !gap-1 !rounded-[26px] !min-h-[132px] sm:!min-h-[150px] !py-2 ${picked ? '!opacity-100 ring-4 ring-offset-2 ring-offset-transparent ring-ink/60' : ''}`}
                style={{ '--bg': meta.soft }}
                aria-label={`${meta.label} (press ${i + 1})`}
              >
                <span className="drop-shadow-[0_3px_0_rgba(27,37,89,0.2)]"><MoveGlyph move={m} size={84} /></span>
                <span className="text-xl sm:text-2xl">{meta.label}</span>
                <span className="hidden md:inline-flex pill !text-xs !py-0" aria-hidden="true">press {i + 1}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Helper bot + the opponent's reasoning */}
      <div className="grid md:grid-cols-2 gap-4 mt-6">
        <FizzSays mood={fizzMood} className="min-h-[7rem]">{fizzText}</FizzSays>
        <div className="card-soft p-4 min-h-[7rem]">
          <div className="field-label !mb-1 flex items-center gap-1.5"><Icon name="bulb" size={18} /> What the bot was thinking</div>
          <p className="font-bold">{thought ? `“${thought}”` : phase === 'revealed' ? 'It just picked a move!' : 'After each round, you will see why the bot chose its move.'}</p>
        </div>
      </div>

      {/* Round history */}
      {match.rounds.length > 0 && (
        <div className="mt-6">
          <h3 className="font-display font-bold text-xl mb-2">Round history</h3>
          <ul className="flex flex-wrap gap-2">
            {match.rounds.map((r) => {
              const kind = r.outcome === 'draw' ? 'draw' : r.winnerId === 'human' ? 'win' : 'lose';
              const bg = { win: '#c9f7e8', lose: '#ffd9df', draw: '#fff0b8' }[kind];
              const word = { win: 'You won', lose: 'Bot won', draw: 'Draw' }[kind];
              return (
                <li key={r.round} className="pop flex items-center gap-1.5 rounded-full border-[2.5px] border-ink pl-3 pr-1.5 py-1 font-extrabold text-sm" style={{ background: bg }}>
                  <span>#{r.round}</span>
                  <MoveIcon move={r.moveA} size={34} face={false} />
                  <span className="text-ink-2">vs</span>
                  <MoveIcon move={r.moveB} size={34} face={false} />
                  <span className="pr-1.5">{word}</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
