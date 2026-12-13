// Level 1 - Discover: what does the Word Cutter do?
import { mkTokenizer, tokHTML, makeTimers, dropTokens, inspectTokens, esc } from './shared.js';

export const SENTENCES = ['The cat sat on the mat.', 'Where is my red hat?', 'Dogs love big, juicy bones!', "I can't find my shoes."];
export const VOCAB = ['the', 'cat', 'sat', 'on', 'mat', 'where', 'is', 'my', 'red', 'hat', 'dogs', 'love', 'big', 'juicy', 'bones', 'i', "can't", 'find', 'shoes', '.', ',', '!', '?'];

export default {
  id: 'ch01-l01',
  title: 'Meet the Word Cutter',
  briefing: {
    story: "Welcome to the <b>Input Factory</b>! Every sentence that arrives here is far too long for our machines to swallow. The <b>Word Cutter</b> chops it into small blocks. Try feeding it some sentences!",
    goal: 'Feed <b>3 different sentences</b> into the Word Cutter and watch what comes out.',
    why: 'Computers cannot read a whole sentence at once. First the factory cuts the text into small pieces, so every later machine knows exactly what it is working with.',
    term: 'The pieces are called <b>tokens</b>, and cutting is called <b>tokenisation</b>.',
    mood: 'cheer',
  },
  hints: ['Press one of the sentence buttons, then press “Feed it in”.', 'Look closely at the full stops and question marks. What happens to them?'],
  demo(el) {
    el.innerHTML = `<p>Watch: the sentence <b>“Hi there!”</b> goes in…</p><div class="belt" id="d"></div>`;
    const t = makeTimers(); const tk = mkTokenizer(['hi', 'there', '!']);
    dropTokens(el.querySelector('#d'), tk.tokenize('Hi there!'), t, { gap: 500 });
    el.insertAdjacentHTML('beforeend', '<p style="margin-top:8px">…and <b>3 tokens</b> come out: two words and one exclamation mark.</p>');
  },
  mount(ctx) {
    const timers = makeTimers();
    const tokenizer = mkTokenizer(VOCAB);
    const fed = new Set(); let chosen = 0; let busy = false;
    ctx.el.innerHTML = `
      <p><b>1. Choose a sentence</b></p>
      <div class="panel-row" id="choices" style="gap:8px">${SENTENCES.map((s, i) => `<button class="btn small" type="button" data-i="${i}" style="justify-content:flex-start;text-align:left">${esc(s)}</button>`).join('')}</div>
      <p style="margin-top:12px"><b>2. Feed it into the cutter</b></p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="btn primary" id="feed" type="button">✂️ Feed it in</button><span id="count" class="pill" style="background:var(--paper-2);color:var(--ink);border-color:var(--line)">Fed: 0 / 3</span></div>
      <p style="margin-top:12px"><b>3. Tokens come out here</b></p>
      <div class="belt" id="out" aria-live="polite"><span style="color:#fff;opacity:.7">Nothing yet…</span></div>
      <div class="d-engineer" style="margin-top:8px"><b>Cutter settings</b> (fixed for now): ✔ lowercase everything · ✔ put punctuation in its own block</div>`;
    const choices = ctx.el.querySelector('#choices'), out = ctx.el.querySelector('#out');
    choices.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      ctx.sfx.click(); chosen = +b.dataset.i;
      choices.querySelectorAll('button').forEach((x) => x.classList.toggle('selected', x === b));
      ctx.setInspector(() => inspectTokens(tokenizer, SENTENCES[chosen]));
    }));
    choices.querySelector('button').click();
    ctx.el.querySelector('#feed').addEventListener('click', () => {
      if (busy) return; busy = true;
      const text = SENTENCES[chosen]; const toks = tokenizer.tokenize(text);
      ctx.world.sendTokens(toks.map((t) => t.text));
      dropTokens(out, toks, timers, {
        sfx: ctx.sfx,
        done: () => {
          busy = false; fed.add(chosen);
          ctx.el.querySelector('#count').textContent = `Fed: ${fed.size} / 3`;
          ctx.good(`That sentence became <b>${toks.length} tokens</b>. Did you spot that the ${text.match(/[.!?]$/) ? 'punctuation mark got its own block' : 'words were separated'}?`);
          if (fed.size >= 3) timers.later(() => ctx.success({ message: 'You fed the cutter three sentences and watched every one turn into neat little tokens. Tokenisation: done!' }), 700);
        },
      });
    });
    return () => timers.clear();
  },
};
