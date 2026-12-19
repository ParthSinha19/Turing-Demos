/*
 * Chess Bot Creator — UI kit: icons, Rookie the helper robot, bot avatars,
 * sound effects, toast and confetti. No chess logic lives here.
 */
(function (root) {
  'use strict';

  const ICONS = {
    home: '<path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
    pawn: '<circle cx="12" cy="7" r="3.2"/><path d="M10 21l.8-7h2.4l.8 7M8 21h8M8.5 14h7"/>',
    wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
    flask: '<path d="M9 3h6M10 3v6L4.5 19a2 2 0 0 0 1.8 3h11.4a2 2 0 0 0 1.8-3L14 9V3M7.5 15h9"/>',
    trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
    flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
    sound: '<path d="M11 5 6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/>',
    mute: '<path d="M11 5 6 9H3v6h3l5 4zM16 9l5 6M21 9l-5 6"/>',
    cube: '<path d="M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10"/>',
    grid: '<path d="M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18"/>',
    help: '<circle cx="12" cy="12" r="10"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01"/>',
    undo: '<path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3"/>',
    play: '<path d="M7 4l13 8-13 8z"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',
    flip: '<path d="M7 4v14M3 14l4 4 4-4M17 20V6M13 10l4-4 4 4"/>',
    bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    check: '<path d="M4 12l5 5L20 6"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    left: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    star: '<path class="ic-fill" d="M12 2l3 7 7 .6-5.3 4.7 1.6 7.2L12 17.8 5.7 21.5l1.6-7.2L2 9.6 9 9z"/>',
    code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
    blocks: '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>',
    sparkles: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.8 2.2L22 19l-2.2.8L19 22l-.8-2.2L16 19l2.2-.8z"/>',
    user: '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    dice: '<rect x="3" y="3" width="18" height="18" rx="4"/><circle cx="8" cy="8" r="1" class="ic-fill"/><circle cx="16" cy="16" r="1" class="ic-fill"/><circle cx="12" cy="12" r="1" class="ic-fill"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    bot: '<rect x="5" y="8" width="14" height="11" rx="3"/><path d="M12 8V5M2 13h3M19 13h3"/><circle cx="12" cy="4" r="1"/><circle cx="9" cy="13" r="1" class="ic-fill"/><circle cx="15" cy="13" r="1" class="ic-fill"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
    sword: '<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2"/>',
    save: '<path d="M5 3h11l4 4v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 3v5h7V3M7 21v-7h10v7"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    book: '<path d="M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 11v6M12 7.5h.01"/>',
    teacher: '<path d="M3 5h18v11H3zM8 21l4-5 4 5M3 9h18"/>',
    medal: '<circle cx="12" cy="15" r="6"/><path d="M8.5 3 12 9l3.5-6"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
    swap: '<path d="M7 7h13l-4-4M17 17H4l4 4"/>',
    shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>'
  };

  function mountSprite() {
    if (document.getElementById('ui-sprite')) return;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('id', 'ui-sprite');
    svg.setAttribute('aria-hidden', 'true');
    svg.setAttribute('style', 'position:absolute;width:0;height:0;overflow:hidden');
    svg.innerHTML = Object.entries(ICONS).map(([name, body]) => `<symbol id="i-${name}" viewBox="0 0 24 24">${body}</symbol>`).join('');
    document.body.prepend(svg);
  }
  function icon(name, cls = '') {
    return `<svg class="ic ${cls}" aria-hidden="true" focusable="false"><use href="#i-${name}"/></svg>`;
  }

  /* ---------------------------------------------------------- Rookie */
  const ROOKIE_NAME = 'Rookie';
  function rookie(mood = 'happy', extraClass = '') {
    const eyes = {
      happy: '<rect x="45" y="52" width="9" height="14" rx="4.5"/><rect x="66" y="52" width="9" height="14" rx="4.5"/>',
      think: '<rect x="45" y="52" width="9" height="14" rx="4.5" transform="translate(2 -2)"/><rect x="66" y="52" width="9" height="14" rx="4.5" transform="translate(2 -2)"/>',
      cheer: '<path d="M43 64q6.5-13 13 0M64 64q6.5-13 13 0" fill="none" stroke="#a3f07b" stroke-width="4.5" stroke-linecap="round"/>'
    }[mood] || '';
    const mouth = mood === 'think' ? '<path d="M54 71h12" stroke="#a3f07b" stroke-width="3" fill="none" stroke-linecap="round"/>'
      : '<path d="M51 69q9 8 18 0" stroke="#a3f07b" stroke-width="3" fill="none" stroke-linecap="round"/>';
    return `<svg class="rookie ${extraClass}" viewBox="0 0 120 120" role="img" aria-label="${ROOKIE_NAME}, the helper robot">
      <path d="M32 112h56l-5-22H37z" fill="#6fd64a"/>
      <path d="M26 24h12v10h10V24h24v10h10V24h12v54q0 10-10 10H36q-10 0-10-10z" fill="#b8f590"/>
      <path d="M26 70h68v8q0 10-10 10H36q-10 0-10-10z" fill="#8fe65a" opacity=".55"/>
      <rect x="34" y="42" width="52" height="34" rx="14" fill="#0b0e0c"/>
      <g class="rk-eyes" fill="#a3f07b">${eyes}</g>${mouth}
      <path d="M60 24V12" stroke="#b8f590" stroke-width="4" stroke-linecap="round"/><circle cx="60" cy="9" r="5" fill="#a3f07b"/>
    </svg>`;
  }

  /* ------------------------------------------------------- bot avatars */
  const BOT_COLORS = ['#a3f07b', '#7dd3fc', '#ffd166', '#ff8a7a', '#c4b5fd'];
  function botAvatar(colorIndex = 0, variant = 0) {
    const c = BOT_COLORS[((colorIndex % 5) + 5) % 5];
    const v = ((variant % 5) + 5) % 5;
    const head = [
      '<rect x="22" y="30" width="56" height="48" rx="16"/>',
      '<rect x="22" y="30" width="56" height="48" rx="22"/>',
      '<path d="M22 46q0-16 16-16h24q16 0 16 16v18q0 14-16 14H38q-16 0-16-14z"/>',
      '<rect x="20" y="32" width="60" height="46" rx="10"/>',
      '<circle cx="50" cy="54" r="26"/>'
    ][v];
    const ant = [
      '<path d="M50 30V18" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/><circle cx="50" cy="15" r="4.5" fill="' + c + '"/>',
      '<path d="M38 30l-5-11M62 30l5-11" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="17" r="3.5" fill="' + c + '"/><circle cx="68" cy="17" r="3.5" fill="' + c + '"/>',
      '<path d="M50 30c0-8 8-8 8-14" stroke="' + c + '" stroke-width="4" stroke-linecap="round" fill="none"/>',
      '<rect x="44" y="18" width="12" height="12" rx="3" fill="' + c + '"/>',
      '<path d="M50 28V17M44 17h12" stroke="' + c + '" stroke-width="4" stroke-linecap="round"/>'
    ][v];
    const face = v === 2
      ? '<circle cx="50" cy="52" r="11" fill="#0b0e0c"/><circle cx="50" cy="52" r="5" fill="' + c + '"/>'
      : '<circle cx="39" cy="53" r="6.5" fill="#0b0e0c"/><circle cx="61" cy="53" r="6.5" fill="#0b0e0c"/><circle cx="40.5" cy="51.5" r="2.4" fill="' + c + '"/><circle cx="62.5" cy="51.5" r="2.4" fill="' + c + '"/>';
    const mouth = v === 4 ? '<path d="M41 68q9 6 18 0" stroke="#0b0e0c" stroke-width="3.5" fill="none" stroke-linecap="round"/>'
      : '<rect x="41" y="66" width="18" height="5" rx="2.5" fill="#0b0e0c"/>';
    return `<svg viewBox="0 0 100 100" aria-hidden="true" focusable="false"><rect width="100" height="100" fill="#1b251f"/><g fill="${c}">${head}</g>${ant}${face}${mouth}<rect x="14" y="48" width="6" height="14" rx="3" fill="${c}" opacity=".8"/><rect x="80" y="48" width="6" height="14" rx="3" fill="${c}" opacity=".8"/></svg>`;
  }
  const PRESET_LOOKS = {
    random: [2, 2], strategic: [1, 0], minimax: [4, 4], mine: [0, 1], myBot: [0, 1], basic: [0, 1], friend: null, human: null
  };
  function avatarFor(key, look) {
    if (look) return botAvatar(look.c, look.v);
    const p = PRESET_LOOKS[key];
    if (p) return botAvatar(p[0], p[1]);
    return `<svg viewBox="0 0 100 100" aria-hidden="true"><rect width="100" height="100" fill="#1b251f"/><circle cx="50" cy="38" r="16" fill="#a3f07b"/><path d="M20 90q0-28 30-28t30 28z" fill="#a3f07b"/></svg>`;
  }

  /* ----------------------------------------------------------- sound */
  let ctx = null; let muted = false;
  try { muted = localStorage.getItem('cbc-muted') === '1'; } catch (_) { /* ignore */ }
  function audio() {
    if (!ctx) { try { ctx = new (root.AudioContext || root.webkitAudioContext)(); } catch (_) { return null; } }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type = 'triangle', vol = 0.12, at = 0, to = null) {
    const a = audio(); if (!a) return;
    const t0 = a.currentTime + at;
    const osc = a.createOscillator(); const g = a.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t0);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
    osc.connect(g); g.connect(a.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  const SFX = {
    move: () => { tone(320, 0.08, 'triangle', 0.14, 0, 190); },
    capture: () => { tone(200, 0.16, 'square', 0.09, 0, 80); tone(540, 0.05, 'triangle', 0.1); },
    check: () => { tone(660, 0.1, 'square', 0.07); tone(880, 0.16, 'square', 0.07, 0.11); },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, i * 0.11)); },
    lose: () => { [440, 349, 262].forEach((f, i) => tone(f, 0.26, 'triangle', 0.11, i * 0.14)); },
    click: () => { tone(760, 0.04, 'sine', 0.06); },
    success: () => { tone(659, 0.12, 'triangle', 0.12); tone(988, 0.2, 'triangle', 0.12, 0.1); },
    error: () => { tone(170, 0.14, 'sawtooth', 0.06, 0, 120); },
    pop: () => { tone(480, 0.09, 'sine', 0.1, 0, 860); }
  };
  function sfx(name) { if (!muted && SFX[name]) { try { SFX[name](); } catch (_) { /* optional */ } } }
  function setMuted(v) { muted = !!v; try { localStorage.setItem('cbc-muted', muted ? '1' : '0'); } catch (_) { /* ignore */ } }
  function isMuted() { return muted; }

  /* ----------------------------------------------------------- toast */
  let toastTimer;
  function toast(message, ms = 2400) {
    let el = document.getElementById('toast');
    if (!el) { el = document.createElement('div'); el.id = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), ms);
  }

  /* -------------------------------------------------------- confetti */
  function confetti(power = 1) {
    if (root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cv = document.getElementById('confetti');
    if (!cv) { cv = document.createElement('canvas'); cv.id = 'confetti'; cv.setAttribute('aria-hidden', 'true'); document.body.appendChild(cv); }
    const dpr = Math.min(root.devicePixelRatio || 1, 2);
    cv.width = root.innerWidth * dpr; cv.height = root.innerHeight * dpr;
    const c = cv.getContext('2d'); c.scale(dpr, dpr);
    const colors = ['#a3f07b', '#c6f9a8', '#ffffff', '#ffd166', '#7dd3fc', '#6fd64a'];
    const n = Math.round(120 * power);
    const parts = Array.from({ length: n }, () => ({
      x: root.innerWidth / 2 + (Math.random() - 0.5) * 240, y: root.innerHeight * 0.45,
      vx: (Math.random() - 0.5) * 14, vy: -Math.random() * 15 - 4,
      w: 6 + Math.random() * 7, h: 4 + Math.random() * 5, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4,
      c: colors[(Math.random() * colors.length) | 0]
    }));
    const t0 = performance.now();
    (function frame(now) {
      const t = now - t0;
      c.clearRect(0, 0, root.innerWidth, root.innerHeight);
      parts.forEach((p) => {
        p.vy += 0.32; p.vx *= 0.992; p.x += p.vx; p.y += p.vy; p.r += p.vr;
        c.save(); c.translate(p.x, p.y); c.rotate(p.r); c.globalAlpha = Math.max(0, 1 - t / 2600);
        c.fillStyle = p.c; c.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); c.restore();
      });
      if (t < 2600) requestAnimationFrame(frame); else c.clearRect(0, 0, root.innerWidth, root.innerHeight);
    }(t0));
  }

  root.UI = { icon, rookie, botAvatar, avatarFor, BOT_COLORS, ROOKIE_NAME, sfx, setMuted, isMuted, toast, confetti, mountSprite };
})(window);
