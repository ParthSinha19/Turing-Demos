import { useState } from 'react';
import { useApp } from '../../store/AppContext.jsx';
import { createGameState, getObservation, validateProgrammerSource } from '../../engine/index.js';

const DEFAULT_SOURCE = `// observation.legalMoves lists the empty squares (0-8).
// Return a square number, or { move, explanation }.
if (observation.legalMoves.includes(4)) {
  return { move: 4, explanation: 'The centre is open, so I take it.' };
}
return { move: observation.legalMoves[0], explanation: 'I choose the first free square.' };
`;

export default function ProgrammerMode() {
  const { factories, saveBot, showToast, sandbox, nextBotVersion } = useApp();
  const [botName, setBotName] = useState('Logic Bot');
  const [source, setSource] = useState(DEFAULT_SOURCE);
  const [testResult, setTestResult] = useState(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);

  async function runTest() {
    setTesting(true);
    setTestResult(null);
    try {
      const validation = await validateProgrammerSource(source, sandbox);
      if (validation !== true) {
        setTestResult({ ok: false, message: validation.reason ?? validation.errors?.[0]?.message ?? 'Your code has a syntax problem.' });
        return;
      }

      const state = createGameState();
      const observation = getObservation(state, 'X');
      const startedAt = performance.now();
      const result = await sandbox.run(source, observation, {
        legalMoves: observation.legalMoves,
        ownMark: 'X',
        opponentMark: 'O',
        moveNumber: 1,
        settings: observation.settings,
        parameters: {},
        variables: {},
        seed: 1,
        turn: 1,
        limits: { maxRuntimeMs: 150 },
      });
      const elapsed = Math.round(performance.now() - startedAt);
      const move = typeof result === 'number' ? result : result?.move;
      const ok = Number.isInteger(move) && observation.legalMoves.includes(move);
      setTestResult({
        ok,
        message: ok
          ? `Your bot chose square ${move + 1} in ${elapsed}ms. ${result?.explanation ?? ''}`
          : `The result was not a legal opening move. ${result?.explanation ?? 'Check the returned square and try again.'}`,
      });
    } catch (error) {
      setTestResult({ ok: false, message: error?.message ?? 'The sandbox could not run this program.' });
    } finally {
      setTesting(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const validation = await validateProgrammerSource(source, sandbox);
      if (validation !== true) {
        showToast(validation.reason ?? validation.errors?.[0]?.message ?? 'Fix the code problem before saving.');
        return;
      }
      const name = botName.trim() || 'My Bot';
      const version = await nextBotVersion(name, 'programmer');
      const bot = factories.createProgrammerBot({
        id: `programmer-${Date.now().toString(36)}`,
        name,
        version,
        source,
        sandbox,
      });
      await saveBot(bot);
      showToast(`${bot.name} saved. Test it on the Play screen.`);
    } catch (error) {
      showToast(error?.message ?? 'The bot could not be saved.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="panel panel-tint">
        <p style={{ margin: 0 }}>
          Write JavaScript that returns a legal square. Each test runs in a fresh, isolated worker with a 150 ms execution limit. The worker is terminated after the test, including when your code gets stuck.
        </p>
      </div>

      <div className="panel" style={{ marginTop: 16, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <label className="control-label">
          Bot name
          <input value={botName} onChange={(event) => setBotName(event.target.value)} maxLength={40} />
        </label>
        <button className="btn-secondary" type="button" onClick={runTest} disabled={testing || saving}>
          {testing ? 'Testing…' : 'Test move'}
        </button>
        <button className="btn-primary" type="button" onClick={handleSave} disabled={saving || testing}>
          {saving ? 'Saving…' : 'Save this bot'}
        </button>
      </div>

      <label className="editor-label" htmlFor="bot-source">Bot program</label>
      <textarea
        id="bot-source"
        className="code-editor"
        style={{ marginTop: 8 }}
        value={source}
        onChange={(event) => setSource(event.target.value)}
        spellCheck={false}
        maxLength={20000}
        aria-describedby="program-limit"
      />
      <p id="program-limit" className="lesson-hint">{source.length.toLocaleString()} / 20,000 characters</p>

      {testResult && (
        <div className="panel" role="status" style={{ marginTop: 14, borderLeft: `6px solid ${testResult.ok ? 'var(--win-color)' : 'var(--x-color)'}` }}>
          {testResult.ok ? 'Test passed. ' : 'Test needs work. '}{testResult.message}
        </div>
      )}
    </div>
  );
}
