import React, { useState } from 'react';
import { testProgrammerCode } from '../../utils/botFactory.js';
import Icon from '../Icons.jsx';
import { MASCOT_NAME } from '../../config/brand.js';
import { line } from '../../data/fizzLines.js';

const STARTER_CODE = `// Write the BODY of a function. It receives "context" and must
// return "rock", "paper" or "scissors".
//
// context.opponentHistory -> array of the opponent's earlier moves
// context.ownHistory      -> array of your bot's earlier moves
// context.round           -> current round number (1-based)
// context.random()        -> a fair random number between 0 and 1

const lastMove = context.opponentHistory.at(-1);

if (lastMove === 'rock') return 'paper';
if (lastMove === 'paper') return 'scissors';
if (lastMove === 'scissors') return 'rock';

const moves = ['rock', 'paper', 'scissors'];
return moves[Math.floor(context.random() * moves.length)];
`;

const SAMPLE_CONTEXT = {
  matchId: 'sandbox',
  round: 4,
  bestOf: 5,
  ownHistory: ['rock', 'paper', 'scissors'],
  opponentHistory: ['rock', 'rock', 'paper'],
  history: [],
  ownStats: { wins: 1, losses: 1, draws: 1 },
  opponentStats: { wins: 1, losses: 1, draws: 1 },
  playerId: 'sandbox-bot',
  opponentId: 'sandbox-opponent',
  random: Math.random
};

const CHEATS = [
  ['context.opponentHistory', "the opponent's earlier moves"],
  ['context.ownHistory', "your bot's earlier moves"],
  ['context.round', 'which round it is'],
  ['context.random()', 'a random number from 0 to 1']
];

export default function ProgrammerMode({ onSave }) {
  const [name, setName] = useState('My Code Bot');
  const [code, setCode] = useState(STARTER_CODE);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [running, setRunning] = useState(false);

  const runTest = async () => {
    setError(null);
    setResult(null);
    setRunning(true);
    try {
      const decision = await testProgrammerCode(code, SAMPLE_CONTEXT);
      setResult(decision);
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  const handleSave = async () => {
    setError(null);
    setRunning(true);
    try {
      await testProgrammerCode(code, SAMPLE_CONTEXT);
      onSave({ name, mode: 'programmer', code, version: '1.0.0' });
    } catch (err) {
      setError(err.message);
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
      <div>
        <p className="callout callout-info mb-5"><Icon name="bulb" size={24} /><span>{line('programmer', MASCOT_NAME)}</span></p>

        <div className="rounded-3xl border-[3px] border-ink overflow-hidden shadow-[0_6px_0_#1b2559] bg-[#16204f]">
          <div className="flex items-center justify-between px-4 py-2.5 bg-[#222d66] font-mono text-sm text-[#b9c2ff]">
            <span className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-coral" /><span className="w-3 h-3 rounded-full bg-sun" /><span className="w-3 h-3 rounded-full bg-mint" />
              <span className="ml-2">function chooseMove(context) {'{'}</span>
            </span>
            <span>{'}'}</span>
          </div>
          <textarea
            value={code}
            onChange={(e) => setCode(e.target.value)}
            spellCheck={false}
            rows={18}
            aria-label="Your bot's code"
            className="block w-full bg-transparent px-4 py-3 font-mono text-[0.95rem] leading-relaxed text-[#9ff3e1] caret-[#ffc93c] focus:outline-none resize-y"
          />
        </div>

        <div className="flex gap-3 mt-4">
          <button type="button" onClick={runTest} disabled={running} className="btn btn-sun">
            <Icon name="play" size={22} /> {running ? 'Running in the sandbox…' : 'Run test'}
          </button>
        </div>
        {error && (
          <div className="callout callout-error mt-4" role="alert">
            <Icon name="bolt" /> {error}
          </div>
        )}
        {result && (
          <div className="callout callout-ok mt-4 pop" role="status">
            <Icon name="check" size={24} strokeWidth={3.5} />
            <div>
              Against a sample history, your bot chose: <b>{result.move}</b>
              {result.predictedOpponentMove && <> · predicted opponent: <b>{result.predictedOpponentMove}</b></>}
              {result.explanation && <div className="italic mt-1 font-semibold">{result.explanation}</div>}
            </div>
          </div>
        )}
      </div>

      <div className="space-y-4 lg:sticky lg:top-24">
        <div className="card p-5">
          <h3 className="panel-title mb-3">Save your bot</h3>
          <label className="field-label" htmlFor="code-name">Bot name</label>
          <input id="code-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} className="field mb-4" />
          <button type="button" onClick={handleSave} disabled={!name.trim() || running} className="btn btn-primary btn-lg w-full">
            <Icon name="check" size={26} strokeWidth={3.5} /> {running ? 'Checking code…' : 'Save bot'}
          </button>
        </div>

        <div className="card-soft p-4">
          <h3 className="font-display font-extrabold text-lg mb-2 flex items-center gap-2"><Icon name="book" size={20} /> Cheat sheet</h3>
          <dl className="space-y-1.5 text-sm">
            {CHEATS.map(([code_, meaning]) => (
              <div key={code_}>
                <dt className="font-mono font-bold text-grape-d">{code_}</dt>
                <dd className="font-bold text-ink-2">{meaning}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="text-xs font-bold text-ink-2 px-1">
          Your code runs in its own safe space, away from the page. It can't touch the internet or your files, and a bot that takes too long is stopped.
        </p>
      </div>
    </div>
  );
}
