> Original Agent 2 backend handover, retained as source documentation. This describes the state before Agent 3 integration; see `INTEGRATION_REPORT.md` for the integrated state.

# Handover — Agent 2: Chess Backend, Bot System & Curriculum

## Scope delivered

This handover adds the backend, bot intelligence, match simulation and teaching curriculum requested for the Chess Bot Creator for UK Years 3–6. The original frontend files (`chess-bot-creator.html` and `UI_ARCHITECTURE.md`) were preserved; no new UI was built.

## Deliverables

- `backend/js/engine-adapter.js` — compatibility adapter for the existing chess.js 0.13.4 browser global and newer camel-case chess.js APIs.
- `backend/js/bot-api.js` — shared read-only context, position serialisation and legal-result validation.
- `backend/js/bots.js` — Basic, Random, Strategic and Minimax bots; alpha-beta pruning and material/positional evaluation.
- `backend/js/block-interpreter.js` — visual programming data contract, IF/ELSE/AND/OR/NOT/REPEAT/strategy evaluation, validation and debug traces.
- `backend/js/python-client.js` — async Python bot adapter.
- `backend/js/simulation.js` — registry, Human-vs-Bot orchestration, Bot-vs-Bot simulation and colour-swapped round-robin tournament.
- `backend/js/browser-entry.js` and `backend/js/index.js` — browser facade and Node module entry.
- `backend/python_sandbox/server.py` plus its README — optional restricted Docker execution service.
- `backend/data/python_challenges.json` — six progressive Python challenges.
- `CURRICULUM.md` — six complete missions with practical demos, do/don't instructions, worked examples, rationale, hints, activities, challenges, assessments, independent repetitions and extensions.
- `BOT_API.md`, `COMPONENT_REFERENCE.md`, `GAME_DESIGN.md` and this `handover.md`.

The original frontend handover has been preserved as `UI_HANDOVER.md`.

## Architecture and integration

The supplied app is a single HTML file with no build step and an existing global `Chess` from chess.js 0.13.4. The new backend scripts preserve this arrangement. Load them after the chess.js CDN script and before the existing inline app script (see the exact order in `BOT_API.md`). The UI agent owns the board, the editor visuals, buttons, accessibility and persistence; it should call the backend instead of reimplementing rules or bot scoring.

Every bot receives the same `BotContext`, returns a UCI move string, and is checked against the current legal-move list. The rules engine is the only component allowed to apply a move. This makes Basic, Block, Python, Random, Strategic and Minimax bots interoperable.

## What is implemented

- Engine adapter methods for legal moves, status, FEN/PGN, undo, reset, replay, move analysis and threat information. The actual chess rules remain delegated to chess.js, including its supported castling, en passant, promotion and draw handling.
- Basic configuration bot with random/legal, capture, safety, piece-protection and centre preferences.
- Visual-block interpreter with safe validation limits and per-rule debug traces.
- Minimax using alpha-beta pruning with depth, node and wall-time caps.
- Async match runner, move logs, PGN/FEN output, colour-swapped round-robin standings and champion calculation.
- Python execution client plus a Docker-isolated service that validates the chosen UCI move against the supplied legal move list.
- Six teaching missions and six progressive Python challenges.

## Tests and verification status

- JavaScript syntax checks and built-in backend contract tests are included (19 JavaScript tests pass with the deterministic test double).
- Python `unittest` coverage validates request shape, limits, rate limiting, challenge starter templates and secure Docker command flags without needing a live container (14 Python tests pass).
- The current environment has no local chess.js package and could not install one because package access timed out. The project’s original HTML loads chess.js from its CDN, but the CDN asset was not available to this offline test run. Therefore, full real-engine edge-case tests (castling, en passant, promotion and draw sequences) remain dependent on running the included optional chess.js integration suite with the app's exact dependency.
- Docker is not installed in the current environment, so a real isolated Python execution was not run. Python service validation and container-command construction are covered by tests.

## Required UI-agent work

1. Add the script tags listed in `BOT_API.md` with paths that respect the app's GitHub Pages subdirectory.
2. Connect Arena move selection and game status to `ChessEngine`; do not duplicate chess legality in UI code.
3. Connect Basic, Block and Python profile data to the matching bot factories.
4. Implement an accessible visual block editor that stores the documented JSON program and displays the backend debug trace.
5. Replace the existing fake Programmer feedback with `PythonBot`; show a useful unavailable message if the optional service is not configured.
6. Use `playMatch` and `runRoundRobin` for bot matches and tournaments.
7. Render the six missions from `CURRICULUM.md` or a derived data file; keep mission-completion persistence in the UI.

## Known limitations

- The backend adapter intentionally relies on the chess.js dependency already present in the app. It does not vendor or reimplement chess rules.
- The `is_safe` field is a teaching-oriented attack-map heuristic, not a full exchange evaluator; pinned pieces can be conservatively counted as attackers.
- Minimax is a small classroom opponent, not an engine-strength chess AI.
- Python mode is optional and requires a Docker-backed service. Static GitHub Pages cannot run it alone.
- Production Python deployment needs a pinned image digest, authentication, HTTPS, stronger multi-tenant operational controls and monitoring.

## Final status

Backend code, contracts and curriculum are delivered as a separate Agent 2 package. The existing frontend was not rebuilt. Integration is intentionally exposed through stable browser globals and documented interfaces for the UI agent.
