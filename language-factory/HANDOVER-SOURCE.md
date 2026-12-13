# Handover: building Chapters 2-10

Chapter 1 (10 levels) is the reference implementation. Chapters 2-10 already exist as data (title, colour, machine, map position, level titles) and their 3D machines are built. **What is missing is `js/content/levels/chNN/lNN.js` for 90 levels, plus a few engine additions listed below.**

## 1. How a level is added (4 steps)

1. Create `js/content/levels/ch02/shared.js` (copy the idea from `ch01/shared.js`) and `l01.js` ... `l10.js`.
2. Add them to `LEVELS` in `js/content/index.js`:
   ```js
   ch02: { l01: () => import('./levels/ch02/l01.js'), /* ... */ },
   ```
3. Add a test file `tests/ch02.test.mjs` (see section 5).
4. Run all tests, then play every new level in the browser.

A level is a default export:
```js
export default {
  id: 'ch02-l01', title: 'Meaning Has a Place',
  kind: undefined,               // optional; otherwise derived from level number (1-2 discover, 3-4 build, 5-6 experiment, 7-8 diagnose, 9 challenge, 10 mastery)
  briefing: { story, goal, why, term, mood },   // HTML strings. story = Bolt's speech. mood: happy|cheer|think|oops|wow
  hints: ['gentle', 'stronger', 'near-answer'], // shown one per press, last one repeats
  demo(el, ctx) {},              // optional "Show me how" animation, render into el
  mount(ctx) { return cleanupFn; }  // build the activity into ctx.el
}
```
`ctx` (from `js/ui/levelRunner.js`): `el`, `depth`, `onDepthChange(cb)`, `esc`, `sfx.{click,cut,good,bad,win}`, `world.sendTokens(words)`, `world.pulse('good'|'bad')`, `say(html, mood)`, `good(html)`, `mistake(html)` (counts toward stars), `info(html)`, `feedback(kind, html)`, `setInspector(fn -> html)`, `success({message})`.
Stars: 3 = no mistakes and no hints; 2 = at most 2 mistakes and 1 hint; otherwise 1. Call `success()` exactly once (it is guarded).

## 2. Rules every level must follow (learned the hard way)

- **Put the puzzle logic in exported pure functions** (`export function judge(...)`) and keep DOM out of module scope. Tests import the level file in Node. See `ch01/l02.js` (`judge`) and `l07.js` (`compare`).
- **Every level needs a test proving it is solvable and that a plausible wrong answer fails.** Chapter 1's tests caught a real bug (case sensitivity in L2).
- **Depth classes:** `.d-engineer` shows at Engineer and Inspect, `.d-inspect` only at Inspect, `.d-discover-only` hides from Engineer up. Discover must never show a number a Year 3 child cannot read as a picture. Put real matrices only in `ctx.setInspector`.
- **Use real engine output** for anything animated or inspected. Never hard-code attention weights.
- Clean up timers (use `makeTimers()` from ch01 shared; move it to a common file when you add ch02).
- Mistake feedback must say *what is wrong and where to look*, not just "wrong".
- Avoid multiple choice as the main activity (brief requirement). Prefer drag, wire, slider, toggle, stamp.
- Language: UK English. Reading age roughly Year 4; keep story to 2-3 short sentences.
- Introduce the experience before the term (`briefing.term` comes last).

## 3. Engine you can use (`js/engine/`)

| Need | Function |
|---|---|
| Tokens, IDs | `Tokenizer(words, {lowercase, splitPunctuation, subword})`, `.tokenize/.encode/.decode` |
| Embedding lookup | `embed(table, ids)`; `MiniTransformer({embeddingTable})` accepts a hand-made table |
| Positions | `positionalEncoding(n, d, offset)`; `inputRepresentation(ids, {usePosition})` |
| Attention | `scaledDotProductAttention(Q,K,V,mask)` returns `rawScores, scores, masked, weights, output` |
| Multi-head | `multiHeadAttention(params, xq, xkv, {mask, heads, disabledHeads})` returns per-head `q,k,v,weights,output`, `concat`, `output` |
| FFN | `feedForward(params, x)` returns `hiddenPre, hidden, output` |
| Add and norm | `addAndNorm(x, sub, {residual, normalise})` (switch off to create faults) |
| Layers | `encoderLayer`, `decoderLayer(p, y, memory, {noCausalMask})` |
| Whole model | `MiniTransformer.encode / decode / generate`; `causalMask(n)` |
| Maths | `tensor.js`: `matmul, softmaxRow, layerNorm, cosine, dot, round ...` |

Fault switches already supported: `usePosition:false`, `noCausalMask`, `residual:false`, `normalise:false`, `disabledHeads:[i]`, `memory:null` (decoder with no encoder).

## 4. Engine gaps to fix first (these will block good levels)

1. **Random weights make meaningless demos.** `MiniTransformer` uses seeded random weights, so attention patterns and generated words are arbitrary. For Chapters 2, 4, 5, 9, 10 you need *designed* data:
   - Ch2: a hand-built embedding table with real structure (e.g. 4 dials: animal-ness, size, speed, friendliness) so "cat" is near "dog" and far from "table". Export it from a `ch02/data.js`, and verify neighbours in a test with `cosine`.
   - Ch4/5: hand-set `Wq/Wk/Wv` (or a tiny trained set) so that e.g. "it" attends to its noun and different heads capture different relations (previous word vs. subject).
   - Ch9/10: `generate()` on random weights outputs nonsense. Either hand-set weights for a trivial task (copy, reverse, or a 6-word translation), or train a tiny model offline in Python and commit the weights as JSON in `js/content/data/`. Pick a task a child can verify by eye (e.g. English to "pirate" words, or reversing a sentence).
2. **Add `softmaxRow` with temperature** and an `attentionWithOverrides()` helper so a child can drag a weight and see the output re-blend (Ch4 L6, L9).
3. **Shared UI widgets** (do these once, reuse across chapters): a vector bar/dial renderer, a heatmap (attention matrix) component, a draggable wire/connection component with keyboard fallback, and a "machine slot" drag-and-drop for Ch7-10 (accessibility: every drag must also work by tap-then-tap).
4. `makeTimers`, `tokHTML`, `toggleHTML` currently live in `ch01/shared.js`; move to `js/ui/kit.js` and re-export from ch01.

## 5. Test pattern

```js
import * as l from '../js/content/levels/ch02/l05.js';
assert.ok(l.judge(correctState).ok);        // solvable
assert.ok(!l.judge(plausibleWrongState).ok); // wrong answer rejected
// and for engine-backed data: assert real computed values (cosine, weights sum to 1, masked weights are 0)
```
Also run: `node tests/engine.test.mjs && node tests/progression.test.mjs`. A generic "every registered level validates" test is worth adding (loop `LEVELS`, call `validateLevel`).

Browser check: serve with `python3 -m http.server 8765`, then use Playwright with `executable_path='/usr/bin/google-chrome'` and `--use-angle=swiftshader --enable-unsafe-swiftshader`. `window.__factory` exposes the app (`save`, `progression`, `refreshWorld()`); `save.setSetting('teacherMode', true)` opens all chapters for screenshots. See the play script approach: go to `#level/chNN/lNN`, click through, expect `.modal-back` on success.

## 6. Chapter plans (levels follow the 2/2/2/2/1/1 pattern: discover, build, experiment, diagnose, challenge, mastery)

Titles are already in `js/content/chapters/chNN.js`. Suggested mechanic per level:

### Chapter 2: The Meaning Workshop (embeddings)
1. Meaning Has a Place: drag words onto a 2D map; "cat" near "dog", far from "car". Reveal the idea that position = meaning.
2. Word Neighbours: click a word, glowing neighbours appear (real `cosine` from the designed table).
3. Dials of Meaning: set 3-4 dials (animal, size, speed...) for a word until it lands on its target spot.
4. Build a Vector: turn dial settings into the actual list of numbers; stamp it to a token ID (the lookup table idea).
5. Compare Two Words: slider shows similarity score; find the most/least similar pairs.
6. Try Your Own Words: type from a safe list; show nearest words; include one unseen word -> `<unk>` link back to Ch1.
7. Fault: Mixed-Up Meanings: two table rows swapped; sentences "feel wrong" (cat sits near car). Swap back.
8. Fault: Identical Twins: all words share one vector (collapsed table); show nothing can be told apart; add variation.
9. Design a Meaning Map: given 8 words and 3 dials, set vectors so 4 target neighbour relations hold (validate with cosine).
10. Mastery: lookup a vector by ID, find nearest neighbour, repair a broken row.

### Chapter 3: The Positioning Department (positional encoding)
1. Dog Bites Man: same words, different order, different meaning; physical reorder.
2. Number the Tokens: stamp positions 0..n.
3. Wave Stamps: show that each position gets a wave pattern (sin/cos columns from `positionalEncoding`).
4. Build a Position Signal: choose frequencies so that positions are distinguishable.
5. Add Position to Meaning: add the vectors (visual stacking) and show the sum.
6. Far and Near: slider; show that nearby positions have similar signals (real dot products).
7. Fault: The Shuffled Sentence: no positions; model output identical for shuffled input (use `usePosition:false`).
8. Fault: Missing Stamps: some tokens lack positions; find which.
9. Design a Position Code: choose dimension count so 12 positions are all distinct.
10. Mastery: diagnose a three-part fault set.

### Chapter 4: The Attention Control Room (self-attention) - the most important chapter, give it the most care
1. Look Who It Means: pronoun resolution ("The cat drank the milk because it was thirsty"): child draws links, then sees designed attention.
2. Draw the Connections: attach strength lines; compare with the machine.
3. Question, Label, Content: each token gets a query (what I seek), key (what I offer), value (what I carry); use the post-office / library metaphor.
4. Score the Match: compute Q.K by dragging; show `rawScores`, then the scale by sqrt(dk) and why.
5. Squash to Weights: softmax; sliders show weights sum to 1; temperature experiment.
6. Blend the Values: weights times values equals output; drag a weight and watch output change.
7. Fault: Everyone Ignored: uniform attention (scores zero); fix keys.
8. Fault: Attention Overload: one token takes all weight (no scaling); restore the 1/sqrt(dk).
9. Design an Attention Pattern: set Q/K so token A attends to B and C with target weights.
10. Mastery: read a heatmap, predict the output, repair a fault.
Inspect mode shows the full Q, K, V and score matrices from `scaledDotProductAttention`.

### Chapter 5: The Multi-Head Machine
1. Two Pairs of Eyes: a sentence with two relations (who/what); one head cannot show both.
2. What Does Each Head See?: heads with designed specialisations (previous word, subject).
3. Run the Heads: run each head separately, compare heatmaps.
4. Join the Findings: concatenation visualised as joining head outputs.
5. Mix with the Output Machine: `Wo`; show why concatenation alone is not enough.
6. Head Count Experiment: 1/2/4 heads with fixed total dimension (dModel/heads = dk).
7. Fault: A Sleeping Head: `disabledHeads`; find it from the output.
8. Fault: Heads That Copy: two heads identical; show wasted capacity.
9. Design a Head Team: assign roles so a set of relations is covered.
10. Mastery.

### Chapter 6: The Processing Workshop (feed-forward)
1. Squeeze and Stretch: widen then narrow (d -> dff -> d).
2. The Wide Workshop: show the hidden layer.
3. The Switch That Blocks: ReLU gate; drag input, see negatives blocked.
4. Run One Token: step through `feedForward` stages.
5. Same Machine, Every Token: shared weights, tokens processed independently (position-wise).
6. Experiment: Width: change dff; effect on the output.
7. Fault: The Stuck Switch: all ReLUs dead (zero hidden); fix.
8. Fault: Wrong Shape: dimension mismatch; connect the right sizes.
9. Design a Processor.
10. Mastery.

### Chapter 7: The Stability Station
1. Lost in the Machines: stack layers without residuals; the message fades.
2. The Shortcut Belt: add the residual.
3. Add It Back: `x + sublayer(x)` physically.
4. Tidy the Numbers: layer norm (mean 0, variance 1) with visual bars.
5. Both Together: Add and Norm order.
6. Stack Without Stabilising: 6 layers; numbers explode/vanish (use `residual:false` / `normalise:false`).
7. Fault: The Vanishing Message.
8. Fault: The Runaway Numbers.
9. Design a Stable Block.
10. Mastery.

### Chapter 8: Assemble the Encoder
1. The Encoder Blueprint: parts in order (self-attention, add&norm, FFN, add&norm).
2. Place the Parts: drag into slots.
3. Connect the Belts: wire residual paths correctly.
4. Run One Layer: step through `encoderLayer`.
5. Stack Two Layers: `encLayers` 2; memory output.
6. Spot the Missing Part.
7. Fault: The Wrong Order.
8. Fault: The Broken Link.
9. Design an Encoder: meet a spec.
10. Mastery. End state: "encoder memory" is produced and shown on the map's memory belt.

### Chapter 9: Build the Decoder (needs designed weights, see gap 1)
1. Writing Without Peeking: why the decoder cannot see the future.
2. Close the Shutters: draw the causal mask.
3. Masked Attention: run masked self-attention; weights above the diagonal are exactly 0.
4. Listen to the Encoder: introduce encoder memory.
5. Cross-Attention Wires: queries from decoder, keys/values from memory. **Label clearly** against encoder self-attention and masked self-attention.
6. Generate One Token: one `decode` step, pick the argmax.
7. Fault: Peeking Ahead: `noCausalMask`; show the leak (the test in `engine.test.mjs` proves it).
8. Fault: Deaf Decoder: `memory:null`; output ignores the source.
9. Design a Decoder.
10. Mastery.

### Chapter 10: The Complete Transformer
1. Two Departments, One Factory.
2. Trace a Sentence through the whole map (animate `world.sendTokens` along the belts).
3. Encoder Memory Delivery: memory feeds every decoder layer.
4. The First Output Token (`<start>`).
5. Keep Generating: autoregressive loop, one token at a time.
6. Know When to Stop: `<end>`.
7. Fault: The Cut Cable (encoder to decoder link missing).
8. Fault: The Mixed-Up Departments (swap encoder/decoder roles).
9. Design the Whole Machine.
10. Mastery. Include a short, explicit note: *modern chatbots (GPT-style) are usually decoder-only; the encoder-decoder design taught here is the original Transformer, still used in translation models.*

## 7. Accuracy checklist (brief requirement)

- Always distinguish the three attentions in UI wording and colour: **encoder self-attention** (blue), **decoder masked self-attention** (purple), **cross-attention** (gold).
- Never imply all modern language models use an encoder and decoder.
- Visuals must be driven by engine output, not scripted.
- Keep dimensions tiny (`dModel` 4-8, 2 heads, 3-6 tokens) so Inspect mode shows full matrices.

## 8. Known issues and polish backlog

- Not tested on real tablets or phones; test touch dragging on the 3D map and any new drag widgets.
- Station labels on the map show only the number and icon (full text caused overlap). Names appear in the bottom ribbon and tooltips.
- The world renders tokens on belts but belts are decorative for levels beyond Ch1; make `world.sendTokens` accept per-chapter colours if you want richer feedback.
- Add a generic "all registered levels validate" test and a teacher export of progress (JSON) if schools ask.
- Fonts load from Google Fonts with a system fallback; self-host if the school network blocks it.
- `vendor/three.module.js` is r160, kept local so the game works offline and on strict networks.

## 9. Suggested order

1. Shared UI kit + designed data files (gap 1 and 3). 2. Chapter 2. 3. Chapter 4 (the centrepiece). 4. Chapters 3, 5, 6, 7. 5. Chapter 8. 6. Chapters 9 and 10 (need the designed/trained tiny model). 7. Full playthrough on a real tablet, with a Year 5 child if possible.
