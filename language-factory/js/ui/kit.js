// Shared, chapter-neutral UI helpers. Keep imports safe in Node: no DOM work at module scope.
import { Tokenizer, SPECIAL } from '../engine/transformer.js';

export const PALETTE = ['#ffd166', '#8ecae6', '#ffafcc', '#b8f2a3', '#cdb4ff', '#ffc09f', '#a8e6cf'];
export function colourFor(word) {
  let h = 0; for (const c of String(word)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PALETTE[h % PALETTE.length];
}
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function tokHTML(text, { id = null, unk = false, cls = '', tag = 'span', attrs = '' } = {}) {
  const shown = unk ? '?' : esc(text);
  const label = unk ? `unknown word: ${esc(text)}` : esc(text);
  return `<${tag} class="tok ${unk ? 'unk' : ''} ${cls}" style="--tc:${colourFor(text)}" aria-label="${label}" ${attrs}>${shown}${id !== null && id !== undefined ? `<span class="id d-engineer">${id}</span>` : ''}</${tag}>`;
}

export function mkTokenizer(words, options) { return new Tokenizer(words, options); }

export function makeTimers() {
  const ids = new Set();
  return {
    later(fn, ms) { const t = setTimeout(() => { ids.delete(t); fn(); }, ms); ids.add(t); return t; },
    clear() { ids.forEach(clearTimeout); ids.clear(); },
  };
}

export function dropTokens(belt, tokens, timers, { gap = 260, done = null, sfx = null } = {}) {
  belt.innerHTML = '';
  tokens.forEach((t, i) => timers.later(() => {
    belt.insertAdjacentHTML('beforeend', tokHTML(t.text, { id: t.id, unk: !t.known, cls: 'pop' }));
    sfx && sfx.cut();
  }, i * gap));
  if (done) timers.later(done, tokens.length * gap + 50);
}

export function inspectTokens(tokenizer, text) {
  const toks = tokenizer.tokenize(text);
  const rows = toks.map((t) => `<tr><td>${esc(t.text)}</td><td>${t.known ? 'yes' : '<b style="color:#ff8f8f">no</b>'}</td><td>${t.id}</td></tr>`).join('');
  return `<h4>🔬 Real tokeniser output</h4><div>text: "${esc(text)}"</div><table><tr><th>token</th><th>in book?</th><th>id</th></tr>${rows}</table><div>ids = [${toks.map((t) => t.id).join(', ')}] · book size = ${tokenizer.size}</div>`;
}

export function bookHTML(tokenizer, { highlight = new Set(), clickable = false, dim = true } = {}) {
  return tokenizer.itos.map((w, id) => {
    const special = Object.values(SPECIAL).includes(w);
    const row = `<span class="idn">${id}</span><span class="word">${special ? `<span style="opacity:.55">${esc(w)}</span>` : tokHTML(w)}</span>`;
    return `<${clickable ? 'button type="button"' : 'div'} class="book-row ${highlight.has(id) ? 'hl' : ''}" data-id="${id}" ${clickable ? 'style="width:100%;background:transparent;border:0;text-align:left;font-size:inherit;min-height:48px;cursor:pointer"' : ''}>${row}</${clickable ? 'button' : 'div'}>`;
  }).join('');
}

export const toggleHTML = (key, label, checked, extra = '') => `<label class="toggle ${extra}"><input type="checkbox" data-key="${esc(key)}" ${checked ? 'checked' : ''}> ${label}</label>`;

export function vectorHTML(vector, labels = []) {
  return `<div class="vector-bars">${vector.map((v, i) => `<div class="vector-cell"><span>${esc(labels[i] || `d${i + 1}`)}</span><b>${Number(v).toFixed(2)}</b><i style="--bar:${Math.max(4, Math.min(100, Math.abs(v) * 100))}%;--sign:${v < 0 ? -1 : 1}"></i></div>`).join('')}</div>`;
}

export function tableHTML(rows, headers = []) {
  return `<div class="table-scroll"><table class="data-table"><thead><tr>${headers.map((h) => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((row) => `<tr>${row.map((v) => `<td>${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}


/** Tiny attention matrix visual. Labels are optional; each cell carries its numeric value in Inspect mode. */
export function heatmapHTML(matrix, labels = []) {
  const max = Math.max(1e-9, ...matrix.flat().map(v => Number.isFinite(v) ? Math.abs(v) : 0));
  return `<div class="table-scroll"><table class="data-table attention-heatmap"><thead><tr><th></th>${matrix[0].map((_,i)=>`<th>${esc(labels[i] ?? i)}</th>`).join('')}</tr></thead><tbody>${matrix.map((row,i)=>`<tr><th>${esc(labels[i] ?? i)}</th>${row.map(v=>{const n=Number.isFinite(v)?v:0;const opacity=Math.min(.9,Math.abs(n)/max);return `<td style="background:rgba(58,134,255,${opacity.toFixed(3)});min-width:42px;text-align:center" title="${n.toFixed(3)}"><span class="d-inspect">${n.toFixed(2)}</span><span class="d-discover-only">${n>.45?'●':n>.15?'◉':'·'}</span></td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`;
}

/** Keyboard- and touch-friendly wire board. Select a source then a target (tap-then-tap). */
export function wireBoardHTML(sources, targets, { sourceLabel = 'From', targetLabel = 'Connect to' } = {}) {
  return `<div class="wire-board"><section><b>${esc(sourceLabel)}</b>${sources.map((x,i)=>`<button class="btn small" type="button" data-wire-source="${i}">${esc(x)}</button>`).join('')}</section><section><b>${esc(targetLabel)}</b>${targets.map((x,i)=>`<button class="btn small" type="button" data-wire-target="${i}">${esc(x)}</button>`).join('')}</section><div class="wire-connections" aria-live="polite"></div></div>`;
}

/** Drop-slot primitive with an explicit tap target so touch screens do not depend on HTML drag APIs. */
export function machineSlotHTML(id, label, value = '') {
  return `<button class="machine-slot" type="button" data-machine-slot="${esc(id)}" aria-label="${esc(label)}: ${esc(value || 'empty slot')}"><span>${esc(label)}</span><b>${esc(value || 'Tap to fill')}</b></button>`;
}
