// Specimen drawings are generated from the data, so what you see is what the model is told.
import { esc } from './dom.js';

const HEX = { red: '#e0473e', orange: '#f28c28', yellow: '#f6cf3a', green: '#62a84f', purple: '#8a4f9e', brown: '#9a6b3f', grey: '#9aa3a8', black: '#3b3f45', white: '#f4f1ea', blue: '#4b86d1', pink: '#e98bb0', cream: '#eadfb8', tan: '#c9a36b' };
export const hex = (c) => HEX[c] || '#8aa';

const SHAPES = {
  round: (c) => `<circle cx="50" cy="54" r="30" fill="${c}"/><path d="M50 26q2-12 10-14" stroke="#5a3d22" stroke-width="4" fill="none"/>`,
  curved: (c) => `<path d="M16 34q10 46 62 40 10-2 8-10-44 4-56-34-6-6-14 4z" fill="${c}"/>`,
  pointy: (c) => `<path d="M34 28q16-10 32 0L50 92z" fill="${c}"/><path d="M50 28L38 8M50 28V4M50 28L62 8" stroke="#4f8f3f" stroke-width="5" fill="none"/>`,
  bushy: (c) => `<rect x="42" y="52" width="16" height="36" rx="7" fill="#b7d58f"/><g fill="${c}"><circle cx="32" cy="46" r="18"/><circle cx="68" cy="46" r="18"/><circle cx="50" cy="32" r="22"/></g>`,
  dome: (c) => `<path d="M16 68a34 36 0 0 1 68 0z" fill="${c}"/><path d="M50 32v36" stroke="#222" stroke-width="3"/><circle cx="34" cy="55" r="6" fill="#222"/><circle cx="66" cy="55" r="6" fill="#222"/><circle cx="50" cy="28" r="10" fill="#222"/>`,
  striped: (c) => `<g fill="#dceef7" stroke="#7aa"><ellipse cx="40" cy="30" rx="14" ry="20"/><ellipse cx="62" cy="30" rx="14" ry="20"/></g><ellipse cx="50" cy="60" rx="32" ry="23" fill="${c}"/><path d="M42 39v43M58 39v43" stroke="#222" stroke-width="8"/><circle cx="73" cy="55" r="4" fill="#222"/>`,
  spiral: (c) => `<path d="M12 80h70q10-2 8-16l-10 4z" fill="#d9c3a5"/><circle cx="46" cy="52" r="29" fill="${c}"/><path d="M46 52q10 0 8 10-4 12-18 6-12-10-2-24 14-16 30-4" stroke="#fff8" stroke-width="5" fill="none"/>`,
  heart: (c) => `<path d="M50 90C10 62 14 28 34 28q12 0 16 10 4-10 16-10c20 0 24 34-16 62z" fill="${c}"/><path d="M36 26l14 8 14-8-8 0-6-10-6 10z" fill="#4f8f3f"/>`,
  oval: (c) => `<ellipse cx="50" cy="54" rx="37" ry="26" fill="${c}"/><circle cx="13" cy="54" r="5" fill="${c}"/><circle cx="87" cy="54" r="5" fill="${c}"/>`,
  bunch: (c) => `<g fill="${c}" stroke="#0003"><circle cx="34" cy="38" r="12"/><circle cx="56" cy="36" r="12"/><circle cx="72" cy="46" r="11"/><circle cx="44" cy="55" r="12"/><circle cx="63" cy="60" r="12"/><circle cx="53" cy="77" r="12"/></g><path d="M52 26q0-12 12-18" stroke="#5a3d22" stroke-width="4" fill="none"/>`,
  pear: (c) => `<path d="M50 18c14 0 10 22 20 34 16 20 6 40-20 40s-36-20-20-40c10-12 6-34 20-34z" fill="${c}"/><path d="M50 18V6" stroke="#5a3d22" stroke-width="4"/>`,
  smooth: (c) => `<path d="M14 62q2-26 34-30t38 18q6 26-30 30t-42-18z" fill="${c}"/><path d="M30 48q10-9 24-8" stroke="#fff7" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  pointed: (c) => `<path d="M50 8q38 34 0 76-38-42 0-76z" fill="${c}"/><path d="M50 22v72" stroke="#0004" stroke-width="3"/>`,
};

function flower(r) {
  const pl = 14 + (r.petal_length_cm ?? 3) * 5.2, pw = 4 + (r.petal_width_cm ?? 1) * 6;
  const sl = 10 + (r.sepal_length_cm ?? 5) * 4, sw = 3 + (r.sepal_width_cm ?? 3) * 3;
  const ring = (n, len, wid, fill, off) => Array.from({ length: n }, (_, i) => `<ellipse cx="50" cy="${50 - len / 2}" rx="${wid / 2}" ry="${len / 2}" fill="${fill}" transform="rotate(${i * (360 / n) + off} 50 50)"/>`).join('');
  return ring(3, Math.min(sl, 48), sw, '#8fb06a', 60) + ring(3, Math.min(pl, 50), pw, '#8d6fc4', 0) + '<circle cx="50" cy="50" r="6" fill="#f6cf3a"/>';
}

function penguin(r) {
  const bill = 8 + ((r.bill_length_mm ?? 44) - 30) * 0.8, depth = 3 + ((r.bill_depth_mm ?? 17) - 12) * 1.2;
  const fat = 18 + ((r.body_mass_g ?? 4200) - 2700) / 200;
  return `<ellipse cx="44" cy="62" rx="${Math.min(fat, 34)}" ry="32" fill="#2f3b45"/><ellipse cx="48" cy="68" rx="${Math.min(fat, 34) * 0.6}" ry="23" fill="#f4f1ea"/><circle cx="46" cy="28" r="17" fill="#2f3b45"/><circle cx="52" cy="24" r="3" fill="#fff"/><path d="M60 ${30 - depth / 2}l${Math.max(6, bill)} ${depth / 2}-${Math.max(6, bill)} ${depth / 2}z" fill="#f28c28"/>`;
}

export function specimen(row, spec, mystery = false) {
  let body;
  if (row.art) body = `<text x="50" y="72" font-size="64" text-anchor="middle">${esc(row.art)}</text>`;
  else if (SHAPES[row.shape]) body = `<g transform="translate(50 54) scale(${0.55 + (row.size ?? 5) * 0.06}) translate(-50 -54)">${SHAPES[row.shape](hex(row.colour))}</g>`;
  else if ('petal_length_cm' in row) body = flower(row);
  else if ('bill_length_mm' in row) body = penguin(row);
  else if ('magnetic' in row) body = `<rect x="22" y="${row.bends === 'yes' ? 30 : 22}" width="56" height="${row.bends === 'yes' ? 52 : 62}" rx="${row.bends === 'yes' ? 22 : 6}" fill="${hex(row.colour)}" opacity="${row.see_through === 'yes' ? 0.45 : 1}" stroke="#345" stroke-width="3"/>${row.magnetic === 'yes' ? '<text x="50" y="62" font-size="26" text-anchor="middle">🧲</text>' : ''}`;
  else if ('soil_moisture' in row) body = `<path d="M30 62h40l-6 28H36z" fill="#b5673e"/><path d="M50 62V34" stroke="#4f8f3f" stroke-width="5"/><ellipse cx="38" cy="38" rx="13" ry="8" fill="#62a84f"/><ellipse cx="62" cy="30" rx="13" ry="8" fill="#62a84f"/>`;
  else body = `<ellipse cx="50" cy="55" rx="34" ry="20" fill="#c9a36b"/>`;
  const label = mystery ? 'Mystery specimen' : row.name || [row.colour, row.shape].filter(Boolean).join(' ') || 'Specimen';
  return `<svg class="art" viewBox="0 0 100 100" role="img" aria-label="${esc(label)}">${body}</svg>`;
}

const LABEL_ICON = { apple: '🍎', orange: '🍊', banana: '🍌', carrot: '🥕', tomato: '🍅', broccoli: '🥦', ladybird: '🐞', bee: '🐝', snail: '🐌', strawberry: '🍓', lemon: '🍋', grapes: '🍇', pear: '🍐', mammal: '🐾', bird: '🪶', fish: '🐟', reptile: '🦎', amphibian: '🐸', insect: '🐜', metal: '🥫', glass: '🫙', plastic: '🧴', paper: '📄', leaf: '🍃', pebble: '🪨', setosa: '🔹', versicolor: '🔶', virginica: '🟣', Adelie: '🔹', Chinstrap: '🔶', Gentoo: '🟣', healthy: '🌿', thirsty: '🏜️', overwatered: '💧' };
export const icon = (label) => LABEL_ICON[label] || '🏷️';

export const SERIES = ['#2f7de1', '#e2702f', '#7b52c7', '#1f9e78', '#c8476a', '#8a7a1f'];
export const MARKS = ['circle', 'diamond', 'square', 'triangle', 'circle', 'diamond'];

export function mark(shape, x, y, r, fill, extra = '') {
  if (shape === 'square') return `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" fill="${fill}" ${extra}/>`;
  if (shape === 'diamond') return `<path d="M${x} ${y - r * 1.3}L${x + r * 1.3} ${y}L${x} ${y + r * 1.3}L${x - r * 1.3} ${y}z" fill="${fill}" ${extra}/>`;
  if (shape === 'triangle') return `<path d="M${x} ${y - r * 1.3}L${x + r * 1.2} ${y + r}L${x - r * 1.2} ${y + r}z" fill="${fill}" ${extra}/>`;
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
}

// Characters
export const dotBot = (mood = 'ok', size = 90) => `<svg class="dot ${mood}" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><path d="M50 18V8" stroke="#2b5d55" stroke-width="4"/><path d="M50 8q14-8 16 4-10 4-16-4z" fill="#62a84f"/><rect x="16" y="18" width="68" height="60" rx="28" fill="#f4f1ea" stroke="#2b5d55" stroke-width="4"/><rect x="26" y="32" width="48" height="28" rx="14" fill="#173b38"/>${mood === 'sad' ? '<circle cx="40" cy="50" r="4" fill="#7ff0d0"/><circle cx="60" cy="50" r="4" fill="#7ff0d0"/><path d="M33 43l12-5M67 43l-12-5" stroke="#7ff0d0" stroke-width="3"/>' : mood === 'happy' ? '<path d="M36 47q4 -8 8 0M56 47q4 -8 8 0" stroke="#7ff0d0" stroke-width="4" fill="none"/>' : '<circle cx="40" cy="46" r="5" fill="#7ff0d0"/><circle cx="60" cy="46" r="5" fill="#7ff0d0"/>'}<path d="M32 78l-6 14M68 78l6 14" stroke="#2b5d55" stroke-width="6" stroke-linecap="round"/></svg>`;

export const fern = (size = 72) => `<svg width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#dcefe2"/><path d="M18 96q4-34 32-34t32 34z" fill="#2b5d55"/><circle cx="50" cy="40" r="22" fill="#b9825a"/><path d="M27 40q-2-28 23-28t23 28q-6-14-14-16-14 10-32 16z" fill="#3a2b24"/><g fill="none" stroke="#173b38" stroke-width="2.5"><circle cx="41" cy="42" r="7"/><circle cx="59" cy="42" r="7"/><path d="M48 42h4"/></g><path d="M43 53q7 5 14 0" stroke="#5a3425" stroke-width="2.5" fill="none"/></svg>`;
