// One place for movement. Curves match the CSS tokens; keyboard actions never animate.
export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
export const EASE_IN_OUT = 'cubic-bezier(0.77, 0, 0.175, 1)';

const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let keyboard = false;
addEventListener('keydown', () => (keyboard = true), true);
addEventListener('pointerdown', () => (keyboard = false), true);

export const stop = (el) => el.getAnimations().forEach((a) => a.id === 'ui' && a.cancel());

function play(el, frames, options) {
  if (keyboard) return null;
  stop(el);
  const a = el.animate(calm() ? frames.map((f) => ({ opacity: f.opacity ?? 1 })) : frames, { easing: EASE_OUT, ...options });
  a.id = 'ui';
  return a;
}

/** Point a panel's scaling at where it came from (a room on the map). */
export function originAt(panel, source) {
  if (!source) return (panel.style.transformOrigin = '50% 50%');
  const a = source.getBoundingClientRect(), b = panel.getBoundingClientRect();
  panel.style.transformOrigin = `${a.left + a.width / 2 - b.left}px ${a.top + a.height / 2 - b.top}px`;
}

export const openPanel = (el) => play(el, [{ opacity: 0, transform: 'scale(0.92)' }, { opacity: 1, transform: 'none' }], { duration: 280 });

export function closePanel(el, done) {
  const a = play(el, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(0.95)' }], { duration: 180, fill: 'forwards' });
  if (!a) return done();
  a.finished.then(() => { done(); a.cancel(); }, () => {});
}

export const fadeIn = (el, duration = 260, y = 0) => play(el, [{ opacity: 0, transform: `translateY(${y}px)` }, { opacity: 1, transform: 'none' }], { duration });

/** FLIP: cards that moved between renders glide from where they were. */
export function positions(root, selector) {
  return new Map([...root.querySelectorAll(selector)].map((e) => [e.dataset.id, e.getBoundingClientRect()]));
}
export function glide(root, selector, before) {
  if (calm()) return;
  for (const el of root.querySelectorAll(selector)) {
    const was = before.get(el.dataset.id);
    if (!was) continue;
    const is = el.getBoundingClientRect();
    const dx = was.left - is.left, dy = was.top - is.top;
    if (Math.abs(dx) + Math.abs(dy) > 4) play(el, [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 260, easing: EASE_IN_OUT });
  }
}
