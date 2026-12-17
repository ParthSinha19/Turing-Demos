# Rock · Paper · Scissors — Bot Creator Studio

An integrated React application and JavaScript game engine for UK Key Stage 2 pupils (Years 3–6). Children can play Rock–Paper–Scissors, create bots in three modes, test strategies against built-in opponents, compare saved bot versions and work through six curriculum missions.

## Requirements

- Node.js 20 or later
- npm 10 or later (npm 9 should also work with this lockfile)
- A modern browser with JavaScript modules and Web Worker support

## Setup and run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:5173`). The app is client-side only; bot data and mission progress are saved in the current browser's `localStorage`.

## Production build

```bash
npm run build
npm run preview
```

The production bundle is written to `dist/`. The Vite base is relative (`./`) so built assets and the module Worker can be served from a sub-path as well as a domain root.

## Tests

```bash
npm test
npm run test:engine
npm run test:sandbox
npm run test:curriculum
```

The Node test suite checks the game rules and lifecycle, all bot interfaces and strategies, async matches, simulation and version comparison, the Programmer Mode Worker runner (through a Node Worker adapter), and the structure of all six curriculum missions. A browser Worker harness is available at `tests/browser/worker-sandbox.html`; serve the project from localhost and open that file to check the native browser Worker implementation.

## Look and feel

The interface uses a bright toy-box theme, a 3D helper bot called **Fizz** (rename it in `src/config/brand.js`) and Three.js scenes. See [UI overhaul](docs/UI_OVERHAUL.md). Use the sparkle/moon button in the header for Calm mode (less movement).

## App areas

- **Game Arena (Play):** human-versus-bot matches, scoring, round history, explanations and replay through a new match.
- **Bot Workshop:**
  - **Assisted:** choose a ready-made strategy template.
  - **Bare-Bones:** add, configure, reorder by priority/weight, test and save strategy components. An empty component set uses the random fallback.
  - **Programmer:** write a `chooseMove(context)` function body and execute it in a dedicated Worker with a hard decision timeout.
- **Training Lab:** repeated simulations, win/loss/draw rates, move frequencies and prediction accuracy.
- **Leaderboard (Champions):** pairwise comparison of selected built-in bots and saved bot versions.
- **Missions:** six KS2 missions with objectives, key vocabulary, practical tasks, challenges, hints, success criteria, assessment evidence, feedback, extensions and Year 3–6 adaptations.

## Bot versions and persistence

Saved bot descriptors are stored locally in `localStorage`. Saving another bot under the same name creates the next patch version (for example, `1.0.0`, `1.0.1`) and preserves the earlier descriptor. Select multiple saved versions in the Leaderboard to compare them. Data does not sync between devices or browsers.

## Programmer Mode safety model

Learner code executes in a separate Web Worker, not in the React page. The worker hides page, storage, networking and worker-control globals, and the parent terminates it if a decision exceeds 300 ms. Code is limited to 12,000 characters and must return `rock`, `paper`, `scissors`, or a decision object with a legal `move`. The app Content Security Policy blocks external connections and restricts worker creation to same-origin scripts.

This is a browser-side classroom sandbox, not a hardened hostile-code execution service. Web Workers do not provide a portable hard memory quota, and the app's CSP includes `unsafe-eval` for dynamic compilation inside the worker. Do not use this design to run code from untrusted users on a server or in a privileged application context.

## Architecture

- `src/engine/` — the integrated game, bot, mode and simulation engine.
- `src/workers/programmer.worker.js` — isolated learner-code decision runtime.
- `src/utils/botFactory.js` — saved descriptor to live bot adapter.
- `src/components/` — React screens and workshop modes.
- `src/context/` and `src/utils/storage.js` — browser persistence and progression state.
- `src/data/curriculum.json` — the Agent 1 six-mission curriculum source.
- `tests/` — engine, Worker, and curriculum regression tests.
- `docs/` — Agent handovers and API/design references.

## Documentation

- [UI overhaul](docs/UI_OVERHAUL.md)
- [Integration report](INTEGRATION_REPORT.md)
- [Test report](TEST_REPORT.md)
- [Known issues](KNOWN_ISSUES.md)
- [Game design](docs/GAME_DESIGN.md)
- [Bot API](docs/BOT_API.md)
- [Component reference](docs/COMPONENT_REFERENCE.md)
- [Curriculum](docs/CURRICULUM.md)
- [UI architecture](docs/UI_ARCHITECTURE.md)

## Typical classroom workflow

1. Start with Mission 1 and play a few matches in the Game Arena.
2. Build a first bot in Assisted Mode; then use Bare-Bones or Programmer Mode to experiment.
3. Play the bot in the Arena and review its explanations.
4. Use the Training Lab to collect evidence against several baseline opponents.
5. Save a revised bot under the same name to create a new version, then compare versions in the Leaderboard.
6. Record the mission challenge and assessment evidence checklists as the learner completes the work.
