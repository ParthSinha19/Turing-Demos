import React from 'react';
import Icon from './Icons.jsx';
import { useCalm } from '../hooks/useCalmMode.jsx';

export default function SoundControls({ muted, onToggle, onClick }) {
  const { calm, toggleCalm } = useCalm();
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        className="btn btn-sm btn-sun"
        onClick={() => {
          onToggle();
          onClick?.();
        }}
        aria-pressed={!muted}
        title={muted ? 'Turn sound on' : 'Turn sound off'}
      >
        <Icon name={muted ? 'mute' : 'volume'} size={22} />
        <span className="hidden lg:inline">{muted ? 'Sound off' : 'Sound on'}</span>
        <span className="sr-only lg:hidden">{muted ? 'Sound off' : 'Sound on'}</span>
      </button>
      <button
        type="button"
        className="btn btn-sm btn-sky"
        onClick={toggleCalm}
        aria-pressed={calm}
        title={calm ? 'Calm mode is on: less movement. Tap for full fun.' : 'Tap for calm mode: less movement.'}
      >
        <Icon name={calm ? 'moon' : 'sparkle'} size={22} />
        <span className="hidden lg:inline">{calm ? 'Calm' : 'Lively'}</span>
        <span className="sr-only lg:hidden">{calm ? 'Calm mode on' : 'Calm mode off'}</span>
      </button>
    </div>
  );
}
