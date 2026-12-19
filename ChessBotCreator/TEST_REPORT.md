# Test Report — Chess Bot Creator Integration

**Test date:** 19 December 2026  
**Workspace:** patched GitHub Pages-ready package  
**Overall:** JavaScript backend, vendored chess rules, static deployment checks, syntax and Python validation pass. Full browser workflows and live Docker execution remain unverified.

## 1. JavaScript and chess-engine tests

Command:

```bash
npm test
```

Result: **30 passed, 0 failed** in the JavaScript suite, followed by passing static integration checks.

The 22 backend contract tests use a deliberately limited deterministic chess test double for adapter, bot, rule-program and simulation contracts. The suite then loads the exact committed `vendor/chess.min.js` browser bundle in a Node VM and runs the real engine adapter tests against it. This does not depend on downloading npm packages.

Real-engine coverage:

- Initial legal-move and undo smoke test.
- Castling generation and reversibility.
- En passant generation and application.
- All four promotion choices and selected promotion application.
- Checkmate and stalemate distinction.
- Threefold repetition.
- Fifty-move rule.
- Insufficient material.

### Static integration and deployment checks

Also part of `npm test`:

- chess.js is loaded before backend scripts;
- backend scripts are present and loaded in dependency order;
- the UI calls the engine, bot, block, Python and simulation APIs;
- required UI elements exist, HTML IDs are unique and inline handlers are exported;
- all six mission records and six Python challenge records have the required content;
- pupil code is not evaluated using browser `eval()` or `new Function()`;
- bot-vs-bot input and stale simulation handling are wired;
- Workshop controls and reduced-motion/accessibility hooks are present;
- `index.html` exists and exactly matches `chess-bot-creator.html`;
- every local HTML and CSS asset reference resolves within the game folder.

Result: **all static integration and deployment checks passed**.

## 2. JavaScript syntax

Command:

```bash
npm run syntax
```

Result: **18 JavaScript files parsed successfully**, including the inline application script.

## 3. Python runner tests

Command:

```bash
npm run test:python
```

Result: **14 passed, 0 failed**.

Coverage includes the six challenge templates, request shape and size validation, legal-move input validation, no-legal-moves handling, rate limiting, restricted execution builtins, attribute-access rejection, syntax-error reporting, Docker command restrictions and container transport through a fake Docker CLI.

These tests do not establish that an actual Docker daemon can start the configured image or run a live student request.

## 4. Checks not completed

| Test area | Result | Reason / next action |
|---|---|---|
| Full browser interaction flows | Not run | Browser navigation was blocked in this environment; test click-to-move, promotion UI, undo/replay, bot modes, save/load, training, tournament, missions and responsive states in a normal browser. |
| Live Python code execution | Not run | Docker was unavailable; start the restricted service and test valid moves, invalid output and timeout handling end-to-end. |
| Responsive visual/device performance | Not measured | Test desktop, tablet and representative school laptops. |
| Screen-reader and keyboard usability | Partially checked statically | Conduct hands-on testing with assistive technology and pupils/teachers. |

## 5. Interpretation

The passing tests verify backend contracts, the actual vendored chess rules through the adapter, bot and tournament simulations, Python request validation, static frontend wiring, local deployment assets and the GitHub Pages entry point. They do **not** prove every on-screen workflow works in a real browser or establish that the optional Docker service works end-to-end. Do not treat the unrun checks as passes.
