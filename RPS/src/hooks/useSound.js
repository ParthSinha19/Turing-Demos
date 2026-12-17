import { useRef, useCallback, useState, useEffect } from 'react';

// Tiny synthesized sound effects via WebAudio — no external audio assets required.
// Keeps the deliverable self-contained and avoids licensing/asset-loading issues.

const PRESETS = {
  click: [{ freq: 420, dur: 0.06, type: 'square', gain: 0.15 }],
  select: [{ freq: 520, dur: 0.08, type: 'triangle', gain: 0.18 }],
  reveal: [
    { freq: 300, dur: 0.07, type: 'sawtooth', gain: 0.12 },
    { freq: 420, dur: 0.07, type: 'sawtooth', gain: 0.12, delay: 0.07 },
    { freq: 560, dur: 0.09, type: 'sawtooth', gain: 0.14, delay: 0.14 }
  ],
  win: [
    { freq: 523, dur: 0.1, type: 'triangle', gain: 0.2 },
    { freq: 659, dur: 0.1, type: 'triangle', gain: 0.2, delay: 0.1 },
    { freq: 784, dur: 0.22, type: 'triangle', gain: 0.22, delay: 0.2 }
  ],
  lose: [
    { freq: 300, dur: 0.16, type: 'sawtooth', gain: 0.18 },
    { freq: 220, dur: 0.26, type: 'sawtooth', gain: 0.18, delay: 0.14 }
  ],
  draw: [
    { freq: 392, dur: 0.12, type: 'sine', gain: 0.16 },
    { freq: 392, dur: 0.12, type: 'sine', gain: 0.16, delay: 0.14 }
  ],
  whoosh: [{ freq: 180, dur: 0.18, type: 'sine', gain: 0.1 }],
  tick: [{ freq: 660, dur: 0.05, type: 'triangle', gain: 0.12 }],
  star: [
    { freq: 784, dur: 0.07, type: 'triangle', gain: 0.16 },
    { freq: 1175, dur: 0.14, type: 'triangle', gain: 0.16, delay: 0.07 }
  ]
};

export function useSound() {
  const ctxRef = useRef(null);
  const [muted, setMuted] = useState(() => {
    try {
      return localStorage.getItem('rps_muted') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('rps_muted', muted ? '1' : '0');
    } catch {
      /* ignore */
    }
  }, [muted]);

  const getCtx = useCallback(() => {
    if (!ctxRef.current) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) ctxRef.current = new AudioCtx();
    }
    return ctxRef.current;
  }, []);

  const play = useCallback(
    (name) => {
      if (muted) return;
      const ctx = getCtx();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume();
      const notes = PRESETS[name];
      if (!notes) return;
      notes.forEach(({ freq, dur, type, gain, delay = 0 }) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = type;
        osc.frequency.value = freq;
        const start = ctx.currentTime + delay;
        g.gain.setValueAtTime(0.0001, start);
        g.gain.exponentialRampToValueAtTime(gain, start + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(g).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.02);
      });
    },
    [muted, getCtx]
  );

  return { play, muted, toggleMuted: () => setMuted((m) => !m) };
}
