// Level 8 - Diagnose: the round trip. Encode with one book, decode with another; two pages were swapped.
import { Tokenizer } from '../../../engine/transformer.js';
import { tokHTML, esc } from './shared.js';

export const WORDS = ['the', 'cat', 'dog', 'sat', 'ran', 'fast', 'on', 'mat', '.'];
export const TESTS = ['the cat sat.', 'the dog ran fast.', 'the dog sat on the mat.'];

export function makeBooks(swaps = [[1, 2]]) {
  const inputWords = [...WORDS];
  // the faulty input book has some words swapped (indexes into WORDS)
  swaps.forEach(([a, b]) => { [inputWords[a], inputWords[b]] = [inputWords[b], inputWords[a]]; });
  return { encoder: new Tokenizer(inputWords), decoder: new Tokenizer(WORDS) };
}
export function roundTrip(books, text) { return books.decoder.decode(books.encoder.encode(text)); }
export function allOk(books) { return TESTS.every((t) => roundTrip(books, t) === t); }

export default {
  id: 'ch01-l08',
  title: 'Fault: Swapped Stamps',
  briefing: {
    story: "Strange! Sentences go in one end of the factory and come out the other end with the wrong words. The <b>stamping book</b> at the start and the <b>reading book</b> at the end should agree, but two pages in the stamping book have been swapped. Find them!",
    goal: 'Swap pages in the stamping book until <b>every sentence comes out unchanged</b>.',
    why: 'Encoding and decoding must use exactly the same book. If one number points to a different word, meaning is scrambled, even though nothing looks broken.',
    term: 'Turning IDs back into words is <b>decoding</b>.',
    mood: 'oops',
  },
  hints: ['Compare what went in and what came out. Which two words changed places?', 'Tap two rows in the stamping book, then press “Swap these two pages”.'],
  mount(ctx) {
    const books = makeBooks(); let picked = []; const root = ctx.el; let solved = false;
    function swap(a, b) { const t = books.encoder.itos[a]; books.encoder.itos[a] = books.encoder.itos[b]; books.encoder.itos[b] = t; books.encoder.stoi = new Map(books.encoder.itos.map((w, i) => [w, i])); }
    function render() {
      root.innerHTML = `<div class="panel-row"><div><p><b>📖 Stamping book (start)</b></p><div class="shelf">${books.encoder.itos.map((w, i) => (i < 4 ? '' : `<button type="button" class="book-row" data-i="${i}" style="width:100%;border:0;min-height:44px;cursor:pointer;background:${picked.includes(i) ? '#fff3b0' : 'transparent'}"><span class="idn">${i}</span>${tokHTML(w)}</button>`)).join('')}</div>
          <button class="btn small" id="swap" type="button" ${picked.length === 2 ? '' : 'disabled'} style="margin-top:8px">🔀 Swap these two pages</button></div>
        <div><p><b>📖 Reading book (end), fixed</b></p><div class="shelf">${books.decoder.itos.map((w, i) => (i < 4 ? '' : `<div class="book-row"><span class="idn">${i}</span>${tokHTML(w)}</div>`)).join('')}</div></div></div>
        <p style="margin-top:10px"><b>Round trip tests</b></p>
        ${TESTS.map((t) => { const out = roundTrip(books, t); return `<div class="stage" style="padding:8px;margin-top:6px">${out === t ? '✔' : '✘'} in: <b>${esc(t)}</b> → ids [${books.encoder.encode(t).join(', ')}] → out: <b>${esc(out)}</b></div>`; }).join('')}`;
      root.querySelectorAll('button.book-row').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; picked = picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i].slice(-2); ctx.sfx.click(); render(); }));
      root.querySelector('#swap').addEventListener('click', () => {
        swap(picked[0], picked[1]); picked = []; ctx.sfx.cut(); render();
        if (!solved && allOk(books)) { solved = true; ctx.good('Every sentence survives the round trip!'); ctx.world.sendTokens(['same', 'in', 'out']); setTimeout(() => ctx.success({ message: 'Both books agree again. A tiny mix-up in IDs can scramble a whole sentence, so the encode/decode books must always match.' }), 600); }
        else if (!solved) ctx.mistake('Hmm, that did not fix everything. Compare in and out again.');
      });
      ctx.setInspector(() => `<h4>🔬 itos tables</h4><div>stamping: ${JSON.stringify(books.encoder.itos.slice(4))}</div><div>reading : ${JSON.stringify(books.decoder.itos.slice(4))}</div>`);
    }
    render();
  },
};
