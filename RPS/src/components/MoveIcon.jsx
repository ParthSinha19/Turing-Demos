import React from 'react';

const INK = '#1b2559';

export const MOVE_META = {
  rock: { label: 'Rock', color: '#f4a259', soft: '#ffe9d1', text: 'Rock' },
  paper: { label: 'Paper', color: '#4cc9f0', soft: '#d8f5ff', text: 'Paper' },
  scissors: { label: 'Scissors', color: '#ff6b8b', soft: '#ffe0e8', text: 'Scissors' }
};

function Face({ cx, cy, s = 1 }) {
  return (
    <g>
      <ellipse cx={cx - 9 * s} cy={cy} rx={3.2 * s} ry={4.2 * s} fill={INK} />
      <ellipse cx={cx + 9 * s} cy={cy} rx={3.2 * s} ry={4.2 * s} fill={INK} />
      <circle cx={cx - 8 * s} cy={cy - 1.6 * s} r={1.1 * s} fill="#fff" />
      <circle cx={cx + 10 * s} cy={cy - 1.6 * s} r={1.1 * s} fill="#fff" />
      <path d={`M${cx - 5 * s} ${cy + 8 * s} Q${cx} ${cy + 13 * s} ${cx + 5 * s} ${cy + 8 * s}`} stroke={INK} strokeWidth={2.6 * s} fill="none" strokeLinecap="round" />
    </g>
  );
}

/** Original chunky cartoon icons for the three moves (no emoji, consistent everywhere). */
export function MoveGlyph({ move, size = 80, face = true }) {
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" className="overflow-visible">
      {move === 'rock' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d="M18 64C11 46 24 24 46 19c19-4 40 6 42 27 3 19-12 36-35 37-18 1-31-7-35-19z" fill="#b9b2a9" stroke={INK} strokeWidth="5" />
          <path d="M28 42c3-9 12-14 22-14" stroke="#fff" strokeOpacity=".7" strokeWidth="6" fill="none" />
          <path d="M66 30l-5 9 7 4M74 62l-8-3" stroke="#8d867d" strokeWidth="4" fill="none" />
          {face && <Face cx={52} cy={54} />}
        </g>
      )}
      {move === 'paper' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d="M26 10h34l16 16v62a4 4 0 0 1-4 4H26a4 4 0 0 1-4-4V14a4 4 0 0 1 4-4z" fill="#fff" stroke={INK} strokeWidth="5" />
          <path d="M60 10v12a4 4 0 0 0 4 4h12" fill="#d8e8ff" stroke={INK} strokeWidth="5" />
          <path d="M33 70h34M33 79h22" stroke="#7fb2ff" strokeWidth="5" fill="none" />
          {face && <Face cx={49} cy={46} />}
        </g>
      )}
      {move === 'scissors' && (
        <g strokeLinejoin="round" strokeLinecap="round">
          <path d="M50 54 76 6l8 5-22 50z" fill="#e8eef5" stroke={INK} strokeWidth="4.5" />
          <path d="M50 54 24 6l-8 5 22 50z" fill="#cfd9e6" stroke={INK} strokeWidth="4.5" />
          <path d="M44 62 30 80M56 62l14 18" stroke={INK} strokeWidth="13" fill="none" />
          <path d="M44 62 30 80M56 62l14 18" stroke="#ff6b8b" strokeWidth="6" fill="none" />
          <circle cx="26" cy="84" r="12" fill="#ff6b8b" stroke={INK} strokeWidth="5" />
          <circle cx="26" cy="84" r="4.5" fill="#fff" stroke={INK} strokeWidth="3" />
          <circle cx="74" cy="84" r="12" fill="#ff6b8b" stroke={INK} strokeWidth="5" />
          <circle cx="74" cy="84" r="4.5" fill="#fff" stroke={INK} strokeWidth="3" />
          <circle cx="50" cy="56" r="7" fill="#ffc93c" stroke={INK} strokeWidth="4" />
        </g>
      )}
    </svg>
  );
}

/**
 * Round "sticker" button-face for a move: coloured disc + glyph.
 * Used for round history, results, and the move picker.
 */
export default function MoveIcon({ move, size = 72, selected = false, dimmed = false, className = '', face = true }) {
  if (!move || !MOVE_META[move]) return null;
  const meta = MOVE_META[move];
  return (
    <span
      className={`relative inline-flex items-center justify-center rounded-full border-[3px] border-ink select-none ${dimmed ? 'opacity-40 saturate-50' : ''} ${className}`}
      style={{
        width: size,
        height: size,
        background: `radial-gradient(circle at 30% 25%, #fff 0%, ${meta.soft} 35%, ${meta.color} 130%)`,
        boxShadow: selected ? `0 0 0 5px ${meta.color}, 0 4px 0 5px ${INK}` : `0 ${Math.max(3, size / 16)}px 0 ${INK}`
      }}
    >
      <MoveGlyph move={move} size={size * 0.72} face={face && size >= 56} />
    </span>
  );
}
