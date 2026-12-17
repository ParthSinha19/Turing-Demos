> **Archive note:** This is the original agent handover/architecture from the input packages. The current integrated implementation and release status are documented in the root `INTEGRATION_REPORT.md`, `TEST_REPORT.md`, `KNOWN_ISSUES.md` and `docs/UI_ARCHITECTURE.md`.

# UI Architecture — RPS Bot Creator Studio (Agent 2)

## Stack

React 18 + Vite 5 + Tailwind CSS + Framer Motion. No backend. Sound is
synthesized via WebAudio (no external audio assets). State is local
React state + Context, persisted to `localStorage`.

## Engine integration

Agent 1's engine shipped as a standalone, frontend-free package with no
runtime dependencies. It has been copied verbatim into `src/engine/`
(unmodified) and `curriculum/curriculum.json` into `src/data/curriculum.json`.
Nothing in `src/engine/` was edited — all integration happens in
`src/utils/botFactory.js`, which is the single place that turns a saved
bot *descriptor* (plain JSON) into a live bot object the engine understands
(`createAssistedBot`, `new StrategyBot(...)`, or a sandboxed `chooseMove`
function for Programmer Mode).

Folders:
- `src/engine/` — Agent 1's engine, untouched.
- `src/data/curriculum.json` — Agent 1's curriculum data, untouched.
- `src/utils/botFactory.js` — descriptor → live bot adapter, baseline bot registry.
- `src/utils/storage.js` — localStorage persistence (saved bots, mission progress).
- `src/context/BotStoreContext.jsx` — React Context exposing saved bots + mission
  progress to every screen.
- `src/hooks/useSound.js` — WebAudio sound-effect synth + mute toggle.
- `src/components/` — all screens and UI pieces (see below).

## Screens (`src/App.jsx` is a simple state-based router — no router library)

- `WelcomeScreen.jsx` — mascot intro + entry points.
- `GameArena.jsx` — human-vs-bot match UI. Owns a live `engine.createMatch()`
  instance directly; `playRound()` is called synchronously on move selection,
  wrapped in a short animated "reveal" delay for game feel.
- `BotWorkshop.jsx` — mode switcher wrapping:
  - `workshop/AssistedMode.jsx` — strategy template cards → `createAssistedBot`.
  - `workshop/BareBonesMode.jsx` — component palette built from
    `getComponentReference()`; each component's `config` is edited as JSON
    with sensible per-type defaults; "Test Build" constructs a real
    `StrategyBot` and runs one `chooseDecision()` call against a sample
    context before saving, so invalid configs are caught immediately.
  - `workshop/ProgrammerMode.jsx` — code editor (plain textarea, monospace) +
    sandboxed test runner. See **Programmer Mode sandboxing** below.
- `TrainingArena.jsx` — runs `Simulator.evaluateBot()` against chosen baseline
  opponents and renders win/loss/draw rates, a move-frequency bar chart per
  opponent, and prediction accuracy (when the bot exposes predictions).
- `PerformanceComparison.jsx` — runs `ComparisonEngine.compare()` as a
  round-robin tournament across any mix of saved bots and baseline bots;
  renders a sorted standings table.
- `CurriculumMissions.jsx` — renders all six missions from
  `curriculum.json` (vocabulary, challenges, hints) with checkable
  challenge progress persisted per mission.

## Bot persistence model

Saved bots are stored as plain, serializable descriptors — never live
engine objects — in `localStorage` under `rps_saved_bots_v1`:

```js
{ id, name, mode: 'assisted' | 'barebones' | 'programmer',
  template?, components?, code?, version, createdAt }
```

`buildLiveBot(descriptor)` (in `botFactory.js`) is called fresh every time a
descriptor needs to play — in the Arena, Training Lab, or Leaderboard — so
there is exactly one code path that turns saved data into a runnable bot.

## Programmer Mode sandboxing — known boundary

Agent 1's `Match.playRound()` calls `chooseDecision`/`chooseMove`
**synchronously**, and the engine's own docs are explicit that free-form
learner code must be sandboxed by the frontend (ideally an isolated Worker
with a timeout). A true Worker sandbox communicates asynchronously, which
would require restructuring the engine's match loop to be async — out of
scope for this UI pass.

What's implemented instead (`src/utils/botFactory.js`,
`compileProgrammerFunction`):

1. A static denylist scan rejects code mentioning `fetch`, `window`,
   `document`, `localStorage`, `eval`, `Worker`, `import`, `while(true)`,
   and similar.
2. The function body runs via `new Function('context', code)` — no access
   to outer closures beyond globals.
3. Every call is wall-clock-timed (`performance.now()`) and raises a
   friendly error if it exceeds 50ms (this cannot interrupt a genuine
   infinite loop mid-execution, since JS is single-threaded, but it does
   catch it on the *next* call and surfaces a clear message rather than
   silently hanging the UI).

**This is adequate for a classroom tool running entirely client-side with
no backend or credentials to protect, but it is not a hardened security
boundary.** The recommended upgrade — matching Agent 1's own suggested next
steps — is to move match simulation itself into a Worker (so the whole
loop can be async) and use `Atomics.wait` with a `SharedArrayBuffer` for a
true synchronous-from-the-engine's-perspective timeout. Flagging this
explicitly rather than presenting the current sandbox as fully secure.

## Visual design notes

- No 3D engine (three.js, etc.) is used. "3D-inspired" move objects
  (`MoveIcon.jsx`) are lit, shadowed radial-gradient discs with CSS
  transforms and hover/selection states — chosen over a WebGL dependency
  to keep the bundle small and performance solid on typical school
  laptops, per the brief's own requirement.
- The mascot (`Mascot.jsx`) is inline SVG with mood states (happy, excited,
  thinking, sad) and a floaty idle animation — no external image assets.
- Win/lose/draw feedback (`ResultBanner.jsx`) uses Framer Motion + Tailwind
  keyframes (confetti, shake, pop-in) rather than a particle/animation
  library, again for bundle size and laptop performance.
- Sound effects are tiny WebAudio oscillator "beeps" defined in
  `useSound.js` rather than audio files — zero asset loading, instant,
  and trivially mutable (see the mute toggle in the nav bar).

## What was NOT built (and why)

- No backend/accounts — all state is per-browser `localStorage`, matching
  the brief's "typical school laptops" / self-contained frontend scope.
  Multi-device sync would need a backend, which wasn't requested.
- No true 3D rendering — see above.
- Programmer Mode sandbox hardening (Worker + Atomics) — flagged above as
  the clear next step rather than silently shipped as "done."

## Build & run

```bash
npm install
npm run dev      # local dev server
npm run build    # production build → dist/
npm run preview  # preview the production build
```
