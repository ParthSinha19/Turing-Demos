// Replays a list of steps with play/pause/step/reset. render(i, animate) rebuilds the whole visual state for step i.
export class Playback {
  constructor() { this.n = 0; this.i = -1; this.timer = null; this.speed = 1; this.render = () => {}; this.delayFor = () => 800; this.onEnd = () => {}; this.onUi = () => {}; }
  load(n, render, delayFor, onEnd) { this.pause(); this.n = n; this.i = -1; this.render = render; this.delayFor = delayFor || (() => 800); this.onEnd = onEnd || (() => {}); this.render(-1, false); this.onUi(); }
  get playing() { return !!this.timer; }
  get atEnd() { return this.i >= this.n - 1; }
  seek(i, animate) { this.i = Math.max(-1, Math.min(this.n - 1, i)); this.render(this.i, animate); this.onUi(); if (this.atEnd) this.onEnd(); }
  step() { if (!this.atEnd) this.seek(this.i + 1, true); }
  back() { this.pause(); this.seek(this.i - 1, false); }
  reset() { this.pause(); this.seek(-1, false); }
  play() { if (this.timer) return; if (this.atEnd) this.seek(-1, false); const tick = () => { if (this.atEnd) { this.pause(); return; } this.step(); if (this.atEnd) { this.pause(); return; } this.timer = setTimeout(tick, this.delayFor(this.i + 1) / this.speed); }; this.timer = setTimeout(tick, 120); this.onUi(); }
  pause() { clearTimeout(this.timer); this.timer = null; this.onUi(); }
  toggle() { this.playing ? this.pause() : this.play(); }
}
