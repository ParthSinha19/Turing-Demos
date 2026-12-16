import { useEffect, useMemo, useState } from 'react';
import Board from '../components/Board.jsx';
import Confetti from '../components/Confetti.jsx';
import { MascotSays } from '../components/Mascot.jsx';
import { useMatch } from '../hooks/useMatch.js';
import { useApp } from '../store/AppContext.jsx';
import { useSounds } from '../hooks/useSounds.js';
import { createBaselineBots } from '../engine/index.js';

const [randomBot, tacticalBot, perfectBot] = createBaselineBots();
const BASELINES = [
  { key: 'random', bot: randomBot },
  { key: 'tactical', bot: tacticalBot },
  { key: 'perfect', bot: perfectBot },
];

export default function Play() {
  const { botLibrary, refreshLibrary, loadBot, muted, completeMission } = useApp();
  const playSound = useSounds(muted);
  const [matchMode, setMatchMode] = useState('human-bot');
  const [botXKey, setBotXKey] = useState('tactical');
  const [botOKey, setBotOKey] = useState('perfect');
  const [botX, setBotX] = useState(tacticalBot);
  const [botO, setBotO] = useState(perfectBot);
  const [showTrace, setShowTrace] = useState(true);

  useEffect(() => { refreshLibrary(); }, [refreshLibrary]);

  useEffect(() => {
    let cancelled = false;
    async function resolveBots() {
      async function resolve(key) {
        if (key.startsWith('library:')) return loadBot(key.slice(8));
        return BASELINES.find((item) => item.key === key)?.bot ?? tacticalBot;
      }
      const [nextX, nextO] = await Promise.all([resolve(botXKey), resolve(botOKey)]);
      if (!cancelled) {
        setBotX(nextX ?? tacticalBot);
        setBotO(nextO ?? perfectBot);
      }
    }
    resolveBots();
    return () => { cancelled = true; };
  }, [botXKey, botOKey, loadBot]);

  const players = useMemo(() => {
    if (matchMode === 'human-human') {
      return {
        X: { type: 'human', name: 'Player 1' },
        O: { type: 'human', name: 'Player 2' },
      };
    }
    if (matchMode === 'bot-bot') {
      return {
        X: { type: 'bot', name: botX.name, bot: botX },
        O: { type: 'bot', name: botO.name, bot: botO },
      };
    }
    return {
      X: { type: 'human', name: 'You' },
      O: { type: 'bot', name: botO.name, bot: botO },
    };
  }, [matchMode, botX, botO]);

  const { snapshot, start, play, lastDecision, busy, error } = useMatch({
    players,
    seed: Date.now() % 100000,
    botDelay: matchMode === 'bot-bot' ? 360 : 220,
  });

  useEffect(() => { start(); }, [start, matchMode, botX, botO]);

  const state = snapshot?.state;
  const status = state?.status;
  const currentPlayer = state?.currentPlayer;
  const currentPlayerConfig = currentPlayer ? players[currentPlayer] : null;
  const winnerName = state?.winner ? snapshot?.players?.[state.winner]?.name : null;
  const humanWon = status === 'won' && (matchMode === 'human-human' || (matchMode === 'human-bot' && state.winner === 'X'));

  useEffect(() => {
    if (status === 'won') {
      playSound(humanWon ? 'win' : 'lose');
      if (matchMode === 'human-bot' && state.winner === 'X') completeMission('win-a-game');
    } else if (status === 'draw') {
      playSound('draw');
    }
  }, [status, state?.winner, matchMode, humanWon, playSound, completeMission]);

  function bannerText() {
    if (status === 'won') return `${winnerName} wins!`;
    if (status === 'draw') return 'It is a draw. Well played!';
    if (busy && currentPlayerConfig?.type === 'bot') return `${currentPlayerConfig.name} is thinking…`;
    return currentPlayerConfig ? `${currentPlayerConfig.name} to move` : 'Starting match…';
  }

  function handleCellClick(index) {
    playSound('place');
    play(index);
  }

  const botOptions = [
    ...BASELINES.map((item) => ({ value: item.key, label: `${item.bot.name} (built-in)` })),
    ...botLibrary.map((bot) => ({ value: `library:${bot.id}`, label: `${bot.name} (your bot)` })),
  ];

  const boardDisabled = status !== 'active' || busy || currentPlayerConfig?.type !== 'human';

  return (
    <div className="screen">
      <Confetti active={status === 'won' && humanWon} />
      <h2 className="title-font">Play a Match</h2>
      <MascotSays size="small" text="Choose the players, start a match and watch the bot explain its decisions." />

      <div className="panel play-settings" style={{ marginTop: 16, display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
        <label className="control-label">
          Game mode
          <select value={matchMode} onChange={(event) => setMatchMode(event.target.value)}>
            <option value="human-human">Human vs Human</option>
            <option value="human-bot">Human vs Bot</option>
            <option value="bot-bot">Bot vs Bot</option>
          </select>
        </label>
        {matchMode === 'bot-bot' && (
          <>
            <label className="control-label">
              Player X bot
              <select value={botXKey} onChange={(event) => setBotXKey(event.target.value)}>
                {botOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
            <label className="control-label">
              Player O bot
              <select value={botOKey} onChange={(event) => setBotOKey(event.target.value)}>
                {botOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </label>
          </>
        )}
        {matchMode === 'human-bot' && (
          <label className="control-label">
            Opponent
            <select value={botOKey} onChange={(event) => setBotOKey(event.target.value)}>
              {botOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
          </label>
        )}
        <button className="btn-ghost" type="button" onClick={start}>New game</button>
        <label className="control-label control-checkbox">
          <input type="checkbox" checked={showTrace} onChange={(event) => setShowTrace(event.target.checked)} />
          Show bot reasoning
        </label>
      </div>

      <section className="match-stage" aria-label="Current Tic-Tac-Toe match">
        <div className="board-banner" aria-live="polite">{bannerText()}</div>
        {state && (
          <Board
            board={state.board}
            winningLine={state.winningLine ?? []}
            onCellClick={handleCellClick}
            disabled={boardDisabled}
          />
        )}
      </section>
      {error && <div className="panel" role="alert" style={{ marginTop: 16, borderLeft: '6px solid var(--x-color)' }}>{error}</div>}

      {showTrace && lastDecision?.explanation && (
        <div className="panel panel-tint" style={{ marginTop: 18 }}>
          <MascotSays size="small" text={`“${lastDecision.explanation}”${lastDecision.ruleId ? ` (rule: ${lastDecision.ruleId})` : ''}`} />
          {Array.isArray(lastDecision.trace) && lastDecision.trace.length > 0 && (
            <div style={{ marginTop: 12 }}>
              {lastDecision.trace.map((trace, index) => (
                <div key={index} className={`trace-row ${trace.matched ? 'matched' : 'skipped'}`}>
                  <span>{trace.matched ? '✓' : '–'}</span>
                  <span>{trace.ruleName ?? trace.ruleId ?? `Rule ${index + 1}`}{trace.matched ? ' matched' : ' did not match'}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
