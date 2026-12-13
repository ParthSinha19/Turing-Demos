// Level 10 - Mastery: three real tasks in a row using the real tokeniser.
import { Tokenizer } from '../../../engine/transformer.js';
import { tokHTML, bookHTML, esc } from './shared.js';

export const WORDS = ['the', 'robot', 'builds', 'a', 'machine', 'with', 'gears', 'and', 'lights', '.'];
export const ENCODE_TASK = 'the robot builds a machine.';
export const DECODE_TASK = [4, 5, 6, 7, 8, 13];     // ids -> words
export const UNK_TASK = 'The robot builds rockets and lights.'; // 'rockets' is unknown

export function tokenizer() { return new Tokenizer(WORDS); }

export default {
  id: 'ch01-l10',
  title: 'Mastery: The Input Inspection',
  briefing: {
    story: "The Chief Inspector is coming! She will check three things: can you <b>encode</b> a sentence into IDs, <b>decode</b> IDs back into words, and <b>predict</b> which words the book doesn't know? Show her what a Chapter 1 master can do.",
    goal: 'Pass <b>all 3 inspection tasks</b>.',
    why: 'Encoding, decoding and spotting unknown words are the three things every tokeniser must do correctly, and everything later in the Transformer depends on them.',
    term: 'You have now used <b>tokens</b>, <b>vocabulary</b>, <b>token IDs</b>, <b>encoding</b>, <b>decoding</b> and <b>&lt;unk&gt;</b>.',
    mood: 'wow',
  },
  hints: ['Use the book: the first real word is on page 4.', 'For unknown words, ask: is it written in the book?'],
  mount(ctx) {
    const tk = tokenizer(); let task = 0; const root = ctx.el;
    const stamps = []; const chosen = []; const guesses = new Set();
    function header() { return `<p><b>Task ${task + 1} of 3</b> <span class="pill" style="background:var(--paper-2);color:var(--ink);border-color:var(--line)">${['📥 Encode', '📤 Decode', '🔎 Predict'][task]}</span></p>`; }
    function bookPanel(clickable) { return `<div><p><b>📖 Vocabulary Book</b></p><div class="shelf">${bookHTML(tk, { clickable })}</div></div>`; }
    function renderEncode() {
      const toks = tk.tokenize(ENCODE_TASK);
      const next = stamps.length;
      root.innerHTML = `${header()}<p>Stamp this sentence, one token at a time, left to right.</p><div class="belt wrap">${toks.map((t, i) => tokHTML(t.text, { id: i < next ? t.id : null, cls: i === next ? 'sel' : '' })).join('')}</div>
        <div class="panel-row">${bookPanel(true)}<div><p>Stamped: <b style="font-family:var(--font-mono)">[ ${stamps.join(', ')} ]</b></p></div></div>`;
      root.querySelectorAll('.book-row').forEach((b) => b.addEventListener('click', () => {
        const id = +b.dataset.id; if (next >= toks.length) return;
        if (id === toks[next].id) { stamps.push(id); ctx.good(`“${toks[next].text}” → ${id}`); if (stamps.length === toks.length) { task = 1; ctx.world.sendTokens(['encode', 'done']); setTimeout(render, 700); } else render(); }
        else ctx.mistake(`Page ${id} is “${tk.itos[id]}”. Look for “${toks[next].text}”.`);
      }));
    }
    function renderDecode() {
      root.innerHTML = `${header()}<p>These IDs arrived from the machine: <b style="font-family:var(--font-mono)">[ ${DECODE_TASK.join(', ')} ]</b>. Turn them back into words by tapping the right page for each ID, in order.</p>
        <div class="belt wrap">${DECODE_TASK.map((id, i) => `<span class="tok ${i < chosen.length ? '' : 'ghost'}" style="--tc:#fff">${i < chosen.length ? esc(tk.itos[chosen[i]]) : id}</span>`).join('')}</div>
        <div class="panel-row">${bookPanel(true)}<div><p>Decoded so far: <b>${esc(chosen.map((i) => tk.itos[i]).join(' '))}</b></p></div></div>`;
      root.querySelectorAll('.book-row').forEach((b) => b.addEventListener('click', () => {
        const id = +b.dataset.id, want = DECODE_TASK[chosen.length];
        if (id === want) { chosen.push(id); ctx.good(`ID ${want} is “${tk.itos[id]}”.`); if (chosen.length === DECODE_TASK.length) { task = 2; setTimeout(render, 700); } else render(); }
        else ctx.mistake(`That is page ${id}. You are looking for page ${want}.`);
      }));
    }
    function renderPredict() {
      const toks = tk.tokenize(UNK_TASK);
      root.innerHTML = `${header()}<p>Tap the tokens you think will turn into a red <b>?</b> (unknown), then press the button.</p>
        <div class="belt wrap">${toks.map((t, i) => tokHTML(t.text, { tag: 'button', cls: guesses.has(i) ? 'sel' : '', attrs: `type="button" data-i="${i}"` })).join('')}</div>
        <div class="panel-row">${bookPanel(false)}</div><div class="level-actions"><button class="btn primary" id="go" type="button">Run the machine and check</button></div>`;
      root.querySelectorAll('button.tok').forEach((b) => b.addEventListener('click', () => { const i = +b.dataset.i; guesses.has(i) ? guesses.delete(i) : guesses.add(i); ctx.sfx.click(); renderPredict(); }));
      root.querySelector('#go').addEventListener('click', () => {
        const truth = new Set(toks.map((t, i) => (t.known ? -1 : i)).filter((i) => i >= 0));
        const ok = truth.size === guesses.size && [...truth].every((i) => guesses.has(i));
        if (ok) { ctx.world.sendTokens(['pass']); ctx.good('Spot on!'); ctx.success({ message: 'You encoded, decoded and predicted like a true tokenisation master. The Input Factory is fully restored!' }); }
        else ctx.mistake('Not quite. Only words that are not written in the book turn into ?. Check each token against the book.');
      });
    }
    function render() {
      [renderEncode, renderDecode, renderPredict][task]();
      ctx.setInspector(() => `<h4>🔬 Real tokenizer</h4>${task === 0 ? `<div>encode("${ENCODE_TASK}") = [${tk.encode(ENCODE_TASK).join(', ')}]</div>` : task === 1 ? `<div>decode([${DECODE_TASK}]) = "${tk.decode(DECODE_TASK)}"</div>` : `<div>${JSON.stringify(tk.tokenize(UNK_TASK).map((t) => [t.text, t.id]))}</div>`}`);
    }
    render();
  },
};
