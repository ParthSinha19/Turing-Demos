// Level 5 - Experiment: unknown words, and the piece cutter.
import { Tokenizer } from '../../../engine/transformer.js';
import { tokHTML, bookHTML, esc, toggleHTML } from './shared.js';

export const BASE = ['the', 'dragon', 'was', 'spoke', 'kind', '.'];
export const SHELF = ['unkind', 'kindly', 'unkindly', 'un', '##kind', '##ly'];
export const TESTS = ['The dragon was unkind.', 'The dragon spoke kindly.', 'The dragon spoke unkindly.'];

export function evaluate(extra, subword) {
  const tk = new Tokenizer([...BASE, ...extra], { subword });
  const results = TESTS.map((t) => tk.tokenize(t));
  const unk = results.reduce((s, r) => s + r.filter((x) => !x.known).length, 0);
  return { tk, results, unk, size: tk.size };
}

export default {
  id: 'ch01-l05',
  title: 'The Unknown Word Jam',
  briefing: {
    story: "Oh no, the belt is jammed with red <b>?</b> blocks! The dragon used words that are not in the Vocabulary Book. The factory writes <b>&lt;unk&gt;</b> (unknown) for those. Add pages to the book, or try the <b>piece cutter</b> that snaps strange words into smaller pieces!",
    goal: 'Clear <b>every red ?</b> block from all 3 sentences. Can you use a small book?',
    why: 'A book cannot hold every word in the world. Real language models often cut rare words into smaller pieces so they can read words they have never seen.',
    term: 'Cutting words into reusable pieces is called <b>subword tokenisation</b>. Pieces that continue a word start with ##.',
    mood: 'oops',
  },
  hints: ['Tap the shelf items to add them to the book. Each one adds a page.', 'Try switching on the piece cutter, then add “un”, “##kind” and “##ly”.'],
  mount(ctx) {
    const extra = new Set(); let subword = false; const root = ctx.el;
    function render() {
      const { tk, results, unk, size } = evaluate([...extra], subword);
      root.innerHTML = `
        ${toggleHTML('subword', '🔪 Piece cutter (snap strange words into pieces)', subword)}
        <div class="panel-row" style="margin-top:10px">
          <div><p><b>Test sentences</b></p>${results.map((r) => `<div class="belt wrap" style="margin-bottom:6px;min-height:64px">${r.map((t) => tokHTML(t.text, { id: t.id, unk: !t.known })).join('')}</div>`).join('')}</div>
          <div><p><b>🛒 Shelf: tap to add a page</b></p><div style="display:flex;gap:8px;flex-wrap:wrap">${SHELF.map((w) => `<button type="button" class="btn small ${extra.has(w) ? 'selected' : ''}" data-w="${esc(w)}">${extra.has(w) ? '✔ ' : '+ '}${esc(w)}</button>`).join('')}</div>
            <p style="margin-top:10px">Red ? blocks: <b>${unk}</b> · Book pages: <b>${size - 4}</b></p><div class="meter ${unk ? 'warn' : ''}"><i style="width:${unk ? 100 : 100}%"></i></div></div>
        </div>`;
      root.querySelector('input[data-key=subword]').addEventListener('change', (e) => { subword = e.target.checked; ctx.sfx.click(); render(); if (unk === 0 || evaluate([...extra], subword).unk === 0) check(); });
      root.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => { const w = b.dataset.w; extra.has(w) ? extra.delete(w) : extra.add(w); ctx.sfx.click(); render(); check(); }));
      ctx.setInspector(() => `<h4>🔬 Test sentence 3 through the real tokeniser</h4>${results[2].map((t) => `<div>${esc(t.text)} → id ${t.id}${t.known ? '' : ' (unknown)'}</div>`).join('')}`);
    }
    function check() {
      const { unk, size } = evaluate([...extra], subword);
      if (unk > 0) return ctx.info(`${unk} red block${unk === 1 ? '' : 's'} left. Keep experimenting!`);
      const usedPieces = subword && [...extra].some((w) => w.startsWith('##') || w === 'un');
      ctx.world.sendTokens(['no', 'more', '?!']);
      ctx.success({ message: usedPieces ? `No unknown words, using the piece cutter! With pieces like “un”, “kind” and “##ly”, the book can build lots of new words it has never seen.` : `No unknown words! You used whole words (${size - 4} pages). Next time, try the piece cutter: it can build new words from reusable pieces.` });
    }
    render();
  },
};
