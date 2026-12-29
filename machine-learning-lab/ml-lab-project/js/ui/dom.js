export const $ = (s, root = document) => root.querySelector(s);
export const $$ = (s, root = document) => [...root.querySelectorAll(s)];
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const pct = (x) => `${Math.round(x * 100)}%`;

export function toast(message) {
  const el = $('#toast');
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 3200);
}

export function dialog(html, actions = []) {
  const d = $('#dialog');
  d.innerHTML = `<div class="dialog-body">${html}</div><div class="dialog-actions">${actions.map((a, i) => `<button class="btn ${a.quiet ? 'quiet' : ''}" data-i="${i}">${esc(a.label)}</button>`).join('')}</div>`;
  d.onclick = (e) => {
    const b = e.target.closest('[data-i]');
    if (!b) return;
    d.close();
    actions[Number(b.dataset.i)].run?.();
  };
  if (!d.open) d.showModal();
  d.querySelector('button')?.focus();
}

export function speak(text) {
  if (!('speechSynthesis' in window)) return toast('Reading aloud is not available in this browser.');
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'en-GB';
  u.rate = 0.9;
  speechSynthesis.speak(u);
}
