# Integrated UI and Runtime Architecture

## Stack

React 18, Vite 5, Tailwind CSS and Framer Motion. The frontend and engine are a client-side application with no backend. Sound is synthesised through Web Audio. Bot descriptors and mission progress are stored in `localStorage`.

## Runtime layers

- `src/engine/game/` owns game rules, match lifecycle, asynchronous and synchronous decision handling, scoring, replay and reset.
- `src/engine/bots/` owns the shared bot contract, strategy engine, components, baselines and version snapshots.
- `src/engine/modes/` contains the engine-level Assisted, Bare-Bones and Programmer adapters.
- `src/engine/simulation/` owns repeated-match evaluation and pairwise comparison, with synchronous methods for ordinary bots and async methods for Worker-backed code bots.
- `src/utils/botFactory.js` converts persisted plain-object bot descriptors into live bots. It is shared by Arena, Training Lab and Leaderboard.
- `src/workers/programmer.worker.js` executes learner-authored source in a dedicated module Worker.
- `src/context/BotStoreContext.jsx` manages saved bot versions and mission progress; `src/utils/storage.js` persists them.

## Screens

- `WelcomeScreen`: entry points to the Arena, Workshop and Missions.
- `GameArena`: creates actual `GameEngine` matches, sends the human move to `playRoundAsync`, displays result and explanations, scores rounds and supports a new match.
- `BotWorkshop`: mode selector plus saved bot list. Assisted uses the engine templates; Bare-Bones creates and validates StrategyBot components; Programmer tests and saves code through the Worker runner.
- `TrainingArena`: calls `Simulator.evaluateBotAsync` and displays rates, move frequencies and prediction accuracy.
- `PerformanceComparison`: calls `ComparisonEngine.compareAsync` to run a round-robin across built-in opponents and persisted bot versions.
- `CurriculumMissions`: renders all six source missions. Challenge and assessment-evidence checklists are separately persisted and reversible.

## Decision flow

The game engine supports `chooseMove(context)` and `chooseDecision(context)`. `Match.playRound()` retains its synchronous behavior. `Match.playRoundAsync()` awaits bot decisions in stable player-seat order and records the same round record, preserving seeded random-stream determinism while allowing a Worker-backed bot to remain compatible with the shared engine. `Simulator.evaluateBotAsync()` and `ComparisonEngine.compareAsync()` use that async path; their synchronous counterparts remain available for consumers that use only synchronous bots.

## Programmer Mode sandbox

1. The React page passes learner source to a dedicated module Worker. The source is never compiled in the main page.
2. The Worker initializes the function once and receives a serialisable snapshot of the decision context plus seeded random values.
3. Page, storage, network and worker-control globals are hidden in the Worker. The parent owns a 300 ms decision timeout and terminates the Worker if the code does not return.
4. Worker output is constrained to a legal move plus optional prediction, explanation and confidence metadata.
5. The same Worker-backed bot adapter is used in live play, training and tournament comparison. Simulation cleans workers up after each match.

The app's CSP restricts connections to the same origin/localhost development sockets and Worker creation to same-origin scripts. `unsafe-eval` is enabled for the worker's dynamic compilation. This is suitable as a browser-side educational sandbox, not a hardened hostile-code execution service: browser Workers do not offer a portable hard memory quota.

## Persistence and versions

Saved bots are JSON descriptors with an id, name, mode, strategy-specific settings/code, version and lineage. Saving another bot with the same name increments its patch version and retains the older descriptor. The Leaderboard can compare all saved descriptors. Mission progress stores challenge completion and assessment-evidence completion under separate keys. Persistence is local to a browser profile.

## Performance choices

The interface uses CSS/SVG move art and Framer Motion rather than WebGL, keeps media requests local, and removes external font loading. Simulation is asynchronous so Worker decisions do not block the UI. Physical classroom-laptop benchmarking is still required.
