import { useState } from 'react';
import '../styles/mascot.css';

export default function Mascot({ size = 'normal' }) {
  return (
    <div className={`mascot ${size === 'small' ? 'small' : ''}`} aria-hidden="true">
      <div className="antenna" />
      <div className="head">
        <div className="eye left" />
        <div className="eye right" />
        <div className="cheek left" />
        <div className="cheek right" />
      </div>
      <div className="body">
        <div className="byte-screen" />
      </div>
    </div>
  );
}

export function MascotSays({ text, size }) {
  const [tipIndex, setTipIndex] = useState(0);
  const tips = [
    text,
    'Try one change at a time, then test your bot again.',
    'A good bot checks for a win and a block before choosing a favourite square.',
    'A match is just one test. Run more games to spot patterns.',
  ];

  function showNextTip() {
    setTipIndex((current) => (current + 1) % tips.length);
  }

  return (
    <div className="mascot-row">
      <button className="mascot-button" type="button" onClick={showNextTip} aria-label="Ask Byte for another bot-building tip" title="Click Byte for another tip">
        <Mascot size={size} />
      </button>
      <div className="speech-bubble" aria-live="polite">{tips[tipIndex]}</div>
    </div>
  );
}
