import React, { useMemo, useState } from 'react';
import { getComponentReference } from '../../engine/bots/components/index.js';
import { StrategyBot } from '../../engine/bots/Bot.js';
import Icon from '../Icons.jsx';
import { MASCOT_NAME } from '../../config/brand.js';
import { line } from '../../data/fizzLines.js';

const DEFAULT_CONFIG = {
  random: {},
  fixed: { move: 'rock' },
  conditional: {
    rules: [{ when: { opponentLastMove: 'rock' }, move: 'paper', label: 'Beat a Rock' }]
  },
  'history-counter': {},
  frequency: { windowSize: 10 },
  pattern: { patternLength: 2 },
  prediction: { windowSize: 20 },
  'counter-strategy': { windowSize: 8, fallbackPrediction: 'rock' }
};

const TILE_COLORS = ['#ffc93c', '#ff8fa3', '#5fe3cf', '#8ab8ff', '#ffb36b', '#c3b4ff', '#9be37a', '#7fd8ff'];

let compIdCounter = 0;

export default function BareBonesMode({ onSave }) {
  const reference = useMemo(() => getComponentReference(), []);
  const [name, setName] = useState('My Strategy Bot');
  const [components, setComponents] = useState([]);
  const [error, setError] = useState(null);
  const [testResult, setTestResult] = useState(null);

  const colorFor = (type) => TILE_COLORS[Math.max(0, reference.findIndex((r) => r.type === type)) % TILE_COLORS.length];

  const addComponent = (type) => {
    compIdCounter += 1;
    setComponents((prev) => [
      ...prev,
      {
        id: `comp-${compIdCounter}`,
        type,
        config: JSON.parse(JSON.stringify(DEFAULT_CONFIG[type] ?? {})),
        priority: 1,
        weight: 1,
        enabled: true,
        configText: JSON.stringify(DEFAULT_CONFIG[type] ?? {}, null, 2)
      }
    ]);
  };

  const updateComponent = (id, patch) => {
    setComponents((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  };

  const removeComponent = (id) => setComponents((prev) => prev.filter((c) => c.id !== id));

  const buildDescriptorComponents = () =>
    components.map((c) => {
      let config = {};
      try {
        config = c.configText.trim() ? JSON.parse(c.configText) : {};
      } catch {
        throw new Error(`The settings for "${c.type}" aren't valid — check for a missing comma or bracket.`);
      }
      return {
        id: c.id,
        type: c.type,
        config,
        priority: Number.isFinite(Number(c.priority)) ? Math.max(0, Number(c.priority)) : 1,
        weight: Number.isFinite(Number(c.weight)) ? Math.max(0, Number(c.weight)) : 1,
        enabled: c.enabled
      };
    });

  const testBuild = () => {
    setError(null);
    setTestResult(null);
    try {
      const comps = buildDescriptorComponents();
      const bot = new StrategyBot({ id: 'test-bot', name, components: comps });
      // run a few sample decisions against a tiny fake history to sanity-check it doesn't throw
      const context = {
        matchId: 'test',
        round: 3,
        bestOf: 5,
        ownHistory: ['rock', 'paper'],
        opponentHistory: ['rock', 'rock'],
        history: [],
        ownStats: { wins: 1, losses: 1, draws: 0 },
        opponentStats: { wins: 1, losses: 1, draws: 0 },
        playerId: 'test-bot',
        opponentId: 'opp',
        random: Math.random
      };
      const decision = bot.chooseDecision(context);
      setTestResult(decision);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSave = () => {
    setError(null);
    try {
      const comps = buildDescriptorComponents();
      // eslint-disable-next-line no-new
      new StrategyBot({ id: 'validate', name, components: comps }); // throws on invalid config
      onSave({ name, mode: 'barebones', components: comps, version: '1.0.0' });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="grid lg:grid-cols-[300px_1fr] gap-6 items-start">
      <div className="card p-4 lg:sticky lg:top-24">
        <h3 className="panel-title mb-1">Toolbox</h3>
        <p className="text-sm font-bold text-ink-2 mb-3">Tap a piece to add it to your bot's brain.</p>
        <ul className="space-y-2">
          {reference.map((c) => (
            <li key={c.type}>
              <button
                type="button"
                onClick={() => addComponent(c.type)}
                className="w-full flex items-center gap-3 text-left rounded-2xl border-[2.5px] border-ink bg-white px-3 py-2 transition-[transform,background-color] duration-150 ease-out active:scale-[0.97] hover:bg-sun/20"
                title={c.description}
              >
                <span className="grid place-items-center w-9 h-9 rounded-xl border-[2.5px] border-ink shrink-0" style={{ background: colorFor(c.type) }}>
                  <Icon name="puzzle" size={20} />
                </span>
                <span className="min-w-0">
                  <span className="block font-display font-bold leading-tight">{c.label}</span>
                  <span className="block text-xs font-bold text-ink-2 leading-snug">{c.description}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <p className="callout callout-info mb-5"><Icon name="bulb" size={24} /><span>{line('barebones', MASCOT_NAME)}</span></p>

        <div className="card p-4 mb-4 flex flex-wrap items-end gap-3">
          <div className="flex-1 min-w-[220px]">
            <label className="field-label" htmlFor="bb-name">Bot name</label>
            <input id="bb-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} className="field font-display text-lg" />
          </div>
          <button type="button" onClick={testBuild} className="btn btn-sun">
            <Icon name="bolt" size={22} /> Test build
          </button>
          <button type="button" onClick={handleSave} disabled={!name.trim()} className="btn btn-primary">
            <Icon name="check" size={22} strokeWidth={3.5} /> Save bot
          </button>
        </div>

        {error && (
          <div className="callout callout-error mb-4" role="alert">
            <Icon name="bolt" /> {error}
          </div>
        )}
        {testResult && (
          <div className="callout callout-ok mb-4 pop" role="status">
            <Icon name="check" size={24} strokeWidth={3.5} />
            <div>
              Test decision against a sample history → move: <b>{testResult.move}</b>
              {testResult.predictedOpponentMove && <> · predicted opponent: <b>{testResult.predictedOpponentMove}</b></>}
              {testResult.explanation && <div className="italic mt-1 font-semibold">{testResult.explanation}</div>}
            </div>
          </div>
        )}

        {components.length === 0 && (
          <div className="card-soft p-8 text-center">
            <Icon name="puzzle" size={44} className="mx-auto text-ink-3 mb-2" />
            <p className="font-bold text-ink-2">Your brain is empty! Add pieces from the toolbox. (An empty bot just picks at random.)</p>
          </div>
        )}

        <ul className="space-y-3">
          {components.map((c) => {
            const meta = reference.find((r) => r.type === c.type);
            return (
              <li key={c.id} className="pop card p-4" style={{ opacity: c.enabled ? 1 : 0.7 }}>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="grid place-items-center w-11 h-11 rounded-xl border-[3px] border-ink shrink-0" style={{ background: colorFor(c.type) }}>
                      <Icon name="puzzle" size={22} />
                    </span>
                    <div className="min-w-0">
                      <div className="font-display font-extrabold text-lg leading-tight">{meta?.label ?? c.type}</div>
                      <label className="inline-flex items-center gap-2 text-sm font-extrabold text-ink-2 cursor-pointer">
                        <input type="checkbox" checked={c.enabled} onChange={(e) => updateComponent(c.id, { enabled: e.target.checked })} className="w-5 h-5 accent-[#6c4dff]" />
                        switched on
                      </label>
                    </div>
                  </div>
                  <button type="button" onClick={() => removeComponent(c.id)} className="btn btn-sm" aria-label={`Remove ${meta?.label ?? c.type}`}>
                    <Icon name="trash" size={18} /> Remove
                  </button>
                </div>

                <details className="mt-3 group">
                  <summary className="cursor-pointer select-none font-extrabold text-grape-d inline-flex items-center gap-1 rounded-lg px-1 -mx-1 list-none [&::-webkit-details-marker]:hidden">
                    <Icon name="chevron" size={18} className="transition-transform duration-200 ease-out group-open:rotate-180" />
                    Fine-tune this piece
                  </summary>
                  <div className="mt-3 grid sm:grid-cols-2 gap-3">
                    <div>
                      <label className="field-label" htmlFor={`${c.id}-priority`}>Priority (1 is checked first)</label>
                      <input id={`${c.id}-priority`} type="number" min={1} value={c.priority} onChange={(e) => updateComponent(c.id, { priority: e.target.value })} className="field" />
                    </div>
                    <div>
                      <label className="field-label" htmlFor={`${c.id}-weight`}>Weight (how much it matters)</label>
                      <input id={`${c.id}-weight`} type="number" min={0} step={0.1} value={c.weight} onChange={(e) => updateComponent(c.id, { weight: e.target.value })} className="field" />
                    </div>
                  </div>
                  <label className="field-label mt-3" htmlFor={`${c.id}-config`}>Settings (JSON)</label>
                  <textarea
                    id={`${c.id}-config`}
                    value={c.configText}
                    onChange={(e) => updateComponent(c.id, { configText: e.target.value })}
                    rows={3}
                    spellCheck={false}
                    className="w-full rounded-2xl border-[3px] border-ink bg-[#16204f] text-[#9ff3e1] px-3 py-2 font-mono text-sm"
                  />
                </details>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
