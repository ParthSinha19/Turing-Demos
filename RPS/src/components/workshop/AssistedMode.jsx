import React, { useState } from 'react';
import { ASSISTED_TEMPLATES } from '../../engine/modes/assisted.js';
import Icon from '../Icons.jsx';
import { MASCOT_NAME } from '../../config/brand.js';
import { line } from '../../data/fizzLines.js';

const TEMPLATE_CARDS = [
  { key: 'randomExplorer', icon: 'dice', color: '#ffc93c', tip: 'A great first bot: it tries every move with no pattern at all.' },
  { key: 'lastMoveCounter', icon: 'bolt', color: '#ff8fa3', tip: 'Watches what the opponent just played, then beats it.' },
  { key: 'frequencyScout', icon: 'chart', color: '#5fe3cf', tip: 'Counts recent moves and counters whichever one shows up most.' },
  { key: 'patternSpotter', icon: 'search', color: '#8ab8ff', tip: 'Looks back through history for a repeating two-move sequence.' }
];

export default function AssistedMode({ onSave }) {
  const [selected, setSelected] = useState('randomExplorer');
  const [name, setName] = useState('My First Bot');
  const template = ASSISTED_TEMPLATES[selected];

  return (
    <div className="grid lg:grid-cols-[1fr_340px] gap-6 items-start">
      <div>
        <p className="callout callout-info mb-5"><Icon name="bulb" size={24} /><span>{line('assisted', MASCOT_NAME)}</span></p>

        <div className="grid sm:grid-cols-2 gap-4" role="radiogroup" aria-label="Strategy cards">
          {TEMPLATE_CARDS.map((card, i) => {
            const t = ASSISTED_TEMPLATES[card.key];
            const isSelected = selected === card.key;
            return (
              <button
                key={card.key}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setSelected(card.key)}
                style={{ '--i': i }}
                className={`rise relative text-left rounded-3xl p-5 border-[3px] border-ink transition-[transform,box-shadow,background-color] duration-200 ease-out active:scale-[0.98] ${
                  isSelected ? 'bg-white shadow-[0_6px_0_#1b2559] -translate-y-0.5' : 'bg-white/75 shadow-[0_3px_0_rgba(27,37,89,0.5)] hover:bg-white'
                }`}
              >
                <span className="grid place-items-center w-14 h-14 rounded-2xl border-[3px] border-ink mb-3" style={{ background: card.color }}>
                  <Icon name={card.icon} size={30} />
                </span>
                <span className="block font-display font-extrabold text-xl">{t.name}</span>
                <span className="block text-sm font-bold text-ink-2 mt-1">{t.description}</span>
                <span className="block text-sm font-extrabold text-grape-d mt-2">{card.tip}</span>
                {isSelected && (
                  <span className="absolute top-3 right-3 grid place-items-center w-8 h-8 rounded-full bg-mint border-[3px] border-ink pop">
                    <Icon name="check" size={18} strokeWidth={3.5} />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card p-5 lg:sticky lg:top-24">
        <h3 className="panel-title mb-3">Save your bot</h3>
        <label className="field-label" htmlFor="assisted-name">Bot name</label>
        <input id="assisted-name" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} className="field mb-4" />
        <p className="font-bold mb-4">
          Strategy: <span className="font-extrabold text-grape-d">{template.name}</span>
        </p>
        <button
          type="button"
          onClick={() => onSave({ name, mode: 'assisted', template: selected, version: '1.0.0' })}
          disabled={!name.trim()}
          className="btn btn-primary btn-lg w-full"
        >
          <Icon name="check" size={26} strokeWidth={3.5} /> Save bot
        </button>
      </div>
    </div>
  );
}
