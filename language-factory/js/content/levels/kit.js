// Shared helpers for Chapters 6-10. Import-safe: no DOM work at module scope.
import { esc, vectorHTML, tableHTML } from '../../ui/kit.js';

export { esc, vectorHTML, tableHTML };
export const btn = (label, attrs = '', cls = 'btn small') => `<button class="${cls}" type="button" ${attrs}>${label}</button>`;
export const finish = (ctx, message) => { ctx.good(message); ctx.success({ message }); };
export const inspect = (ctx, title, html) => ctx.setInspector(() => `<h4>🔬 ${esc(title)}</h4>${html}`);
export const selectHTML = (id, options, selected = '') => `<select id="${esc(id)}" aria-label="${esc(id)}" style="min-height:48px;padding:8px 12px;border:3px solid var(--line);border-radius:12px;font:inherit;background:#fff">${options.map((o) => `<option value="${esc(o.value ?? o)}" ${(o.value ?? o) === selected ? 'selected' : ''}>${esc(o.label ?? o)}</option>`).join('')}</select>`;
export const valuesHTML = (arr) => `<div class="stage"><div class="d-engineer" style="font: .85rem var(--font-mono);overflow-wrap:anywhere">[${arr.map((v) => Number(v).toFixed(2)).join(', ')}]</div><div class="d-discover-only" aria-label="computed values">${arr.map((v) => `<i style="display:inline-block;width:12px;height:${Math.max(5, Math.min(42, Math.abs(v) * 12))}px;margin:2px;background:${v >= 0 ? '#64b5f6' : '#ff8a80'};border-radius:4px"></i>`).join('')}</div></div>`;
export const matrixHTML = (matrix, { labels = null, caption = '', colour = '#64b5f6' } = {}) => `<div class="stage">${caption ? `<b>${esc(caption)}</b>` : ''}<div class="table-scroll"><table class="data-table"><tbody>${matrix.map((row, i) => `<tr>${row.map((v, j) => `<td style="min-width:28px;text-align:center;background:rgba(58,134,255,${Math.min(.82, Math.abs(Number(v)) / Math.max(1, ...matrix.flat().map((x) => Math.abs(Number(x)))) * .82).toFixed(2)})"><span class="d-engineer">${Number(v).toFixed(2)}</span><span class="d-discover-only" aria-hidden="true">${Number(v) > .5 ? '●' : Number(v) < -.5 ? '−' : '·'}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>${labels ? `<small>${labels.map(esc).join(' · ')}</small>` : ''}</div>`;
export const stageSteps = (steps, active) => `<div class="panel-row">${steps.map((s, i) => `<div class="stage" style="border-color:${i <= active ? 'var(--chapter)' : 'var(--line)'}"><b>${i + 1}. ${esc(s)}</b></div>`).join('')}</div>`;
export const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
export const variance = (v) => { const m = mean(v); return v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length; };
