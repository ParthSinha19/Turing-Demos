# Chess Bot Creator — Integrated UI Architecture

## Overview

The application remains a single-file HTML/CSS/JavaScript site (`chess-bot-creator.html`) with separate classic-script backend modules under `backend/js/`. It has no bundler requirement. The page loads chess.js, loads the backend scripts in dependency order, and then runs the UI code.

## Ownership boundary

- `chess.js` owns legal chess rules and game state.
- `backend/js/engine-adapter.js` wraps chess.js in a stable API used by the UI and bots.
- `backend/js/bot-api.js` provides a read-only position context and validates every proposed UCI move against the legal-move list.
- `backend/js/bots.js` owns Basic, Random, Strategic and Minimax bot decisions.
- `backend/js/block-interpreter.js` owns validation, interpretation, scoring and debug traces for visual programs.
- `backend/js/workshop-adapter.js` compiles the Bare-Bones editor state into the interpreter's program schema.
- `backend/js/simulation.js` owns headless matches and round-robin tournament results.
- `backend/python_sandbox/server.py` owns optional restricted Python execution. Python code is never evaluated in the page.
- The HTML/JavaScript UI owns rendering, input handling, audio, local persistence and mission presentation.

The frontend must not implement a second chess rules engine or bot scoring algorithm.

## Screens

The hash-routed screens are `welcome`, `arena`, `workshop`, `lab`, `tournament` and `curriculum`.

### Arena

The board is rendered from `ChessEngine.board()`. Selecting a square asks `legalMoves({square})` for permitted destinations. The UI uses `ChessBotAPI.validateUci()` before applying a human move and routes bot decisions through the matching bot factory, API validation and the engine. The screen includes match type selection, optional bot-vs-bot controls, promotion selection, move history, status, undo and replay.

### Workshop

- **Assisted:** stores basic settings such as capture preference, centre/development preference and defensive toggles. These settings become a Basic Bot profile.
- **Bare-Bones:** combines draggable strategy chips with a structured rule builder. The rule builder represents conditions (`condition`, `and`, `or`, `not`), IF, THEN, ELSE, REPEAT and priority. `workshop-adapter.js` compiles this editor state; `validateProgram()` rejects unsupported structures before saving.
- **Programmer:** stores Python source and a service endpoint. The six progressive challenges load from `backend/data/python_challenges.json`. `PythonBot` submits the source and position to the optional local/hosted service; the UI handles success and error feedback.

All profiles are stored in browser localStorage and can be loaded back into the editor. Saving a bot does not imply that its optional external service is available.

### Training Lab and Tournament

The Lab uses `Simulation.playMatch()` for repeated games against a selected baseline. It alternates colours and reports the saved bot's wins, draws, losses and average game length. The Tournament uses `Simulation.runRoundRobin()` with two games per pair and renders the returned standings. Results are not recomputed independently in the UI.

### Curriculum

Six mission records are embedded in the application and are aligned to `CURRICULUM.md`. Each record contains objectives, what to do/not do, rationale, activities, a hint, a challenge, an independent repeat, a multi-step demonstration and a short assessment. The demonstrations use the live engine, block interpreter, Python client or simulation API as appropriate. A mission is marked complete only after its practical demonstration and assessment have both been completed.

## Persistence

The `chessBotCreatorSave` localStorage key stores selected mode, assisted settings, Bare-Bones workspace, Python code/endpoint/challenge, saved bot profiles and mission progress. Data remains local to the browser profile. There is no account service, server-side storage or cross-device sync.

## Dependencies and runtime

The app loads chess.js 0.13.4 from cdnjs. If a deployment must work offline, host the same supported chess.js version locally and update the first script tag. Keep `backend/` relative to the HTML file. Programmer Mode additionally requires the separate Docker-backed service; all other modes work without it.

## Visual/accessibility notes

The original visual baseline is retained: 2D Unicode chess pieces, CSS board and mascot animation, sound toggle, responsive flex/grid layouts, focus states and reduced-motion styling where defined. The board squares are buttons with labels. Assisted and Bare-Bones strategy chips support keyboard activation; Workshop mode tabs expose tab semantics and selected state. Demonstration squares are labelled, and animations respect the reduced-motion preference.

No 3D board, custom illustrated character assets, device-specific QA or school-laptop performance benchmark is claimed in this delivery. See `KNOWN_ISSUES.md`.
