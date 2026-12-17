> **Archive note:** This is the original agent handover/architecture from the input packages. The current integrated implementation and release status are documented in the root `INTEGRATION_REPORT.md`, `TEST_REPORT.md`, `KNOWN_ISSUES.md` and `docs/UI_ARCHITECTURE.md`.

# Agent 1 Handover

## Delivery summary

This is a new, standalone Rock-Paper-Scissors game engine and bot-building system. It is intentionally independent of the existing Game Bot Creator project and contains no frontend implementation or visual styling.

## Included deliverables

- `src/game/`: game rules, match lifecycle, human player adapter and replay.
- `src/bots/`: shared bot contract, strategy engine, component registry, baseline bots, bot registry and version snapshots.
- `src/modes/`: Assisted, Bare-Bones and Programmer mode adapters.
- `src/simulation/`: repeated match simulator, bot evaluator and pairwise comparison engine.
- `curriculum/curriculum.json`: structured frontend-ready data for six progressive missions.
- `CURRICULUM.md`: full written curriculum.
- `GAME_DESIGN.md`: game architecture and design decisions.
- `BOT_API.md`: integration API and examples.
- `COMPONENT_REFERENCE.md`: component definitions and configuration.
- `tests/`: automated tests using Node's built-in test runner.
- `examples/run-championship.js`: executable bot championship example.

## Runtime and test status

- Runtime: Node.js 20 or later.
- Module format: native JavaScript ES modules.
- Runtime dependencies: none.
- Test command: `npm test`.
- Validation: all 13 tests pass in the delivery environment.

## Quick start

```bash
npm test
npm run example
```

```js
import {
  GameEngine,
  createAssistedBot,
  createRandomBot
} from './src/index.js';

const engine = new GameEngine();
const match = engine.createMatch({
  players: [
    createAssistedBot({ id: 'student', template: 'frequencyScout' }),
    createRandomBot()
  ],
  bestOf: 5,
  seed: 42
});

console.log(match.playToCompletion());
```

## Integration notes for the frontend agent

1. Treat this folder as the game engine package. The frontend should import from `src/index.js` or the package export paths.
2. Use `GameEngine.createMatch()` to create game sessions. For human turns, submit `{ playerA: 'rock' }`, `{ playerB: 'paper' }` or both moves to `match.playRound()`. Use `bestOf` for first-to-majority matches or `rounds` for fixed-length matches.
3. Use `createAssistedBot()` for guided templates, `BareBonesWorkspace` for component assembly and `createProgrammerBot()` for a function that has already been safely executed in an isolated runtime.
4. Use `getComponentReference()` to populate the built-in component library. `ComponentRegistry` lets an integration add reusable custom components. The built-in component types and settings are documented in `COMPONENT_REFERENCE.md`.
5. Use `Simulator.evaluateBot()` for opponent-by-opponent reports and `ComparisonEngine.compare()` for tournament standings.
6. Load `curriculum/curriculum.json` for the six mission definitions. The Markdown curriculum is the educator-facing full reference.
7. Persist component bot configurations using `workspace.exportConfig()` or equivalent JSON storage. `BotVersionStore` is an in-memory example, not a database. It can restore component bots and produce factories for tournament comparison.
8. Preserve the `chooseDecision(context)` contract when adding new bot types. Keep current opponent choices out of the decision context.

## Important implementation boundaries

- Programmer Mode accepts a JavaScript function, not arbitrary source text. The package deliberately does not use `eval` or `new Function`. Free-form learner code must be sandboxed by the consuming application with a timeout and resource limits.
- The version snapshot store serialises component configurations only. It cannot serialise JavaScript function bodies.
- The included pattern component is a deliberately simple repeated-sequence heuristic. It should be presented as an introductory pattern finder, not advanced statistical learning.
- Randomness is seeded inside the match. Custom bots that call `Math.random()` directly will not be fully reproducible.
- The current curriculum data is complete for the six requested missions; the frontend can reveal challenge hints and feedback progressively.

## Suggested next integration steps

- Build a frontend adapter that owns match state and submits human moves to `Match.playRound()`.
- Add persistent storage for bot configurations, version records and match history.
- Add visual move-history timelines, frequency charts and prediction logs in the frontend.
- Put any learner-authored code execution in an isolated Worker or backend sandbox before adapting its decisions to `ProgrammerBot`.
- Add end-to-end browser tests once the frontend is built.
