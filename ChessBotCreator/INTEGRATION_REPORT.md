# Integration Report — Agent 3: Chess Bot Creator

## Executive summary

The supplied single-file frontend has been connected to the Agent 2 chess engine adapter, bot API, bot implementations, block interpreter, Python client and simulation framework. The Arena, Workshop, Training Lab, Tournament and six-mission curriculum now call backend functionality rather than maintaining the old private move heuristic or simulated Programmer feedback.

The integrated source package is usable for further testing, but it is **not yet verified against the full acceptance criteria**. The committed `vendor/chess.min.js` has now passed its real-engine adapter rule suite. Browser-level interaction tests and live Docker-backed Python execution remain unverified in this environment. Those limits are recorded below and in `TEST_REPORT.md` / `KNOWN_ISSUES.md`.

## Source packages inspected

The current conversation contained `chess-bot-creator-agent2.zip`. Its contents included:

- `chess-bot-creator.html`, `UI_HANDOVER.md` and `UI_ARCHITECTURE.md` for the original UI;
- the Agent 2 backend, chess adapter, bot framework, block interpreter, Python client and service;
- six mission definitions, six Python challenges, API references and automated tests.

A separate Agent 1 frontend archive was not present in the current conversation or the accessible Library. Therefore, there was no second independent package to compare. The HTML/UI handover within the supplied Agent 2 archive was treated as the frontend baseline. This is a source-availability limitation, not a claim that the two independent archives were reconciled.

## Architecture decisions

### 1. One chess rules authority

The UI creates `ChessBotEngine.ChessEngine`. It renders `board()`, obtains legal destinations from `legalMoves()`, applies moves through `move()`, and reads end states from `status()`. The UI does not calculate piece movement or game outcomes itself. `ChessBotAPI.validateUci()` checks candidate moves against the current immutable context before a human/bot choice is applied.

### 2. Bot creation modes use backend profiles

- Assisted produces a Basic Bot profile with capture, positional and defensive settings.
- Bare-Bones compiles draggable strategy chips and structured IF rules into the backend block program format. The rule builder supports AND, OR and NOT conditions, THEN/ELSE actions, bounded REPEAT values from one to five, and rule priority. The backend validates the final program.
- Programmer creates a Python profile. Code is sent through `PythonBot` to the restricted service; no browser `eval` or `Function` execution is used. The six challenge templates load from the provided JSON data.

All profiles are saved in localStorage and can be loaded back into the Workshop. The engine and API still validate the final move regardless of bot type.

### 3. Play and simulation

The Arena supports Human vs Human, Human vs Bot and Bot vs Bot. Baselines include Random, Strategic and Minimax. Bot-vs-bot matches use `Simulation.playMatch()` and mirror returned moves in the UI engine for animation. Undo, history and replay use the engine state/history.

The Training Lab runs repeatable head-to-head batches with alternating colours. The Tournament uses `Simulation.runRoundRobin()` and renders returned standings. These features run actual bot logic and backend match functions; they are not machine-learning training.

### 4. Curriculum and assessment

Six mission records are embedded in the UI, each with learning goals, what to do, what not to do, explanation, activities, hints, challenges, an independent repeat, a guided multi-step demonstration and an assessment. Demonstrations call the engine, Basic Bot, block interpreter, Python client or tournament simulation. Completion requires both the practical demonstration and assessment. Progress is stored locally.

The Bare-Bones rule builder and explicit Assisted defensive settings were added to close mismatches between the curriculum and what pupils could change in the original UI. The Programmer screen now exposes the six progressive JSON challenges with starter code, hints and success criteria.

## Main integration files

- `index.html` — GitHub Pages directory entry point, kept byte-for-byte in sync with the canonical `chess-bot-creator.html`.
- `chess-bot-creator.html` — integrated frontend, UI controls and presentation.
- `backend/js/browser-entry.js` — verifies the backend script order and exposes `ChessBotBackend`.
- `backend/js/engine-adapter.js` — chess.js compatibility wrapper.
- `backend/js/bot-api.js` — immutable bot context and move validation.
- `backend/js/bots.js` — Basic, Random, Strategic and Minimax bots.
- `backend/js/block-interpreter.js` — rule validation, interpretation and trace.
- `backend/js/workshop-adapter.js` — editor-state to block-program compiler.
- `backend/js/python-client.js` and `backend/python_sandbox/server.py` — optional Python client and restricted runner.
- `backend/js/simulation.js` — matches and round-robin tournaments.
- `backend/data/python_challenges.json` — six progressive Python activities.

## Defects addressed

1. Removed the old private move-choosing heuristic from the active UI path. Chess.js now owns moves and rule status.
2. Replaced fake Programmer Mode feedback with the real Python service client and explicit network/unavailable errors.
3. Connected Arena bots and bot-vs-bot play to backend factories and the match runner.
4. Connected Lab and Tournament to actual simulation APIs, with colour swaps and replay data.
5. Added saved bot loading so localStorage profiles return to the Workshop, including restoration of all Assisted defensive settings.
6. Added a validated structured block-rule builder, instead of limiting Bare-Bones to flat strategy chips.
7. Added changeable defensive settings in Assisted mode to match the attack/defence mission.
8. Added the six progressive Python challenge selector, hint and success criteria.
9. Added mission completion gating on practical demonstration plus assessment.
10. Added static integration checks for script order, UI IDs, handler exports, mission records and Python challenges.
11. Made Bare-Bones strategy chips keyboard-activatable and cancel stale bot-vs-bot simulation work when a new game, undo or replay starts. Removed a duplicate opponent-change listener and ignored manual board input during bot-vs-bot playback. Added keyboard activation and selected-state semantics for Workshop controls, descriptive labels on demonstration squares, and reduced-motion support.

## Verification status

| Area | Status | Evidence |
|---|---|---|
| Backend JavaScript contract tests | Pass | 22 tests passed with deterministic FakeChess |
| Real vendored chess.js rules | Pass | 8 checks passed using `vendor/chess.min.js`: smoke test plus castling, en passant, promotion, mate/stalemate and draw rules |
| Frontend integration static checks | Pass | script order, API paths, required DOM IDs, handler exports, curriculum data, Pages entry point and local assets checked |
| JavaScript syntax | Pass | 18 JavaScript files including the embedded app script parsed |
| Python runner unit tests | Pass | 14 tests passed |
| Browser acceptance | Not run | Chromium navigation was blocked by environment policy (`ERR_BLOCKED_BY_ADMINISTRATOR`) |
| Docker Python execution | Not run | Docker executable/daemon unavailable |
| Typical school laptop performance | Not measured | requires device testing |

The project has no production `build` script. The GitHub Pages workflow should copy the complete folder directly; `index.html` is included as the directory entry point. `npm run build:vendor` is only needed when intentionally rebuilding the committed vendor bundles.

## Release decision

Treat this as an integrated development build, not a signed-off classroom release. Complete the remaining checks in `KNOWN_ISSUES.md`, especially full browser workflows, a live Docker-backed Python run, and classroom-device QA, before describing the application as fully accepted.
