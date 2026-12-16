import { useRef, useCallback } from 'react';

// Tiny synthesized sound effects (no audio files to fetch/host) so the
// experience has satisfying feedback out of the box. All sounds route
// through one shared AudioContext and respect the global mute flag.
let ctx = null;
function getCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

function blip(freq, duration, type = 'sine', gainValue = 0.08) {
  const audio = getCtx();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, audio.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start();
  osc.stop(audio.currentTime + duration);
}

export function useSounds(muted) {
  const mutedRef = useRef(muted);
  mutedRef.current = muted;

  const play = useCallback((name) => {
    if (mutedRef.current) return;
    try {
      if (name === 'place') blip(440, 0.12, 'triangle');
      if (name === 'win') { blip(523, 0.12); setTimeout(() => blip(659, 0.14), 120); setTimeout(() => blip(784, 0.2), 260); }
      if (name === 'lose') { blip(220, 0.25, 'sawtooth', 0.06); }
      if (name === 'draw') { blip(330, 0.2, 'square', 0.05); }
      if (name === 'click') blip(600, 0.06, 'square', 0.04);
      if (name === 'rule') blip(880, 0.08, 'sine', 0.05);
    } catch {
      // Audio can fail (autoplay policy); never break the UI for it.
    }
  }, []);

  return play;
}
