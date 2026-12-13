// Level 7 - Diagnose: the wobbly cutter (find the faulty switches from the symptoms).
import { Tokenizer } from '../../../engine/transformer.js';
import { tokHTML, toggleHTML, esc } from './shared.js';

export const VOCAB = ['the', 'cat', 'dog', 'saw', 'a', 'bird', 'big', ',', '.', '!', 'play', '##ing', '##ed'];
export const TESTS = ['The big cat saw a dog, a bird!', 'A dog saw the cat.', 'The cat playing.'];
export const GOOD = { lowercase: true, splitPunctuation: true, subword: true };
export const BROKEN = { lowercase: false, splitPunctuation: false, subword: false };

export function compare(opts) {
  const mk = (o) => new Tokenizer(VOCAB, o);
  const good = mk(GOOD), cur = mk(opts);
  return TESTS.map((t) => {
    const a = cur.tokenize(t), b = good.tokenize(t);
    return { text: t, got: a, want: b, ok: a.map((x) => x.text).join('|') === b.map((x) => x.text).join('|') && a.every((x, i) => x.known === b[i].known) };
  });
}

export default {
  id: 'ch01-l07',
  title: 'Fault: The Wobbly Cutter',
  briefing: {
    story: "Alarm! The Word Cutter is producing nonsense. The three switches inside are in the wrong places, and I don't remember which should be on. Run the tests, read the <b>symptoms</b>, and work out which switches are faulty!",
    goal: 'Make <b>every test sentence match</b> the engineer’s expected output (✔).',
    why: 'Real engineers diagnose faults from symptoms. A comma stuck to a word, or a capital letter turning into a red block, each points to one particular setting.',
    term: 'The three settings: <b>lowercase</b>, <b>punctuation cutting</b> and <b>piece cutter</b> (subword).',
    mood: 'oops',
  },
  hints: ['Look for symptoms: is a comma stuck to a word? Is a capital letter red? Is “playing” red?', 'Each switch fixes one kind of symptom. Flip one and look at what changed.'],
  mount(ctx) {
    const o = { ...BROKEN }; const root = ctx.el; let solved = false;
    function render() {
      const res = compare(o); const allOk = res.every((r) => r.ok);
      root.innerHTML = `<div class="panel-row" style="gap:8px">${toggleHTML('lowercase', '🔡 Lowercase', o.lowercase, 'broken')}${toggleHTML('splitPunctuation', '✂️ Punctuation blocks', o.splitPunctuation, 'broken')}${toggleHTML('subword', '🔪 Piece cutter', o.subword, 'broken')}</div>
        ${res.map((r) => `<div class="stage" style="margin-top:8px;padding:8px"><div>${r.ok ? '✔' : '✘'} <small>${esc(r.text)}</small></div>
          <div class="belt wrap" style="min-height:60px">${r.got.map((t) => tokHTML(t.text, { id: t.id, unk: !t.known })).join('')}</div>
          <div class="d-engineer"><small>Expected:</small> <div class="belt wrap" style="min-height:56px">${r.want.map((t) => tokHTML(t.text, { id: t.id, unk: !t.known })).join('')}</div></div></div>`).join('')}
        <div class="feedback info" style="margin-top:8px">Symptoms: ${[
          res.some((r) => r.got.some((t) => /[,.!]$/.test(t.text) && t.text.length > 1)) ? '🩺 punctuation is stuck to words' : '',
          res.some((r) => r.got.some((t) => !t.known && /[A-Z]/.test(t.text))) ? '🩺 capital letters become red ?' : '',
          res.some((r) => r.got.some((t) => !t.known && t.text === 'playing')) ? '🩺 “playing” is a red ?' : '',
        ].filter(Boolean).join(' · ') || (allOk ? 'none. The machine runs smoothly!' : 'look at the blocks that differ')}</div>`;
      root.querySelectorAll('input[data-key]').forEach((i) => i.addEventListener('change', () => { o[i.dataset.key] = i.checked; ctx.sfx.click(); render(); if (!solved && compare(o).every((r) => r.ok)) { solved = true; ctx.good('Every test matches!'); setTimeout(() => ctx.success({ message: 'You diagnosed all three faults from their symptoms. That is exactly how engineers debug real language models.' }), 600); } }));
      ctx.setInspector(() => `<h4>🔬 Settings now vs correct</h4><div>now : ${JSON.stringify(o)}</div><div>good: ${JSON.stringify(GOOD)}</div>`);
    }
    render();
  },
};
