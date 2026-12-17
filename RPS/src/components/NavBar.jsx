import React from 'react';
import { motion } from 'framer-motion';
import Mascot from './Mascot.jsx';
import SoundControls from './SoundControls.jsx';
import Icon from './Icons.jsx';
import { APP_NAME } from '../config/brand.js';

export const TABS = [
  { id: 'arena', label: 'Play', long: 'Game Arena', icon: 'play' },
  { id: 'workshop', label: 'Build', long: 'Bot Workshop', icon: 'wrench' },
  { id: 'training', label: 'Train', long: 'Training Lab', icon: 'flask' },
  { id: 'performance', label: 'Champions', long: 'Leaderboard', icon: 'trophy' },
  { id: 'missions', label: 'Missions', long: 'Missions', icon: 'map' }
];

export default function NavBar({ screen, onNavigate, muted, onToggleMuted }) {
  return (
    <header className="sticky top-0 z-40 bg-white/95 border-b-[3px] border-ink">
      <div className="max-w-7xl mx-auto flex items-center gap-3 px-3 sm:px-5 py-2">
        <button
          type="button"
          onClick={() => onNavigate('welcome')}
          className="flex items-center gap-2 shrink-0 rounded-2xl pr-2 active:scale-[0.97] transition-transform duration-150 ease-out"
          title="Back to the start"
        >
          <Mascot mood="happy" size={44} />
          <span className="text-left leading-none">
            <span className="block font-display font-extrabold text-xl text-ink">{APP_NAME}</span>
            <span className="hidden sm:block text-xs font-extrabold text-ink-2 tracking-wide">ROCK · PAPER · SCISSORS</span>
          </span>
        </button>

        {/* Desktop tabs sit in the header; on small screens they become a bottom dock. */}
        <nav
          aria-label="Main"
          className="fixed bottom-0 inset-x-0 z-40 flex justify-around gap-1 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] bg-white border-t-[3px] border-ink md:static md:flex-1 md:justify-center md:gap-2 md:p-0 md:bg-transparent md:border-0"
        >
          {TABS.map((tab) => {
            const active = screen === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onNavigate(tab.id)}
                aria-current={active ? 'page' : undefined}
                title={tab.long}
                className={`relative flex-1 md:flex-none flex flex-col md:flex-row items-center justify-center gap-0.5 md:gap-2 min-h-[56px] md:min-h-[48px] px-2 md:px-4 rounded-2xl font-display font-bold text-[0.8rem] sm:text-sm md:text-lg transition-colors duration-150 ${
                  active ? 'text-white' : 'text-ink hover:bg-ink/5'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="nav-pill"
                    className="absolute inset-0 rounded-2xl bg-grape border-[3px] border-ink shadow-[0_3px_0_#1b2559]"
                    transition={{ type: 'spring', duration: 0.38, bounce: 0.15 }}
                  />
                )}
                <Icon name={tab.icon} size={24} className="relative z-10" />
                <span className="relative z-10 leading-none">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="ml-auto md:ml-0 shrink-0">
          <SoundControls muted={muted} onToggle={onToggleMuted} />
        </div>
      </div>
    </header>
  );
}
