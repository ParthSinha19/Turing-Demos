# Test Report — Chess Bot Creator Integration

**Test date:** 19 December 2026  
**Workspace:** integrated Agent 3 package  
**Overall:** automated backend, static integration and Python runner tests pass; live chess.js/browser/Docker checks remain unverified.

## 1. JavaScript backend tests

Command:

```bash
npm test
```

Result: **21 passed, 0 failed** in the JavaScript backend suite. The test double is deterministic and deliberately limited; it is used to test the adapter contract and bot/simulation interfaces, not full chess rules.

Coverage:

- Engine adapter legal move list, verbose moves, apply, undo, replay, reset and illegal-move normalisation.
- Attack-map helper for representative rook, pawn and knight attacks.
- Immutable bot context and legal UCI validation.
- Basic Bot settings, Strategic Bot scoring and Minimax alpha-beta choice.
- Block program validation, IF/ELSE, AND/OR, REPEAT, unknown blocks/strategies and bounded repeat protection.
- Bare-Bones compiler for structured AND/OR/NOT rules, THEN/ELSE, priority, strategy chips and repeat counts.
- Python client handling of a legal server response and rejection of an illegal response.
- Match runner validation/replay, Human-vs-Bot orchestration, invalid human move handling and colour-swapped round robin.

The test harness now distinguishes a missing local chess.js install from a real-engine assertion failure. The suite reported:

```text
↷ real chess.js integration test skipped (install chess.js to enable)
```

### Static integration checks

Also part of `npm test`:

- chess.js is loaded before backend scripts;
- backend scripts are present and loaded in dependency order;
- the UI source calls the engine, bot, block, Python and simulation APIs;
- required UI elements exist, HTML IDs are unique and inline handlers are exported;
- the six mission records contain objectives, do/don't guidance, rationale, activities, hints, challenges, independent repeats, steps and valid assessments;
- all six Python challenge records include starter code, hints and success criteria;
- no browser `eval()` or `new Function()` is used for pupil code;
- bot-vs-bot board input is ignored, stale bot runs are aborted on new game/undo/replay, and opponent-change wiring is not duplicated.;
- Workshop tabs and strategy chips expose keyboard operation, demonstration squares have accessible labels, and reduced-motion styling is present.

Result: **all static checks passed**.

## 2. JavaScript syntax

Command:

```bash
npm run syntax
```

Result: **15 JavaScript files including the inline app script parsed successfully** using Node syntax checks / `vm.Script`.

## 3. Python runner tests

Command:

```bash
npm run test:python
```

Result: **14 passed, 0 failed**.

Coverage includes:

- all six Python challenge templates;
- request shape, empty/oversized code and malformed legal-move input;
- no-legal-moves handling;
- rate limiting;
- trusted runner restrictions on imports, attribute access and builtins;
- syntax-error line reporting;
- generated Python wrapper validity;
- expected Docker command hardening flags;
- container transport using a fake Docker CLI.

These tests do not establish that an actual Docker daemon can start the configured image or run an end-to-end student request.

## 4. Checks not completed

| Test area | Result | Reason / next action |
|---|---|---|
| Castling and undo | Not run against real chess.js | Install the pinned chess.js dependency and run `npm test` |
| En passant | Not run against real chess.js | Same |
| Promotion choices | Not run against real chess.js | Same |
| Check/checkmate/stalemate | Not run against real chess.js | Same |
| Threefold, fifty-move and insufficient-material draws | Not run against real chess.js | Same |
| Full browser interaction flows | Blocked | Chromium navigation was rejected by the environment with `ERR_BLOCKED_BY_ADMINISTRATOR`; rerun on a normal desktop/browser environment |
| Real Python code execution | Not run | Docker was unavailable; pull `python:3.12-alpine`, start the runner and test an end-to-end POST |
| Responsive visual and device performance | Not measured | Test desktop, tablet and typical school laptop browsers |
| Screen-reader/keyboard usability | Partially checked in markup only | Conduct user testing with assistive technology |

## 5. Interpretation

The passing test suite demonstrates backend contracts, rule-program compilation, simulation orchestration, Python request validation and static frontend wiring. It does **not** prove every on-screen workflow works in a real browser, nor does it prove the installed third-party chess.js version handles every special rule in this environment. Do not treat the unrun checks as passes.
