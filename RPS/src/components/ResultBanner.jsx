import React from 'react';
import { motion } from 'framer-motion';

const CONFIG = {
  win: { text: 'You win this round!', bg: '#9af0d8' },
  lose: { text: 'The bot wins this round!', bg: '#ffb8c2' },
  draw: { text: "It's a draw!", bg: '#ffe08a' }
};

/** Big sticker-style round result. Re-animates every round via `roundKey`. */
export default function ResultBanner({ outcome, roundKey }) {
  const cfg = outcome ? CONFIG[outcome] : null;
  return (
    <div role="status" aria-live="polite" className="min-h-[3.5rem] flex items-center justify-center">
      {cfg && (
        <motion.div
          key={`${outcome}-${roundKey}`}
          initial={{ opacity: 0, scale: 0.85, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', duration: 0.4, bounce: 0.3 }}
          className="font-display font-extrabold text-2xl sm:text-3xl px-6 py-2 rounded-full border-[3px] border-ink shadow-[0_5px_0_#1b2559]"
          style={{ background: cfg.bg }}
        >
          {cfg.text}
        </motion.div>
      )}
    </div>
  );
}
