# Test Report

## Summary

**Automated suite: 30 passed, 0 failed.**

The test suite uses Node's built-in test runner and exercises the Agent 1
engine, integration fixes, match modes, curriculum data and the sandbox worker
adapter. The checks ran under Node.js v22.16.0.

## Automated test results

| Area | Coverage | Result |
|---|---|---:|
| Game state | Empty board, legal moves, occupied/out-of-range moves, immutable updates | Pass |
| Win detection | All 3 rows, 3 columns and 2 diagonals | Pass |
| Game outcome | Draw detection, post-game move rejection, configurable symbols/win length | Pass |
| Match controller | Human-v-human, human-turn enforcement, history export and replay | Pass |
| Bot strategies | Immediate win, block, forks, conditions, variables and validation | Pass |
| Creation modes | Assisted, Bare-Bones and Programmer decisions return legal moves | Pass |
| Baselines | Random/tactical/perfect bots return legal moves; perfect baseline test | Pass |
| Storage | Save, list and load use the engine's configured localStorage prefix | Pass |
| Versioning | Re-saving the same bot name in the same mode increments its version | Pass |
| Curriculum | Four year groups, twelve lessons, assessment keys and puzzle winning/blocking moves | Pass |
| Simulation | Batch statistics, baseline benchmark and version comparison | Pass |
| Match orchestration | Human-vs-bot turn handoff and bot-vs-bot completion | Pass |
| Programmer sandbox | Validate, return a legal move, terminate infinite loop and recover with a fresh worker | Pass |

## Test inventory

The 30 test cases are distributed as follows:

- `test/bots.test.js`: 12 tests
- `test/game.test.js`: 8 tests
- `test/integration.test.js`: 6 tests
- `test/match-modes.test.js`: 3 tests
- `test/sandbox.test.js`: 1 test

Run them with:

```bash
npm test
```

## Static checks

| Check | Result |
|---|---|
| TypeScript parser transpilation of JS/JSX source | 34 modules parsed; 0 syntax errors |
| Relative import path scan | 0 unresolved local imports |
| Engine source comparison | Agent 1 and Agent 2 engine trees were identical before integration |

These static checks catch syntax and missing relative import paths. They do not
replace a Vite bundle or a browser runtime test.

## Build and browser validation

| Check | Result | Notes |
|---|---|---|
| `npm ci` | Blocked | npm registry requests failed with `EAI_AGAIN` while resolving `registry.npmjs.org` |
| `npm run build` | Blocked | Attempted after the UI refresh; the shell returned `vite: not found` because dependencies are not installed |
| `npm run dev` and browser workflow | Not run | React/Vite dependencies were unavailable in the environment |
| Mobile/tablet/desktop responsive check | Not run | Requires a browser runtime |
| School laptop performance check | Not run | No target hardware/browser was available |
| Deployed CSP/Worker check | Not run | The host must send the configured headers and be tested in a real browser |

## Acceptance coverage and limits

The game engine, bot logic, all eight winning patterns, storage adapter,
simulation evaluators, curriculum data and worker timeout behaviour are
covered by automated tests. Human-vs-human controller replay, human-vs-bot
turn-taking and bot-vs-bot completion are covered at the controller/hook
logic layer. The actual React pages and their interactive controls could not
be exercised in a browser in this environment. Production acceptance should
therefore include `npm ci`, `npm run build`, and a manual browser pass over
all five navigation destinations before deployment.

## UI refresh static verification

The visual refresh was applied to the existing React components and CSS rather
than replacing the game or curriculum logic. The following checks were run
against the refreshed source:

| Check | Result |
|---|---|
| JavaScript/JSX syntax parse using TypeScript transpilation | 34 source files parsed; 0 syntax errors |
| Engine and integration regression suite after UI changes | 30 passed; 0 failed |
| Browser render and responsive visual inspection | Not run; Vite/React dependencies are not installed in this environment |

The visual updates include the app header/navigation, new home screen,
workshop mode selector and rule builder, match-stage framing, Arena surfaces,
curriculum surfaces, board styling, mascot palette, confetti and shared
form/button styles.
