import { DEMOS } from '../content/demos.js';
import { dialog, speak } from './dom.js';

export function demoFor(id) {
  const d = DEMOS[id];
  if (!d) return;
  const side = (items, cls, head) => `<div class="demo-side ${cls}"><h4>${head}</h4>${items.map(([e, t], i) => `<p style="animation-delay:${i * 0.45}s"><span>${e}</span>${t}</p>`).join('')}</div>`;
  dialog(`<h3>Show me: ${d.title}</h3><div class="demo">${side(d.do, 'yes', '✅ Do this')}${side(d.dont, 'no', '❌ Not this')}</div>`, [
    { label: '🔊 Read it to me', quiet: true, run: () => { speak(`Do this. ${d.do.map((x) => x[1]).join('. ')}. Not this. ${d.dont.map((x) => x[1]).join('. ')}`); demoFor(id); } },
    { label: 'Got it' },
  ]);
}
