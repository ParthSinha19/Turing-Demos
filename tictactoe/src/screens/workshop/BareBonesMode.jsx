import { useState, useRef } from 'react';
import { useApp } from '../../store/AppContext.jsx';
import { getComponentCatalog } from '../../engine/index.js';

const catalog = getComponentCatalog();
// Bare-Bones hides the "programmer"-flavoured components (variables) to keep
// the open workspace focused on tactics kids can reason about visually.
const SIMPLE_CONDITIONS = catalog.conditions.filter((condition) => [
  'always', 'has-winning-move', 'opponent-has-winning-move', 'center-available',
  'corner-available', 'side-available', 'has-fork-move', 'opponent-has-fork',
].includes(condition.type));
const ACTIONS = catalog.actions.filter((action) => [
  'select-winning-move', 'select-blocking-move', 'select-fork-move', 'select-center',
  'select-corner', 'select-opposite-corner', 'select-side', 'select-safest-move',
  'select-random-move',
].includes(action.type));

let ruleSeq = 0;

export default function BareBonesMode() {
  const { factories, saveBot, showToast, nextBotVersion } = useApp();
  const [botName, setBotName] = useState('My First Bot');
  const [rules, setRules] = useState([]);
  const [saving, setSaving] = useState(false);
  const dragIndex = useRef(null);

  function addRule() {
    setRules((prev) => [
      ...prev,
      {
        key: `r${ruleSeq++}`,
        id: `rule-${Date.now().toString(36)}-${ruleSeq}`,
        name: 'New rule',
        conditionType: SIMPLE_CONDITIONS[0].type,
        actionType: ACTIONS[0].type,
      },
    ]);
  }

  function updateRule(key, patch) {
    setRules((prev) => prev.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  }

  function removeRule(key) {
    setRules((prev) => prev.filter((r) => r.key !== key));
  }

  function onDragStart(index) { dragIndex.current = index; }
  function onDrop(index) {
    setRules((prev) => {
      const next = [...prev];
      const [moved] = next.splice(dragIndex.current, 1);
      next.splice(index, 0, moved);
      return next;
    });
    dragIndex.current = null;
  }

  async function handleSave() {
    setSaving(true);
    try {
      const name = botName.trim() || 'My Bot';
      const version = await nextBotVersion(name, 'bare-bones');
      // Priority mirrors list order — top of the stack runs first.
      // Agent 1's strategy engine sorts rules by descending priority.
      const total = rules.length;
      const config = rules.map((r, i) => ({
        id: r.id,
        name: r.name,
        priority: total - i,
        when: { type: r.conditionType },
        action: { type: r.actionType },
      }));
      const bot = factories.createBareBonesBot({
        id: `barebones-${Date.now().toString(36)}`,
        name,
        version,
        rules: config,
        fallback: { type: 'select-random-move' },
      });
      await saveBot(bot);
      showToast(`${bot.name} saved! Your bot has ${config.length} rule(s). 🤖`);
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
          This is your open workspace. Add rule blocks, pick what they check and what they
          do, then drag to reorder — the top rule runs first. If nothing matches, your bot
          picks a random free square.
        </p>
      </div>

      <div className="panel" style={{ marginTop: 16, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <label className="bot-name-label">
          Bot name
          <input className="bot-name-input" value={botName} onChange={(e) => setBotName(e.target.value)} />
        </label>
        <button className="btn-secondary" onClick={addRule}>+ Add rule block</button>
        <button className="btn-primary" onClick={handleSave} disabled={rules.length === 0 || saving}>{saving ? 'Saving…' : '💾 Save this bot'}</button>
      </div>

      <div className="rule-stack">
        {rules.length === 0 && (
          <div className="panel" style={{ textAlign: 'center', color: 'var(--ink-soft)' }}>
            No rules yet — add a block to get started.
          </div>
        )}
        {rules.map((rule, index) => (
          <div
            key={rule.key}
            className="panel rule-block"
            draggable
            onDragStart={() => onDragStart(index)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => onDrop(index)}
          >
            <span className="rule-order">⠿ <b>{index + 1}</b></span>
            <input
              value={rule.name}
              onChange={(e) => updateRule(rule.key, { name: e.target.value })}
              className="rule-name-input"
            />
            <span>If</span>
            <select value={rule.conditionType} onChange={(e) => updateRule(rule.key, { conditionType: e.target.value })}>
              {SIMPLE_CONDITIONS.map((c) => (
                <option key={c.type} value={c.type}>{c.label}</option>
              ))}
            </select>
            <span>then</span>
            <select value={rule.actionType} onChange={(e) => updateRule(rule.key, { actionType: e.target.value })}>
              {ACTIONS.map((a) => (
                <option key={a.type} value={a.type}>{a.label}</option>
              ))}
            </select>
            <button className="btn-ghost rule-remove" onClick={() => removeRule(rule.key)}>Remove</button>
          </div>
        ))}
      </div>
    </div>
  );
}
