# Tic-Tac-Toe Bot Studio

A browser-based Tic-Tac-Toe bot creator for UK Years 3–6. Children can build a
strategy in Assisted or Bare-Bones mode, write JavaScript in Programmer Mode,
play bots in three match formats, and compare strategy results in the Arena.
The learning path includes twelve lessons, assessments and interactive board
puzzles.

## Requirements

- Node.js 18 or newer
- npm 9 or newer
- A modern browser with ES modules, Web Workers, Blob URLs and `localStorage`
  enabled

## Install and run

```bash
npm ci
npm run dev
```

Vite prints the local development URL, normally `http://localhost:5173`.

Run the automated checks:

```bash
npm test
```

Create a production build:

```bash
npm run build
npm run preview
```

The production output is written to `dist/`. The included `public/_headers`
file contains example security headers for static hosting providers that
support the `_headers` convention. Verify the equivalent response headers on
your chosen host; the file is not applied automatically by every provider.

## Main features

### Bot Workshop

- **Assisted:** select a Starter, Defender or Attacker strategy template, name
  the bot and save it.
- **Bare-Bones:** add condition/action rules, reorder them and save the bot.
  The visual editor exposes a curated set of non-parameterised components so
  each visible option can be saved as a valid strategy.
- **Programmer:** edit JavaScript, run a test move and save the bot. The code
  must return an integer square from `observation.legalMoves`, or an object
  containing `move` and optional explanation fields.

Example Programmer Mode program:

```js
if (observation.legalMoves.includes(4)) {
  return { move: 4, explanation: 'Take the centre.' };
}
return { move: observation.legalMoves[0] };
```

### Play

Choose Human vs Human, Human vs Bot or Bot vs Bot. Saved bots and three
built-in baseline opponents are available. Bot decision explanations and rule
traces can be shown during a match.

### Training & Simulation Arena

- Run head-to-head batches between two saved or built-in bots.
- Benchmark a saved bot against the random, tactical and perfect baselines.
- Compare two saved bot versions using the engine's version-comparison
  evaluator. Saving another bot with the same name and creation mode assigns
  the next version number.

The Arena runs repeatable rule-based simulations. It does not train a
machine-learning model automatically; improvement comes from changing a
strategy and testing it again.

### Years 3–6 curriculum

There are twelve lessons, with three lessons per year group. The course covers
board representation, instruction order, winning and blocking, conditions,
rule priority, logical combinations, variables, fair experiments, legal-move
programming, debugging and evaluation. Each lesson includes an objective,
explanation, activity and knowledge check. Two lessons also contain an
interactive board puzzle.

## Data and privacy

Saved bots are stored in the current browser's `localStorage`, using Agent 1's
`createBotStore` and `createLocalStorageAdapter`. Curriculum progress is stored
separately. If browser storage is unavailable at startup, the bot library uses
in-memory storage for that session. There is no account system, server-side
storage or cross-device synchronisation.

Programmer Mode executes source in a dedicated Web Worker rather than in the
React page. The worker is terminated after each request and has a strict
execution timeout. The page's Content Security Policy and worker restrictions
are defence in depth, not an OS-level security boundary. See
[`UI_ARCHITECTURE.md`](./UI_ARCHITECTURE.md) and
[`KNOWN_ISSUES.md`](./KNOWN_ISSUES.md) before deploying with untrusted code.

## Project layout

- `src/engine/` — Agent 1's game, bot, strategy, evaluation and storage engine.
- `src/screens/` — game, workshop, arena and curriculum screens.
- `src/curriculum/` — Years 3–6 learning content.
- `src/sandbox/` — isolated Programmer Mode execution adapter.
- `src/store/` — app state and version-numbering helpers.
- `test/` — engine, integration, match-mode, curriculum and sandbox tests.
- `docs/engine-reference/` — Agent 1's API, component and design references.

## Reports and reference documents

- [`INTEGRATION_REPORT.md`](./INTEGRATION_REPORT.md)
- [`TEST_REPORT.md`](./TEST_REPORT.md)
- [`KNOWN_ISSUES.md`](./KNOWN_ISSUES.md)
- [`UI_ARCHITECTURE.md`](./UI_ARCHITECTURE.md)
- [`UI_REFRESH_NOTES.md`](./UI_REFRESH_NOTES.md)
- [`docs/engine-reference/BOT_API.md`](./docs/engine-reference/BOT_API.md)
- [`docs/engine-reference/COMPONENT_REFERENCE.md`](./docs/engine-reference/COMPONENT_REFERENCE.md)
- [`docs/engine-reference/GAME_DESIGN.md`](./docs/engine-reference/GAME_DESIGN.md)

## License

See [`LICENSE`](./LICENSE). The integrated project retains Agent 1's supplied
license file.

## Visual design refresh

The interface uses a brighter, calmer visual system designed for UK Years 3–6:

- Warm ivory and pale-mint page surfaces replace the dark purple background.
- Deep teal is used for navigation and primary actions, with coral and blue
  reserved for X/O game marks and soft gold for highlights.
- The home screen introduces a clear first action, a visual game-board preview
  and three activity cards for building, playing and experimenting.
- Workshop modes, game controls, the Arena, curriculum cards and Byte share
  the same rounded card, form and feedback styles.
- Layouts adapt for small screens, focus states are visible and reduced-motion
  preferences are respected.

The refresh changes presentation and navigation labels only; it continues to
use the existing React screens, engine APIs, curriculum data, local storage and
worker sandbox.
