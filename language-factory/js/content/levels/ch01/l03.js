// Level 3 - Build: the vocabulary book.
import { mkTokenizer, tokHTML, bookHTML, inspectTokens, makeTimers } from './shared.js';
import { Tokenizer } from '../../../engine/transformer.js';

export const STORY = 'the cat saw the dog. the dog saw the cat!';

export default {
  id: 'ch01-l03',
  title: 'The Vocabulary Book',
  briefing: {
    story: "Every different word needs its own page in the factory's <b>Vocabulary Book</b>. The page number will become the word's secret code. Tap each token to add it to the book. Be careful: the same word never needs two pages!",
    goal: 'Add <b>every different word</b> from the story to the book.',
    why: 'The factory only understands numbers. The vocabulary book is the list that tells it which number belongs to which token.',
    term: 'The list of all known tokens is the <b>vocabulary</b>. Each token’s page number is its <b>token ID</b>.',
  },
  hints: ['Words that look the same only need one page. Count how many different words there are.', 'Don’t forget the punctuation marks. They are tokens too!'],
  mount(ctx) {
    const probe = new Tokenizer([]);
    const toks = probe.split(STORY);
    const unique = [...new Set(toks)];
    let words = [];
    const root = ctx.el;
    function render() {
      const tk = new Tokenizer(words);
      root.innerHTML = `<p><b>The story arrives as tokens. Tap one to add it to the book.</b></p>
        <div class="belt wrap" id="belt">${toks.map((t, i) => tokHTML(t, { tag: 'button', cls: words.includes(t) ? 'ghost' : '', attrs: `type="button" data-t="${t.replace(/"/g, '&quot;')}"` })).join('')}</div>
        <div class="panel-row" style="margin-top:10px">
          <div><p><b>📖 The Vocabulary Book</b></p><div class="shelf">${bookHTML(tk)}</div></div>
          <div><p>Tokens in story: <b>${toks.length}</b></p><p>Different words: <b>${unique.length}</b></p><p>Pages used so far: <b>${words.length}</b> / ${unique.length}</p>
          <div class="meter ${words.length > unique.length ? 'warn' : ''}"><i style="width:${Math.min(100, (words.length / unique.length) * 100)}%"></i></div></div>
        </div>`;
      root.querySelectorAll('button.tok').forEach((b) => b.addEventListener('click', () => {
        const w = b.dataset.t;
        if (words.includes(w)) return ctx.mistake(`“${w}” already has a page (number ${tk.stoi.get(w)}). The same word never needs two pages!`);
        words.push(w); ctx.sfx.click(); ctx.info(`Added “${w}” on page ${words.length + 3}.`); render();
        if (words.length === unique.length) { ctx.world.sendTokens(words); ctx.good('The book is complete!'); setTimeout(() => ctx.success({ message: `${toks.length} tokens, but only ${unique.length} different words. That is why a vocabulary is small and tidy.` }), 600); }
      }));
      ctx.setInspector(() => `<h4>🔬 tokenizer.stoi (word → id)</h4>${tk.itos.map((w, i) => `<div>${i}: ${JSON.stringify(w)}</div>`).join('')}`);
    }
    render();
  },
};
