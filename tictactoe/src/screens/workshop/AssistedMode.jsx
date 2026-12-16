import { useState } from 'react';
import { useApp } from '../../store/AppContext.jsx';
import { MascotSays } from '../../components/Mascot.jsx';

const TEMPLATES = [
  { id: 'starter', name: 'Starter', blurb: 'Win, block, take the centre, then a corner. A great first bot.' },
  { id: 'defender', name: 'Defender', blurb: 'Win, block, dodge forks, then play it safe.' },
  { id: 'attacker', name: 'Attacker', blurb: 'Win, block, build forks, and race for the centre.' },
];

export default function AssistedMode() {
  const { factories, saveBot, showToast, nextBotVersion } = useApp();
  const [template, setTemplate] = useState('starter');
  const [botName, setBotName] = useState('Comet');
  const [saving, setSaving] = useState(false);

  async function handleSave() {
    setSaving(true);
    try {
      const name = botName.trim() || 'My Bot';
      const version = await nextBotVersion(name, 'assisted');
      const bot = factories.createAssistedBot({
        id: `assisted-${Date.now().toString(36)}`,
        name,
        version,
        template,
      });
      await saveBot(bot);
      showToast(`${bot.name} saved to your bot library! 🎉`);
    } catch (error) {
      showToast(error?.message ?? 'The bot could not be saved.');
    } finally {
      setSaving(false);
    }
  }


  return (
    <div>
      <MascotSays
        size="small"
        text="Pick a starting style for your bot, give it a name, then try it out on the Play screen!"
      />
      <div className="card-grid" style={{ marginTop: 18 }}>
        {TEMPLATES.map((t) => (
          <button
            key={t.id}
            className={`mode-card template-card ${t.id} ${template === t.id ? 'selected' : ''}`}
            onClick={() => setTemplate(t.id)}
          >
            <h3 className="title-font">{t.name}</h3>
            <p>{t.blurb}</p>
          </button>
        ))}
      </div>

      <div className="panel" style={{ marginTop: 20 }}>
        <h3 className="title-font">Strategy steps</h3>
        <ol style={{ lineHeight: 1.9, paddingLeft: 20 }}>
          {TEMPLATE_STEPS[template].map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </div>

      <div className="panel" style={{ marginTop: 20, display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap' }}>
        <label className="bot-name-label">
          Bot name
          <input
            className="bot-name-input"
            value={botName}
            onChange={(e) => setBotName(e.target.value)}
          />
        </label>
        <button className="btn-primary" onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : '💾 Save this bot'}</button>
      </div>
    </div>
  );
}

const TEMPLATE_STEPS = {
  starter: [
    'Win when a winning square is available.',
    'Block the opponent when they can win next turn.',
    'Take the centre square if it is free.',
    'Otherwise, take a corner.',
  ],
  defender: [
    'Win when a winning square is available.',
    'Block the opponent when they can win next turn.',
    'Reduce fork risk when the opponent threatens one.',
    'Otherwise, choose the safest available square.',
  ],
  attacker: [
    'Win when a winning square is available.',
    'Never allow an immediate loss — block it.',
    'Create a fork when possible.',
    'Claim the centre, then the opposite corner, then any corner.',
  ],
};
