# The Language Factory

A browser-based learning game about how a Transformer processes language, designed for UK Years 3–6 (ages 7–11) and beyond.

The app is a static site: no build step, server API, or runtime package installation is required. It can be hosted on GitHub Pages and works with relative paths from a subfolder.

## Run it

- Start a local server from this folder: `python3 -m http.server 8765`
- Open `http://localhost:8765` in a browser. ES modules need HTTP; opening `index.html` directly with `file://` will not work.
- Run the full test suite with `npm test` (Node.js required; no `npm install` is needed).

## Current content

- **Chapter 1 — The Input Factory:** 10 playable levels about tokenisation.
- **Chapter 2 — The Meaning Workshop:** 10 playable levels about embeddings and vector similarity.
- **Chapter 3 — The Positioning Department:** 10 playable levels about positional encoding.
- **Chapter 4 — The Attention Control Room:** 10 playable levels about scaled dot-product self-attention.
- **Chapter 5 — The Multi-Head Machine:** 10 playable levels about multi-head attention.
- **Chapter 6 — The Processing Workshop:** feed-forward layers, hidden signals, ReLU, shared token-wise processing and width experiments.
- **Chapter 7 — The Stability Station:** residual connections, element-wise addition, Layer Norm and stable/degraded stacks.
- **Chapter 8 — Assemble the Encoder:** encoder blueprints, residual wiring, real encoder-layer execution and memory production.
- **Chapter 9 — Build the Decoder:** causal masks, masked self-attention, cross-attention, fault repair and deterministic token generation.
- **Chapter 10 — The Complete Transformer:** encoder/decoder data flow, memory delivery, autoregressive generation and the end marker.

All **100 of the planned 100 levels are now registered and structurally validated**. Chapters unlock through the existing progression rule: complete any three levels in a chapter to unlock the next chapter. The save system stores progress in `localStorage`.

## Important implementation notes

- The exercise screen (`#screen.is-level-screen`) is the single vertical scroll container while a level is open. Its content remains in normal document flow. Do not restore nested scrolling on `.level-body`, or make `.level-viewport`, `.level-host`, `.level-root`, or `.level-card` clip the content; that recreates the old no-scroll failure.
- Chapter 2 uses designed, deterministic embedding vectors rather than random model weights. Chapter 3 reads values from the real sinusoidal positional-encoding function. Chapters 4–5 use the real attention and multi-head engine outputs.
- Every Chapter 2–10 level module exports a pure `judge(...)` function. The test suite checks correct and plausible incorrect states, plus core engine results.
- Shared activity widgets and timer helpers live in `js/ui/kit.js`; Chapters 6–10 use `js/content/levels/kit.js` for small chapter-neutral layout helpers.
- The app uses a locally vendored Three.js r160 module (`vendor/three.module.js`); no CDN is needed for the 3D world.

## Tests

Run `npm test`. The suite covers:

1. Transformer engine and tensor helpers.
2. Progression and registry behaviour.
3. Chapter 1 logic.
4. Chapter 2 embedding judges and neighbour geometry.
5. Chapter 3 positional-encoding judges and computed signals.
6. Chapter 4 attention judges, softmax weights and value blending.
7. Chapter 5 multi-head judges and output projections.
8. Chapter 6 feed-forward judges and computed hidden-layer/ReLU results.
9. Chapter 7 residual, Layer Norm and stack stability checks.
10. Chapter 8 encoder execution and memory output.
11. Chapter 9 causal masking, cross-attention and designed decoder generation.
12. Chapter 10 complete Transformer trace, memory delivery and generation stop.
13. Structural validation/loading of all 100 levels in Chapters 1–10.
14. The exercise-screen scroll layout contract.

The current scroll layout was also checked in headless Chromium at desktop and mobile viewport sizes: mouse-wheel scrolling and an emulated touch swipe move the exercise screen at 100% browser scale. Full app navigation to localhost is restricted in the current build environment, and the app has not yet been tested on a physical phone or tablet. See `HANDOVER.md` for the exact test scope and next steps.

## Next development steps

All ten chapters are implemented. The remaining work is quality assurance: play through Chapters 6–10 in a browser at desktop and mobile sizes, test touch controls and all three depth modes, and observe a Year 4–6 learner using the activities. The current execution environment blocks direct Chromium navigation to the local app (`ERR_BLOCKED_BY_ADMINISTRATOR`), so a full browser click-through was not completed here. The automated test suite and JavaScript syntax checks pass.

The original planning notes supplied with the project are retained in `HANDOVER-SOURCE.md`. The current implementation state and instructions for the next agent are in `HANDOVER.md`.
