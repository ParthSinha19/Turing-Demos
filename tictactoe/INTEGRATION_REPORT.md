# Integration Report

## Executive summary

Agent 1's game/bot engine and Agent 2's React frontend have been integrated
into one project. The Agent 1 engine source is retained under `src/engine/`
and is the authoritative implementation for game state, strategy evaluation,
bot decisions, persistence and simulation. The frontend calls that engine
rather than maintaining a second game implementation.

The integration includes all three bot creation modes, three live match
formats, a saved-bot library, a simulation Arena and a twelve-lesson Years
3–6 curriculum. Automated Node tests pass. A production Vite build and live
browser acceptance test could not be completed in this environment because
npm could not download required dependencies from the npm registry.

## Source packages and inspection

- Agent 1: `game-bot-creator-tictactoe.zip`
- Agent 2: `tictactoe-bot-studio-frontend.zip`
- Agent 2 already contained a copy of Agent 1's engine in `src/engine/`.
- A recursive source comparison found the Agent 2 copy and Agent 1 source to
  be identical. The integrated application keeps that engine source intact
  and includes Agent 1's tests and reference documents.
- The Agent 2 app uses React 18 and Vite 5.

## Architectural decisions

### Engine and frontend boundary

`src/engine/` is the single source of truth. The app uses the engine's match
controller for live games, its bot factories for all three creation modes,
its validator for strategy configs, and its evaluators for batch testing.
This avoids duplicated move legality, win checking or strategy execution.

### Bot persistence

The frontend's duplicate local-storage adapter was removed. `AppContext.jsx`
now creates the engine's `createBotStore` with its `createLocalStorageAdapter`
and uses the engine's configured `game-bot-creator:bot:` key prefix. This
fixes a defect where saved bots were not listed because the frontend filtered
for a different prefix. In-memory storage is used if browser storage is not
available at startup. Curriculum progress uses a separate namespaced key.

### Play and match control

`useMatch.js` now creates an engine match controller from a player map and
advances consecutive bot turns. The Play screen supports:

- Human vs Human
- Human vs Bot
- Bot vs Bot

A run token prevents late asynchronous bot turns from a previous match from
updating a newly started match. The UI renders the controller's board,
winning line, outcome and bot decision trace.

### Bot workshop

All creation modes save through the same engine-backed store:

- Assisted uses the engine's Starter, Defender and Attacker templates.
- Bare-Bones maps a curated set of visible conditions and actions to valid
  engine rule components. Parameterised components that the interface did
  not configure were removed from its selectable list, avoiding invalid
  saved strategies.
- Programmer supports raw JavaScript via an injected sandbox adapter, plus
  the engine's structured strategy API. The current UI is a JavaScript editor;
  it does not provide a dedicated nested rule-tree editor for the structured
  API.

### Sandbox

`src/sandbox/createSandbox.js` creates a separate Blob Worker per validate or
run request. It waits for a ready signal before starting the code budget,
terminates the worker on completion or timeout, and revokes its Blob URL. The
worker disables common network and persistence globals. The application CSP
restricts worker sources and worker connections. This is a browser sandbox
boundary, not an OS-level sandbox; see `KNOWN_ISSUES.md`.

### Arena

The Arena calls the engine's `simulateBatch`, `evaluateAgainstBaselines` and
`compareBotVersions` functions. It provides head-to-head testing, comparisons
against all three built-in baselines, and comparison of two saved bot
versions from the same name/mode series. The UI explicitly describes this as rule-based testing, not
automatic machine-learning training.

### Curriculum

The original five-item progress checklist was replaced by four year groups
(Years 3–6), with three lessons each. Each lesson has a learning objective,
explanation, activity, knowledge check, feedback/hint and an associated
practice route. Two lessons add an interactive board puzzle. Completion is
persisted after the assessment and any lesson puzzle are passed. All lessons
remain accessible without a prerequisite lock.

## Defects corrected

1. Replaced the frontend's incorrect bot-storage prefix handling with the
   engine's storage adapter. Saved bots now appear in the list and can be
   loaded by ID.
2. Restricted Bare-Bones choices to components whose required parameters are
   represented by the current UI. This prevents a selected but unconfigured
   action/condition from failing validation at save time.
3. Replaced the single-purpose match hook with player-map orchestration for
   human/human, human/bot and bot/bot play.
4. Replaced the five-item curriculum checklist with the twelve-lesson Years
   3–6 learning path, assessments and board puzzles.
5. Added head-to-head, baseline and version-comparison views over actual engine
   evaluators.
6. Made Programmer Mode use a new short-lived worker for each test or move;
   a timed-out worker is terminated rather than reused.
7. Added automatic version numbering when the same name and creation mode
   are saved again, plus same-series selection in version comparison.
8. Added a duplicate-snapshot guard so a bot/version cannot be compared with
   itself.
9. Expanded game-engine win detection coverage to all eight standard lines.

## Files added or substantially changed

- `src/store/AppContext.jsx`
- `src/store/versioning.js`
- `src/sandbox/createSandbox.js`
- `src/curriculum/years3to6.js`
- `src/screens/Missions.jsx`
- `src/screens/Play.jsx`
- `src/screens/Comparison.jsx`
- `src/hooks/useMatch.js`
- `src/App.jsx`
- `src/screens/Workshop.jsx`
- `src/screens/Welcome.jsx`
- `src/screens/workshop/BareBonesMode.jsx`
- `src/screens/workshop/ProgrammerMode.jsx`
- `src/components/Mascot.jsx`
- `src/styles/curriculum.css`
- updates to shared styles, `index.html`, package scripts and tests

## Verification status

- Automated Node test suite: **30 passed, 0 failed**.
- JavaScript/JSX syntax parse: **34 modules parsed, 0 syntax errors**.
- Relative import scan: **0 unresolved local imports**.
- Browser production build: **not verified**. npm dependency installation
  encountered `EAI_AGAIN` errors resolving `registry.npmjs.org`; Vite was
  consequently absent when `npm run build` was attempted.
- Live browser, responsive-device and school-laptop testing: **not performed**
  in this environment.

The exact automated test cases and limitations are listed in
`TEST_REPORT.md` and `KNOWN_ISSUES.md`.
