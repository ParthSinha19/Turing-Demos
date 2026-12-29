// The facility: an SVG floor plan with a researcher who really walks between rooms.
import { dotBot } from '../ui/art.js';

export const ROOMS = [
  { id: 'discovery', name: 'Discovery Room', icon: '🔍', x: 40, y: 50, w: 250, tint: '#d9ecf7' },
  { id: 'workshop', name: 'Prep Workshop', icon: '🧺', x: 330, y: 50, w: 250, tint: '#f7e8cf' },
  { id: 'training', name: 'Training Chamber', icon: '🌳', x: 620, y: 50, w: 250, tint: '#dcefd8' },
  { id: 'testing', name: 'Testing Arena', icon: '🎯', x: 910, y: 50, w: 250, tint: '#f6dcd6' },
  { id: 'notebook', name: 'Research Notebook', icon: '📓', x: 40, y: 500, w: 290, tint: '#ece3f6' },
  { id: 'cluster', name: 'Cluster Garden', icon: '🫧', x: 455, y: 500, w: 290, tint: '#d5f0ea' },
  { id: 'investigate', name: 'Investigation Room', icon: '🔎', x: 870, y: 500, w: 290, tint: '#fbeab4' },
];
const HUB = { id: 'board', name: 'Mission Board', x: 600, y: 360 };
const H = 180;
export const door = (id) => {
  if (id === 'board') return { x: HUB.x, y: HUB.y + 55 };
  const r = ROOMS.find((q) => q.id === id);
  return { x: r.x + r.w / 2, y: r.y < 300 ? r.y + H + 30 : r.y - 30 };
};
const CORRIDOR = 360;

let pos = { x: 600, y: 440 };
let anim = 0;

function plants(n) {
  return Array.from({ length: n }, (_, i) => {
    const x = 70 + (i % 2 ? 1060 - (i >> 1) * 70 : (i >> 1) * 70);
    return `<g class="bloom" transform="translate(${x} 420)"><path d="M0 26V0" stroke="#3f7d4a" stroke-width="4"/><ellipse cx="-9" cy="14" rx="9" ry="5" fill="#62a84f"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cy="-9" rx="6" ry="10" fill="${['#e0473e', '#f6cf3a', '#8a4f9e', '#f28c28'][i % 4]}" transform="rotate(${a})"/>`).join('')}<circle r="5" fill="#fff3b0"/></g>`;
  }).join('');
}

export function drawMap(el, { open, next, blooms, onEnter }) {
  const room = (r) => {
    const locked = !open(r.id);
    return `<g class="room ${locked ? 'locked' : ''} ${next === r.id ? 'next-room' : ''}" data-room="${r.id}" tabindex="0" role="button" aria-label="${r.name}${locked ? ' (locked)' : ''}${next === r.id ? ' (go here next)' : ''}"><rect class="walls" x="${r.x}" y="${r.y}" width="${r.w}" height="${H}" rx="${r.y < 300 ? 60 : 24}" fill="${r.tint}"/><path class="glass" d="M${r.x + r.w / 3} ${r.y + 8}v${H - 16}M${r.x + (2 * r.w) / 3} ${r.y + 8}v${H - 16}"/><text class="room-icon" x="${r.x + r.w / 2}" y="${r.y + 88}">${locked ? '🔒' : r.icon}</text><text class="room-name" x="${r.x + r.w / 2}" y="${r.y + 146}">${r.name}</text></g>`;
  };
  const target = next ? door(next) : null;
  const trail = target ? `<path class="footprints" d="M${pos.x} ${pos.y}L${pos.x} ${CORRIDOR}L${target.x} ${CORRIDOR}L${target.x} ${target.y}"/>` : '';
  el.innerHTML = `<svg viewBox="0 0 1200 730" class="facility" role="group" aria-label="The Glasshouse Institute floor plan">
    <rect x="6" y="6" width="1188" height="718" rx="90" class="floor"/><rect x="30" y="${CORRIDOR - 42}" width="1140" height="84" rx="42" class="path"/>
    ${trail}${ROOMS.map(room).join('')}${plants(blooms)}
    <g class="room hub ${next === 'board' ? 'next-room' : ''}" data-room="board" tabindex="0" role="button" aria-label="Mission Board"><circle cx="${HUB.x}" cy="${HUB.y}" r="74" class="walls" fill="#fff6dc"/><text class="room-icon" x="${HUB.x}" y="${HUB.y + 2}">📋</text><text class="room-name" x="${HUB.x}" y="${HUB.y + 38}">Missions</text></g>
    <g id="walker" transform="translate(${pos.x} ${pos.y})"><ellipse cy="28" rx="20" ry="6" fill="#0003"/><g class="legs"><path d="M-7 10v16M7 10v16" stroke="#26343b" stroke-width="7" stroke-linecap="round"/></g><path d="M-16 14q0-30 16-30t16 30z" fill="#fff" stroke="#2b5d55" stroke-width="3"/><circle cy="-28" r="14" fill="#c68d65"/><path d="M-15-30q2-20 17-18t13 18q-14-10-30 0z" fill="#3a2b24"/><circle cx="-5" cy="-28" r="2"/><circle cx="5" cy="-28" r="2"/><g transform="translate(18 -20)">${dotBot('happy', 34)}</g></g>
  </svg><p class="map-hint" id="map-hint" aria-live="polite">Click a room, or walk with the arrow keys and press Enter at a door.</p>`;
  el.onclick = (e) => { const g = e.target.closest('[data-room]'); if (g) walkTo(g.dataset.room, onEnter); };
  el.onkeydown = (e) => { const g = e.target.closest('[data-room]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); e.stopPropagation(); walkTo(g.dataset.room, onEnter); } };
}

function place() {
  const w = document.getElementById('walker');
  if (w) w.setAttribute('transform', `translate(${pos.x} ${pos.y})`);
}

export function walkTo(id, done) {
  const to = door(id);
  const points = [{ ...pos }, { x: pos.x, y: CORRIDOR }, { x: to.x, y: CORRIDOR }, to];
  const lengths = points.slice(1).map((p, i) => Math.hypot(p.x - points[i].x, p.y - points[i].y));
  const total = lengths.reduce((a, b) => a + b, 0);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const duration = still ? 0 : Math.min(750, 180 + total);
  const run = ++anim;
  const start = performance.now();
  document.getElementById('walker')?.classList.add('walking');
  // A timer rather than animation frames, so the walk also finishes in a background tab.
  const tick = () => {
    if (run !== anim) return;
    const t = duration ? Math.min(1, (performance.now() - start) / duration) : 1;
    let d = (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2) * total, i = 0;
    while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++];
    const k = lengths[i] ? Math.min(1, d / lengths[i]) : 1;
    pos = { x: points[i].x + (points[i + 1].x - points[i].x) * k, y: points[i].y + (points[i + 1].y - points[i].y) * k };
    place();
    if (t < 1) return setTimeout(tick, 16);
    document.getElementById('walker')?.classList.remove('walking');
    done(id);
  };
  tick();
}

/** Arrow-key walking. Returns the room whose door is in reach, if any. */
export function step(dx, dy) {
  anim++;
  pos = { x: Math.max(40, Math.min(1160, pos.x + dx * 24)), y: Math.max(230, Math.min(490, pos.y + dy * 24)) };
  place();
  return nearRoom();
}
export function nearRoom() {
  return [...ROOMS.map((r) => r.id), 'board'].find((id) => Math.hypot(door(id).x - pos.x, door(id).y - pos.y) < 62) || null;
}
