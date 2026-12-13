// Level 9 - Challenge: design a tokeniser under a size budget.
import { Tokenizer } from '../../../engine/transformer.js';
import { tokHTML, toggleHTML, esc } from './shared.js';

export const STORY = ['Walks, walked, walking.', 'Jumps, jumped, jumping.', 'Plays, played, playing.'];
export const SHELF = ['walks', 'walked', 'walking', 'jumps', 'jumped', 'jumping', 'plays', 'played', 'playing', 'walk', 'jump', 'play', '##s', '##ed', '##ing', '##er', 'un', ',', '.', 'cat'];
export const BUDGET = 9;

export function score(entries, opts) {
  const tk = new Tokenizer(entries, opts);
  const toks = STORY.flatMap((s) => tk.tokenize(s));
  const unk = toks.filter((t) => !t.known).length;
  return { tk, toks, unk, pages: entries.length, ok: unk === 0 && entries.length <= BUDGET };
}

export default {
  id: 'ch01-l09',
  title: 'Design a Tokeniser',
  briefing: {
    story: "Time to be the chief engineer! Here is a poem, and the factory has a <b>tiny budget</b>: the Vocabulary Book may only have <b>9 pages</b>. Choose the cutter settings and pick the pages for the book. There is more than one way to do it, but not every way fits the budget!",
    goal: 'Tokenise the whole poem with <b>0 red ? blocks</b> using <b>9 pages or fewer</b>.',
    why: 'Real vocabularies are limited, but language is endless. Smart tokenisers reuse pieces so a small book can still cover lots of words.',
    term: 'Choosing settings and a vocabulary to balance <b>coverage</b> against <b>vocabulary size</b> is a real design problem.',
    mood: 'think',
  },
  hints: ['Count the different words in the poem. Is that more than 9?', 'Pieces can be reused: “walk”, “jump” and “play” each work with “##s”, “##ed” and “##ing”. Switch the piece cutter on!', 'Punctuation needs its own pages, and the punctuation switch has to be on too.'],
  mount(ctx) {
    const picked = new Set(); const o = { lowercase: true, splitPunctuation: false, subword: false }; const root = ctx.el; let solved = false;
    function render() {
      const entries = SHELF.filter((w) => picked.has(w)); const r = score(entries, o);
      root.innerHTML = `<div class="panel-row" style="gap:8px">${toggleHTML('lowercase', '🔡 Lowercase', o.lowercase)}${toggleHTML('splitPunctuation', '✂️ Punctuation blocks', o.splitPunctuation)}${toggleHTML('subword', '🔪 Piece cutter', o.subword)}</div>
        <p style="margin-top:10px"><b>Pick the pages for your book</b> (budget: ${BUDGET})</p>
        <div style="display:flex;gap:8px;flex-wrap:wrap">${SHELF.map((w) => `<button type="button" class="btn small ${picked.has(w) ? 'selected' : ''}" data-w="${esc(w)}" aria-pressed="${picked.has(w)}">${esc(w)}</button>`).join('')}</div>
        <div class="panel-row" style="margin-top:10px"><div><p>Pages: <b>${r.pages} / ${BUDGET}</b></p><div class="meter ${r.pages > BUDGET ? 'warn' : ''}"><i style="width:${Math.min(100, (r.pages / BUDGET) * 100)}%"></i></div>
          <p style="margin-top:6px">Red ? blocks: <b>${r.unk}</b> of ${r.toks.length} tokens</p></div></div>
        ${STORY.map((s) => `<div class="belt wrap" style="min-height:56px;margin-top:6px">${new Tokenizer(entries, o).tokenize(s).map((t) => tokHTML(t.text, { id: t.id, unk: !t.known })).join('')}</div>`).join('')}`;
      root.querySelectorAll('input[data-key]').forEach((i) => i.addEventListener('change', () => { o[i.dataset.key] = i.checked; ctx.sfx.click(); render(); check(); }));
      root.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => { const w = b.dataset.w; picked.has(w) ? picked.delete(w) : picked.add(w); ctx.sfx.click(); render(); check(); }));
      ctx.setInspector(() => `<h4>🔬 Your design</h4><div>options ${JSON.stringify(o)}</div><div>book (${r.tk.size - 4} pages): ${JSON.stringify(r.tk.itos.slice(4))}</div><div>total tokens for the poem: ${r.toks.length}</div>`);
    }
    function check() {
      const entries = SHELF.filter((w) => picked.has(w)); const r = score(entries, o);
      if (solved) return;
      if (r.ok) { solved = true; ctx.world.sendTokens(['walk', '##ing']); ctx.good('It fits the budget!'); setTimeout(() => ctx.success({ message: `Zero unknown words with just ${r.pages} pages! Reusing pieces beat memorising every word.` }), 600); }
      else if (r.unk === 0) ctx.mistake(`No red blocks, but ${r.pages} pages is over the budget of ${BUDGET}. Find a cleverer way to cover the words.`);
    }
    render();
  },
};
