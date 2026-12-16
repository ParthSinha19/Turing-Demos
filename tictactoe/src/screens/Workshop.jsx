import { useState } from 'react';
import AssistedMode from './workshop/AssistedMode.jsx';
import BareBonesMode from './workshop/BareBonesMode.jsx';
import ProgrammerMode from './workshop/ProgrammerMode.jsx';
import { MascotSays } from '../components/Mascot.jsx';

const MODES = [
  { id: 'assisted', label: 'Guided build', className: 'assisted', note: 'Start with a ready-made strategy' },
  { id: 'barebones', label: 'Build with blocks', className: 'barebones', note: 'Arrange your own rules' },
  { id: 'programmer', label: 'Write code', className: 'programmer', note: 'Create a bot with JavaScript' },
];

export default function Workshop({ initialMode = 'assisted' }) {
  const [mode, setMode] = useState(initialMode);

  return (
    <div className="screen">
      <h2 className="title-font">Bot Workshop</h2>
      <MascotSays size="small" text="Choose a mode — guided, open, or full-code — then build your bot!" />
      <p className="workshop-version-note">Save another bot with the same name and creation mode to create the next numbered version. Compare saved versions in the Arena.</p>

      <div className="workshop-mode-tabs" role="tablist" aria-label="Choose a bot creation mode">
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={mode === m.id}
            className={`workshop-mode-tab ${m.className} ${mode === m.id ? 'active' : ''}`}
            onClick={() => setMode(m.id)}
          >
            <strong>{m.label}</strong>
            <small>{m.note}</small>
          </button>
        ))}
      </div>

      <div className="workshop-mode-content">
        {mode === 'assisted' && <AssistedMode />}
        {mode === 'barebones' && <BareBonesMode />}
        {mode === 'programmer' && <ProgrammerMode />}
      </div>
    </div>
  );
}
