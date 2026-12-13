// "Bolt", the factory's little robot guide. Pure SVG so it is crisp at any size and needs no assets.
const MOUTHS = {
  happy: 'M34 62 Q50 76 66 62',
  cheer: 'M32 60 Q50 84 68 60 Z',
  think: 'M40 66 L60 66',
  oops: 'M36 70 Q50 58 64 70',
  wow: 'M50 62 m-7 0 a7 8 0 1 0 14 0 a7 8 0 1 0 -14 0',
};

export function mascotSVG(mood = 'happy', colour = '#ff9f1c') {
  const mouth = MOUTHS[mood] || MOUTHS.happy;
  const filled = mood === 'cheer' || mood === 'wow';
  const brow = mood === 'think' ? '<path d="M26 32 Q35 26 44 32 M56 30 Q65 24 74 30" stroke="#1d2340" stroke-width="4" stroke-linecap="round"/>'
    : mood === 'oops' ? '<path d="M28 38 L42 33 M72 38 L58 33" stroke="#1d2340" stroke-width="4" stroke-linecap="round"/>' : '';
  return `<svg class="mascot bob" viewBox="0 0 100 110" role="img" aria-label="Bolt the robot looking ${mood}">
    <line x1="50" y1="6" x2="50" y2="20" stroke="#1d2340" stroke-width="4"/><circle cx="50" cy="6" r="6" fill="#ff4d6d" stroke="#1d2340" stroke-width="3"/>
    <rect x="16" y="18" width="68" height="62" rx="20" fill="#fff9ec" stroke="#1d2340" stroke-width="4"/>
    <rect x="8" y="38" width="9" height="20" rx="4" fill="${colour}" stroke="#1d2340" stroke-width="3"/><rect x="83" y="38" width="9" height="20" rx="4" fill="${colour}" stroke="#1d2340" stroke-width="3"/>
    <circle cx="35" cy="46" r="10" fill="#fff" stroke="#1d2340" stroke-width="3"/><circle cx="65" cy="46" r="10" fill="#fff" stroke="#1d2340" stroke-width="3"/>
    <circle cx="37" cy="47" r="5" fill="#1d2340"/><circle cx="63" cy="47" r="5" fill="#1d2340"/>${brow}
    <path d="${mouth}" fill="${filled ? '#ff6b6b' : 'none'}" stroke="#1d2340" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="30" y="84" width="40" height="22" rx="8" fill="${colour}" stroke="#1d2340" stroke-width="4"/><circle cx="50" cy="95" r="4" fill="#fff9ec" stroke="#1d2340" stroke-width="2"/>
  </svg>`;
}

/** Mascot with a speech bubble. `html` is trusted content written by level authors. */
export function mascotSay(html, { mood = 'happy', colour = '#ff9f1c', speakable = true } = {}) {
  const el = document.createElement('div');
  el.className = 'mascot-row';
  el.innerHTML = `${mascotSVG(mood, colour)}<div class="bubble" role="status">${speakable ? '<button class="btn small icon speak-btn" type="button" aria-label="Read this out loud" title="Read this out loud">🔊</button>' : ''}<div class="say">${html}</div></div>`;
  if (speakable) el.querySelector('.speak-btn').addEventListener('click', () => speak(el.querySelector('.say').textContent));
  return el;
}

export function speak(text) {
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-GB'; u.rate = 0.95;
    window.speechSynthesis.speak(u);
  } catch { /* speech not available: fine */ }
}
