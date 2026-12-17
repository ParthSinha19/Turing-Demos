import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import AssistedMode from './workshop/AssistedMode.jsx';
import BareBonesMode from './workshop/BareBonesMode.jsx';
import ProgrammerMode from './workshop/ProgrammerMode.jsx';
import FizzSays from './FizzSays.jsx';
import Icon, { Star } from './Icons.jsx';
import { useBotStore } from '../context/BotStoreContext.jsx';
import { MASCOT_NAME } from '../config/brand.js';
import { line } from '../data/fizzLines.js';

const MODES = [
  { id: 'assisted', level: 1, label: 'Assisted', icon: 'compass', color: '#ffc93c', blurb: 'Pick a ready-made strategy card' },
  { id: 'barebones', level: 2, label: 'Bare-Bones', icon: 'puzzle', color: '#1fc8b0', blurb: 'Snap pieces together to build a brain' },
  { id: 'programmer', level: 3, label: 'Programmer', icon: 'code', color: '#ff6b8b', blurb: 'Write real code for your bot' }
];

const MODE_META = Object.fromEntries(MODES.map((m) => [m.id, m]));

/** Delete needs two taps so a slip of the finger can't lose a bot. */
function ConfirmDelete({ onConfirm, label }) {
  const [armed, setArmed] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={`btn btn-sm shrink-0 ${armed ? 'btn-coral' : ''}`}
      aria-label={armed ? `Really delete ${label}?` : `Delete ${label}`}
      onClick={() => {
        if (armed) {
          onConfirm();
        } else {
          setArmed(true);
          timer.current = setTimeout(() => setArmed(false), 2600);
        }
      }}
    >
      <Icon name="trash" size={18} />
      {armed ? 'Sure?' : <span className="sr-only">Delete</span>}
    </button>
  );
}

export default function BotWorkshop({ sound }) {
  const [mode, setMode] = useState('assisted');
  const [justSaved, setJustSaved] = useState(null);
  const { bots, addBot, removeBot } = useBotStore();
  const savedTimer = useRef(null);
  useEffect(() => () => clearTimeout(savedTimer.current), []);

  const handleSave = (descriptor) => {
    const saved = addBot(descriptor);
    setJustSaved(saved.name);
    sound.play('win');
    clearTimeout(savedTimer.current);
    savedTimer.current = setTimeout(() => setJustSaved(null), 3500);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
      <h2 className="font-display font-extrabold text-4xl mb-1">Bot Workshop</h2>
      <p className="text-ink-2 font-bold mb-5">Build a bot, then test it in the Arena, the Training Lab or the Champions board.</p>

      <FizzSays mood={justSaved ? 'excited' : 'happy'} className="mb-6">
        {justSaved ? `Wow, "${justSaved}" is saved! Take it to the Arena and see how it does.` : line('workshop', MASCOT_NAME)}
      </FizzSays>

      <div className="grid sm:grid-cols-3 gap-3 sm:gap-4 mb-7" role="group" aria-label="Choose how to build">
        {MODES.map((m) => {
          const active = mode === m.id;
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={active}
              onClick={() => setMode(m.id)}
              className={`relative flex sm:flex-col items-center sm:items-start gap-4 sm:gap-2 text-left rounded-3xl p-4 border-[3px] border-ink transition-[transform,background-color] duration-200 ease-out active:scale-[0.98] ${
                active ? 'bg-white shadow-[0_6px_0_#1b2559] -translate-y-0.5' : 'bg-white/70 shadow-[0_3px_0_rgba(27,37,89,0.5)] hover:bg-white'
              }`}
            >
              <span className="grid place-items-center w-14 h-14 rounded-2xl border-[3px] border-ink shrink-0" style={{ background: m.color }}>
                <Icon name={m.icon} size={30} />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 font-display font-extrabold text-xl leading-none">
                  Level {m.level}: {m.label}
                </span>
                <span className="block text-sm font-bold text-ink-2 mt-1">{m.blurb}</span>
                <span className="flex gap-0.5 mt-1.5" aria-hidden="true">
                  {[1, 2, 3].map((n) => (
                    <Star key={n} size={18} filled={n <= m.level} />
                  ))}
                </span>
              </span>
              {active && <span className="absolute top-3 right-3 grid place-items-center w-7 h-7 rounded-full bg-mint border-[2.5px] border-ink pop"><Icon name="check" size={16} strokeWidth={3.5} /></span>}
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {justSaved && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.23, 1, 0.32, 1] }}
            className="callout callout-ok mb-6"
            role="status"
          >
            <Icon name="check" size={26} strokeWidth={3.5} />
            <span>“{justSaved}” is saved! Head to the Arena or Training Lab to try it out.</span>
          </motion.div>
        )}
      </AnimatePresence>

      <div key={mode} className="page-enter">
        {mode === 'assisted' && <AssistedMode onSave={handleSave} />}
        {mode === 'barebones' && <BareBonesMode onSave={handleSave} />}
        {mode === 'programmer' && <ProgrammerMode onSave={handleSave} />}
      </div>

      {bots.length > 0 && (
        <div className="mt-12">
          <h3 className="font-display font-extrabold text-2xl mb-1">Your saved bots</h3>
          <p className="text-sm font-bold text-ink-2 mb-3">Save a bot with the same name again to make a new version you can compare.</p>
          <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {bots.map((b, i) => {
              const meta = MODE_META[b.mode] || MODES[0];
              return (
                <li key={b.id} className="rise card flex items-center gap-3 p-3" style={{ '--i': i }}>
                  <span className="grid place-items-center w-12 h-12 rounded-2xl border-[3px] border-ink shrink-0" style={{ background: meta.color }}>
                    <Icon name="bot" size={26} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="font-display font-extrabold text-lg leading-tight truncate">{b.name}</div>
                    <div className="text-xs font-extrabold text-ink-2 uppercase tracking-wide">{meta.label} · v{b.version ?? '1.0.0'}</div>
                  </div>
                  <ConfirmDelete label={b.name} onConfirm={() => removeBot(b.id)} />
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
