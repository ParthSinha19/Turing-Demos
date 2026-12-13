// Level 4 - Build: stamp token IDs using the vocabulary book.
import { Tokenizer } from '../../../engine/transformer.js';
import { tokHTML, bookHTML } from './shared.js';

export const WORDS = ['the', 'cat', 'dog', 'sat', 'ran', 'on', 'mat', 'fast', '.'];
export const SENTENCES = ['the cat sat.', 'the dog ran fast.', 'the cat sat on the mat.'];

export default {
  id: 'ch01-l04',
  title: 'Stamp the Numbers',
  briefing: {
    story: "Now the stamping machine! Each token must be stamped with its <b>ID</b>, the page number from the Vocabulary Book. Tap a token, then tap its page in the book.",
    goal: 'Stamp every token in <b>3 sentences</b> with the right ID.',
    why: 'After stamping, a sentence is just a list of numbers, which is something a machine can calculate with.',
    term: 'Turning tokens into IDs is the last step of the input factory. The result is a list like <b>[4, 5, 6]</b>.',
  },
  hints: ['Find the word in the book and read the number next to it.', 'The first four pages (0 to 3) are special tokens. Real words start at page 4.'],
  mount(ctx) {
    const tk = new Tokenizer(WORDS); let round = 0; let sel = 0; let stamped = [];
    const root = ctx.el;
    function render() {
      const toks = tk.tokenize(SENTENCES[round]);
      root.innerHTML = `<p><b>Sentence ${round + 1} of ${SENTENCES.length}.</b> Tap a token, then its page.</p>
        <div class="belt wrap">${toks.map((t, i) => tokHTML(t.text, { tag: 'button', id: stamped[i] !== undefined ? stamped[i] : null, cls: i === sel ? 'sel' : '', attrs: `type="button" data-i="${i}"` })).join('')}</div>
        <div class="panel-row" style="margin-top:10px"><div><p><b>📖 Vocabulary Book</b></p><div class="shelf">${bookHTML(tk, { clickable: true })}</div></div>
        <div><p><b>Stamped so far:</b></p><div style="font-family:var(--font-mono);font-size:1.4rem">[ ${toks.map((_, i) => (stamped[i] !== undefined ? stamped[i] : '_')).join(', ')} ]</div></div></div>`;
      root.querySelectorAll('button.tok').forEach((b) => b.addEventListener('click', () => { sel = +b.dataset.i; ctx.sfx.click(); render(); }));
      root.querySelectorAll('.book-row').forEach((b) => b.addEventListener('click', () => {
        const id = +b.dataset.id;
        if (stamped[sel] !== undefined) return ctx.info('That token is already stamped. Pick another one.');
        if (id === toks[sel].id) {
          stamped[sel] = id; ctx.good(`“${toks[sel].text}” = ${id}. Stamped!`);
          const next = toks.findIndex((_, i) => stamped[i] === undefined);
          if (next === -1) {
            ctx.world.sendTokens(toks.map((t) => String(t.id)));
            round++; stamped = []; sel = 0;
            if (round >= SENTENCES.length) return ctx.success({ message: 'Every token carries the right ID. Sentences are now just lists of numbers!' });
            ctx.info('Sentence done! Next one is loading…'); return setTimeout(render, 900);
          }
          sel = next; render();
        } else ctx.mistake(`Page ${id} belongs to “${tk.itos[id]}”, not “${toks[sel].text}”. Look again!`);
      }));
      ctx.setInspector(() => `<h4>🔬 tokenizer.encode()</h4><div>"${SENTENCES[round]}" → [${tk.encode(SENTENCES[round]).join(', ')}]</div><div>decode back → "${tk.decode(tk.encode(SENTENCES[round]))}"</div>`);
    }
    render();
  },
};
