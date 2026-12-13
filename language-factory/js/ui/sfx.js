// Tiny synthesised sound effects (no audio files). Respects the sound setting; starts only after a user gesture.
let ctx = null;
let enabled = true;

export function setSoundEnabled(v) { enabled = !!v; }

function ac() {
  if (!enabled) return null;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  } catch { return null; }
}

function tone(freq, start, dur, { type = 'sine', gain = 0.12, slideTo = null } = {}) {
  const a = ac(); if (!a) return;
  const t0 = a.currentTime + start;
  const o = a.createOscillator(), g = a.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(gain, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(a.destination); o.start(t0); o.stop(t0 + dur + 0.05);
}

export const sfx = {
  click() { tone(520, 0, 0.07, { type: 'triangle' }); },
  cut() { tone(900, 0, 0.09, { type: 'sawtooth', gain: 0.07, slideTo: 300 }); },
  good() { tone(660, 0, 0.12, { type: 'triangle' }); tone(880, 0.1, 0.16, { type: 'triangle' }); },
  bad() { tone(220, 0, 0.22, { type: 'square', gain: 0.07, slideTo: 140 }); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.22, { type: 'triangle' })); },
  unlock() { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.09, 0.25, { type: 'sine' })); },
};
