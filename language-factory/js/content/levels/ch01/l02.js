// Level 2 - Discover: you be the Word Cutter.
import { mkTokenizer, tokHTML, esc } from './shared.js';

export const ROUNDS = ['the cat sat', 'dogs bark loudly.', "I can't wait!"];

/** Cut a sentence at the given gap indexes (gap i sits BEFORE character i). Spaces are removed. */
export function cutAt(text, cuts) {
  const bounds = [0, ...[...cuts].sort((a, b) => a - b), text.length];
  const pieces = [];
  for (let i = 0; i < bounds.length - 1; i++) pieces.push(text.slice(bounds[i], bounds[i + 1]));
  return pieces;
}
/** Compare the player's pieces with the machine's tokens. Returns {ok, problems[]} */
export function judge(text, cuts) {
  const expected = mkTokenizer([], { lowercase: false }).split(text); // the real splitter (case is handled by a later setting)
  const pieces = cutAt(text, cuts).map((p) => p.trim()).filter((p) => p.length);
  const problems = [];
  pieces.forEach((p) => { if (/\s/.test(p)) problems.push(`“${p}” still has a space inside, so two words are stuck together.`); });
  if (!problems.length) {
    pieces.forEach((p) => { if (!expected.includes(p)) problems.push(`“${p}” is not one of the machine's tokens.`); });
    if (!problems.length && pieces.length < expected.length) problems.push('Some blocks are still stuck together.');
    if (!problems.length && pieces.length > expected.length) problems.push('You cut too much, a word has been snapped into bits.');
  }
  return { ok: problems.length === 0 && pieces.join('|') === expected.join('|'), problems, pieces, expected };
}

export default {
  id: 'ch01-l02',
  title: 'Cut It Yourself',
  briefing: {
    story: "The Word Cutter has jammed, so <b>you</b> are the cutter now! Tap between the letters to make cuts. Cut around every word, and cut punctuation marks off on their own.",
    goal: 'Cut <b>3 sentences</b> correctly. The dots <b>·</b> are spaces.',
    why: 'Doing the job by hand shows what the machine has to decide: where does one token end and the next begin?',
    term: 'Spaces separate words, but punctuation like “.” and “!” becomes its own token.',
    mood: 'think',
  },
  hints: ['A cut goes in every gap between two words. Spaces are not tokens, so cut on both sides of them.', 'Punctuation sits right next to a word. Cut between the last letter and the dot!'],
  mount(ctx) {
    let round = 0; let cuts = new Set();
    const root = ctx.el;
    function render() {
      const text = ROUNDS[round];
      const chars = [...text];
      let html = '';
      chars.forEach((c, i) => {
        if (i > 0) html += `<button type="button" class="cutter-line ${cuts.has(i) ? 'cut' : ''}" data-gap="${i}" aria-label="Cut between ${esc(chars[i - 1] === ' ' ? 'space' : chars[i - 1])} and ${esc(c === ' ' ? 'space' : c)}" aria-pressed="${cuts.has(i)}"></button>`;
        html += `<span class="letter">${c === ' ' ? '·' : esc(c)}</span>`;
      });
      root.innerHTML = `<p><b>Sentence ${round + 1} of ${ROUNDS.length}</b></p><div class="belt" style="padding:22px 10px"><div class="letters">${html}</div></div>
        <div class="level-actions"><button class="btn primary" id="check" type="button">✂️ Run the machine</button><button class="btn small" id="clear" type="button">Clear cuts</button></div>
        <div id="pieces" style="margin-top:10px" aria-live="polite"></div>`;
      root.querySelectorAll('.cutter-line').forEach((b) => b.addEventListener('click', () => {
        const g = +b.dataset.gap; cuts.has(g) ? cuts.delete(g) : (cuts.add(g), ctx.sfx.cut()); render();
      }));
      root.querySelector('#clear').onclick = () => { cuts = new Set(); ctx.sfx.click(); render(); };
      root.querySelector('#check').onclick = check;
      const live = judge(text, cuts);
      root.querySelector('#pieces').innerHTML = `<span class="d-discover-only" style="color:var(--ink-soft)">Your blocks:</span> ${live.pieces.map((p) => (p.trim() ? tokHTML(p.trim()) : '')).join(' ')}`;
      ctx.setInspector(() => `<h4>🔬 Your cuts vs the machine</h4><div>your pieces : ${JSON.stringify(live.pieces.map((p) => p.trim()).filter(Boolean))}</div><div>machine    : ${JSON.stringify(live.expected)}</div>`);
    }
    function check() {
      const r = judge(ROUNDS[round], cuts);
      if (r.ok) {
        ctx.world.sendTokens(r.expected); ctx.good('Perfect cutting! The machine made exactly the same tokens as you.');
        round++; cuts = new Set();
        if (round >= ROUNDS.length) return ctx.success({ message: 'You cut every sentence exactly the way the machine does. You are a human Word Cutter!' });
        setTimeout(render, 900);
      } else ctx.mistake(`Not quite. ${r.problems[0]}`);
    }
    render();
  },
};
