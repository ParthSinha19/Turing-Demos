// Level 6 - Experiment: capitals and commas (cutter settings).
import { Tokenizer } from '../../../engine/transformer.js';
import { tokHTML, toggleHTML, esc } from './shared.js';

export const VOCAB = ['hello', 'world', 'the', 'cat', 'is', 'here', ',', '!', '.'];
export const TESTS = ['Hello, world!', 'hello world', 'The CAT is here.'];

export function run(opts) {
  const tk = new Tokenizer(VOCAB, opts);
  const results = TESTS.map((t) => tk.tokenize(t));
  const unk = results.flat().filter((x) => !x.known).length;
  const sameHello = tk.tokenize('Hello')[0].id === tk.tokenize('hello')[0].id && tk.tokenize('Hello')[0].known;
  return { tk, results, unk, sameHello, ok: unk === 0 && sameHello };
}

export default {
  id: 'ch01-l06',
  title: 'Capitals and Commas',
  briefing: {
    story: "The cutter has two switches. <b>Lowercase</b> turns CAPITALS into small letters first. <b>Punctuation blocks</b> cuts commas and dots off their words. Flip the switches and watch what happens to the three test sentences!",
    goal: 'Find the settings that give <b>no red ? blocks</b>, so “Hello” and “hello” become the same token.',
    why: 'To the machine, “Hello” and “hello” are different strings of letters. Cleaning up with settings means fewer pages in the book and fewer unknown words.',
    term: 'Tidying text before cutting is part of <b>tokeniser settings</b>. Different tokenisers make different choices.',
  },
  hints: ['Try each switch on its own. Which one fixes “Hello”? Which fixes “world!”?', 'You need both switches on.'],
  mount(ctx) {
    const o = { lowercase: false, splitPunctuation: false }; const root = ctx.el; let solved = false;
    function render() {
      const r = run(o);
      root.innerHTML = `<div class="panel-row" style="gap:8px">${toggleHTML('lowercase', '🔡 Lowercase everything first', o.lowercase)}${toggleHTML('splitPunctuation', '✂️ Cut punctuation into its own block', o.splitPunctuation)}</div>
        <p style="margin-top:12px"><b>What comes out</b></p>
        ${r.results.map((res, i) => `<div style="margin-bottom:6px"><small>${esc(TESTS[i])}</small><div class="belt wrap" style="min-height:64px">${res.map((t) => tokHTML(t.text, { id: t.id, unk: !t.known })).join('')}</div></div>`).join('')}
        <p>Red ? blocks: <b>${r.unk}</b> · Is “Hello” the same token as “hello”? <b>${r.sameHello ? 'Yes ✔' : 'No ✘'}</b></p>`;
      root.querySelectorAll('input[data-key]').forEach((i) => i.addEventListener('change', () => { o[i.dataset.key] = i.checked; ctx.sfx.click(); ctx.world.sendTokens(['hello', ',', 'world']); render(); evaluate(); }));
      ctx.setInspector(() => `<h4>🔬 Tokeniser options</h4><div>${JSON.stringify(o)}</div><div>ids for test 1: [${r.results[0].map((t) => t.id).join(', ')}]</div><div>book size: ${r.tk.size}</div>`);
    }
    function evaluate() {
      const r = run(o);
      if (solved) return;
      if (r.ok) { solved = true; ctx.good('No unknown tokens!'); setTimeout(() => ctx.success({ message: 'With lowercase and punctuation cutting on, the same word always becomes the same token, so the book stays small and tidy.' }), 600); }
      else if (r.unk > 0) ctx.info(`${r.unk} red block${r.unk > 1 ? 's' : ''} left. ${!o.lowercase ? 'Capital letters are confusing the book.' : ''} ${!o.splitPunctuation ? 'Punctuation is stuck to words.' : ''}`);
    }
    render();
  },
};
