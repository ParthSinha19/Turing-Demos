// Tiny WebAudio blips. No assets. Muted state is saved with progress.
let ctx = null; export const audio = { muted: false,
  tone(f, d = .12, type = 'sine', v = .05, when = 0) { if (this.muted) return; try { ctx ||= new (window.AudioContext || window.webkitAudioContext)(); const t = ctx.currentTime + when, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + d); } catch { /* ignore */ } },
  tick() { this.tone(520, .06, 'triangle', .03); }, good() { this.tone(660, .12, 'sine'); this.tone(880, .16, 'sine', .05, .09); }, bad() { this.tone(180, .2, 'sawtooth', .03); },
  win() { [523, 659, 784, 1047].forEach((f, i) => this.tone(f, .22, 'triangle', .05, i * .1)); }, pop() { this.tone(420 + Math.random() * 200, .07, 'sine', .03); } };
