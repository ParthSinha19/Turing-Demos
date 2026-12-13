# Agent Handover: The Language Factory (Chapters 1–10 complete)

## 1. Project snapshot

The Language Factory is a static browser game for UK Years 3–6. It teaches the original encoder–decoder Transformer architecture through ten chapters arranged as factory departments.

**Current implemented scope: Chapters 1–10, 100 levels total.** Every level is registered as a lazy import, exports a pure `judge(...)` function and passes structural validation. Chapters 6–10 now include chapter-specific deterministic data, interactive activities and tests.

The app has no build step and no runtime API. It uses native ES modules, browser APIs and a locally vendored Three.js r160 module.

## 2. Critical: exercise scrolling fix

The previous scrollbar attempt only made a visible region scrollable in the chapter-selection layout. It did not fix the actual exercise screen. The current implementation changes the scroll owner to the exercise screen itself.

### Current architecture

- `index.html` contains `#app`, a flex column with `#hud` and `#screen`.
- `#screen` is a flex child with `flex: 1 1 0`, `height: 0`, and `min-height: 0` so it receives the remaining viewport height.
- When `renderLevel()` runs, `js/ui/screens.js` adds `.is-level-screen` to `#screen`, sets `tabindex="0"`, `role="region"` and a descriptive accessible label.
- `#screen.is-level-screen` owns `overflow-y: auto`, native touch momentum scrolling, vertical touch panning, overscroll containment and a visible scrollbar.
- The exercise content (`.level-viewport` → `.level-host` → `.level-root` → `.level-wrap` → `.level-card` → `.level-body`) remains in normal flow and is allowed to grow beyond the viewport. `.level-top` is sticky within the screen scroller.
- `clear()` resets `scrollTop`, removes the level class and clears the scroll region's temporary accessibility attributes.

### Do not regress this

Do **not** reintroduce nested scrolling on `.level-body`. Do not set a fixed viewport height with `overflow:hidden` on `.level-viewport`, `.level-host`, `.level-root`, `.level-wrap`, or `.level-card`. Any such clipping can make content extend past the viewport while `html, body` are locked to `overflow:hidden`, which was the original failure.

Relevant files:

- `css/style.css`: `#screen`, `.level-viewport`, `.level-host`, `.level-root`, `.level-card`, `.level-top`, `.level-body` rules.
- `js/ui/screens.js`: `clear()` and `renderLevel()`.
- `js/ui/levelRunner.js`: creates the exercise content; `.level-body` is content, not the active scroll container.
- `tests/scroll-layout.test.mjs`: regression checks for scroll ownership and DOM structure.

### Scroll test evidence and limitations

The exact shipped stylesheet and exercise DOM layout were exercised in headless Chromium at 100% scale:

- Desktop viewport: 1280 × 800. Mouse wheel scroll changed `#screen.scrollTop` from 0 to a positive value while the screen's `scrollHeight` exceeded `clientHeight`.
- Mobile viewport: 390 × 844. An emulated touch swipe changed `#screen.scrollTop` from 0 to a positive value.
- A mobile screenshot showing the sticky exercise header and scrolled activity was captured during the test outside the source project.

**Important limitation:** a direct browser route into the complete app (`http://127.0.0.1:8765/#level/ch01/l01`) was blocked by the current execution environment with `ERR_BLOCKED_BY_ADMINISTRATOR`. Therefore the scroll test validates the actual shipped CSS and matching layout structure, but it is not a full app-level click-through. Test on a real phone/tablet and verify an actual Chapter 1 activity before treating device QA as complete.

## 3. Completed chapters

Each chapter has ten levels following the required progression: levels 1–2 discover, 3–4 build, 5–6 experiment, 7–8 diagnose, 9 challenge and 10 mastery. Level modules export a default level definition plus a pure `judge(...)` function. The tests check correct states and plausible wrong states.

### Chapter 1 — The Input Factory

Tokenisation reference implementation; ten existing levels. Its tests remain in `tests/ch01.test.mjs`.

### Chapter 2 — The Meaning Workshop (embeddings)

Files: `js/content/levels/ch02/{data.js,shared.js,l01.js…l10.js}`.

- A deterministic, hand-designed four-dimensional embedding table represents animal-ness, size, speed and friendliness.
- The vectors make related words such as `cat` and `dog` closer than unrelated words such as `cat` and `car` under real cosine similarity.
- The levels cover a meaning map, neighbours, dials, vector lookup, similarity comparison, safe custom words and `<unk>`, swapped rows, collapsed vectors, map design and mastery.
- Tests validate nearest-neighbour geometry, valid/invalid maps and each level's judge.

### Chapter 3 — The Positioning Department (positional encoding)

Files: `js/content/levels/ch03/{data.js,shared.js,l01.js…l10.js}`.

- Uses the engine's actual `positionalEncoding(...)` and input-representation functions.
- The levels cover word order, position numbers, sine/cosine stamps, adding position to meaning, comparing positions, missing stamps and the no-position shuffle fault.
- `shuffledInputExperiment()` computes the comparison used by the fault lesson; it is not a hard-coded visual claim.
- Tests validate real positional signals and the designed lesson states.

### Chapter 4 — The Attention Control Room (self-attention)

Files: `js/content/levels/ch04/{data.js,shared.js,l01.js…l10.js}`.

- The reference sentence is “The cat drank the milk because it was thirsty”. Designed query/key/value data make the pronoun token `it` attend most strongly to `cat`.
- Activities cover pronoun resolution, linking, query/key/value roles, dot-product scoring, scaling by `sqrt(dk)`, softmax weights and temperature, value blending, uniform attention, overload and attention-pattern design.
- Uses real `scaledDotProductAttention(...)` and `attentionWithOverrides(...)` results, not manually invented attention weights.
- Encoder self-attention heatmaps use blue. Keep the distinction clear in later chapters: encoder self-attention = blue; decoder masked self-attention = purple; cross-attention = gold.
- The blend judge checks the result against the weighted value output, not merely that the weights sum to one.

### Chapter 5 — The Multi-Head Machine

Files: `js/content/levels/ch05/{data.js,shared.js,l01.js…l10.js}`.

- Uses deterministic projection parameters and the real `multiHeadAttention(...)` engine output.
- Activities cover multiple relations, head specialisation, running heads, concatenation, the output projection, head-count experiments, disabled heads, duplicate heads, team design and mastery.
- Tests check concatenation, output projection, disabled-head and duplicate-head faults, and valid head roles.

### Chapter 6 — The Processing Workshop (feed-forward)

Files: `js/content/levels/ch06/{data.js,shared.js,l01.js…l10.js}`.

- Uses a deterministic 4 → 6 → 4 feed-forward network and the real `feedForward(...)` function.
- Covers the hidden layer, ReLU gating, one-token stepping, shared position-wise weights, width experiments, dead ReLUs, matrix-shape repair, design and mastery.
- Tests verify hidden/output dimensions, ReLU behaviour and output rows computed by the engine.

### Chapter 7 — The Stability Station

Files: `js/content/levels/ch07/{data.js,shared.js,l01.js…l10.js}`.

- Uses the real `addAndNorm(...)` and `layerNorm(...)` functions.
- Covers residual paths, element-wise addition, mean/variance inspection, block order, six-layer vanishing/runaway demonstrations and stable-block design.
- The stack traces are calculated from repeated engine calls, not scripted display values.

### Chapter 8 — Assemble the Encoder

Files: `js/content/levels/ch08/{data.js,shared.js,l01.js…l10.js}`.

- Uses deterministic attention and FFN parameters with the real `encoderLayer(...)` function.
- Covers the layer blueprint, parts and residual wiring, one- and two-layer runs, missing/incorrect parts, and encoder-memory production.
- The resulting memory is a computed matrix and is delivered to the world memory belt in the mastery level.

### Chapter 9 — Build the Decoder

Files: `js/content/levels/ch09/{data.js,shared.js,l01.js…l10.js}`.

- Uses real `causalMask(...)`, `scaledDotProductAttention(...)`, `MiniTransformer.decode(...)` and `generate(...)` calls.
- The deterministic teaching task is `hello` → `ahoy` → `<end>`. Its output projection is calibrated from actual decoder states, so the output is reproducible and legible rather than random.
- Covers causal masking, masked self-attention, encoder memory, cross-attention wiring, one-step decoding, future-token leakage, disconnected memory and decoder design.

### Chapter 10 — The Complete Transformer

Files: `js/content/levels/ch10/{data.js,shared.js,l01.js…l10.js}`.

- Reuses the two-layer designed decoder and encoder memory from Chapter 9 to trace a complete encoder–decoder run.
- Covers department roles, token tracing, memory delivery to both decoder layers, `<start>`, autoregressive generation, `<end>`, the cut cable and whole-machine design.
- Mastery explicitly states that modern GPT-style chatbots are usually decoder-only, while encoder–decoder Transformers are still used for tasks such as translation.

## 4. Engine and shared UI changes

### Engine

- `js/engine/tensor.js` now exports `softmaxRow(row, temperature = 1)` and `softmax(matrix, temperature = 1)`. They use stable max subtraction and handle masked `-Infinity` values.
- `js/engine/transformer.js` now exports `attentionWithOverrides(Q, K, V, { mask, temperature, weightOverrides })`. It exposes raw scores, scaled scores, masked scores, normalised weights and output. Masked positions remain zero when weights are overridden.
- Other existing engine functions include tokenisation, embedding lookup, positional encoding, scaled-dot-product attention, multi-head attention, FFN, residual + layer norm, encoder/decoder layers and autoregressive generation.

### Shared UI kit

`js/ui/kit.js` holds reusable helpers moved out of Chapter 1: palette/colour utilities, HTML escaping, token HTML, tokeniser helpers, timers, token belt animation helpers, vector bars, tables, heatmaps, tap-to-connect wires and machine slots. The Chapter 1 shared module re-exports legacy helpers for backwards compatibility.

The wire widget supports tap-then-tap interaction as a keyboard/touch-friendly alternative to drag-only controls. Continue to ensure every new drag interaction has an equivalent tap or keyboard path.

## 5. File map

- `index.html` — page shell.
- `css/style.css` — design system, app shell, level scroll layout and widgets.
- `js/main.js` — application bootstrap, hash routes and `window.__factory` debug hook.
- `js/core/` — registry, progression and local save behaviour.
- `js/content/index.js` — explicit campaign/chapter registration and lazy level imports.
- `js/content/chapters/` — chapter metadata for Chapters 1–10.
- `js/content/levels/ch01/` — original reference levels.
- `js/content/levels/ch02/` … `ch10/` — completed levels and deterministic data.
- `js/engine/` — tensor and Transformer implementation.
- `js/ui/levelRunner.js` — common briefing, activity, hint, feedback, inspector and completion shell.
- `js/ui/kit.js` — shared activity widgets.
- `js/world/` — Three.js map and factory world.
- `tests/` — engine, progression, chapter, registry and scroll regression tests.
- `HANDOVER-SOURCE.md` — original uploaded specification retained verbatim for context. Its statements about Chapters 2–10 being missing are historical; use this handover for current status.

## 6. Run and test

From the project root:

```bash
python3 -m http.server 8765
```

Open `http://localhost:8765` in the browser. ES modules do not work when `index.html` is opened directly with `file://`.

Run the complete automated suite:

```bash
npm test
```

No package install is needed. `package.json` defines the test script only.

The current test suite runs the engine, progression, all ten chapter-specific suites (`tests/ch01.test.mjs` through `tests/ch10.test.mjs`), full content-registry validation and the scroll-layout regression test. The last verified run passed every command, including loading and validating all 100 levels. Expected warning lines in the progression test are deliberate invalid-input cases; the test itself passes.

## 7. Next agent's work

1. Complete a browser playthrough of all 50 levels in Chapters 6–10 at desktop and mobile viewports.
2. Test touch interactions on a real tablet or phone, especially slider controls, multi-step taps and machine-slot interactions.
3. Review the Discover, Engineer and Inspect depth modes in every new chapter.
4. Observe a Year 4–6 learner using the lessons; simplify any confusing controls or wording.
5. Verify that the original scroll behaviour remains intact on a real device.

**Browser QA limitation for this handover:** automated navigation to the local app was attempted in the current environment, but Chromium returned `ERR_BLOCKED_BY_ADMINISTRATOR` for both localhost and the local file URL. The automated Node test suite passes, but a full browser-level click-through and physical-device QA remain outstanding.

## 8. Design and interaction references

The scroll fix uses native browser scrolling rather than a custom gesture engine: one clearly defined scroll owner, `overflow-y: auto`, touch momentum and overscroll containment. This follows the practical DOM-scroller structure documented in pbakaus's Scroller project, while preserving native touch scrolling and avoiding unnecessary gesture interception. The interaction review also used the mobile/touch and scroll guidance in emilkowalski's design-engineering notes.

- https://github.com/pbakaus/scroller
- https://github.com/emilkowalski/skills

Keep the visual language of the existing factory: chunky controls and clear hierarchy for children, but do not add animation or custom gesture logic where native scrolling solves the problem.
