# BOT_API.md

## 1. Shared bot contract

All bots used by the Tic-Tac-Toe match controller implement:

```ts
interface BotDecision {
  move: number;                 // a legal index from observation.legalMoves
  ruleId?: string | null;
  explanation?: string;
  trace?: Array<Record<string, unknown>>;
}

interface Bot {
  id: string;
  name: string;
  version: number;
  mode: 'assisted' | 'bare-bones' | 'programmer' | 'baseline';
  chooseMove(
    observation: BotObservation,
    context: BotContext
  ): BotDecision | number | Promise<BotDecision | number>;
}
```

The runtime accepts synchronous and asynchronous `chooseMove` implementations. It accepts either a numeric move index or a decision object. The match controller rejects a returned move that is not a legal integer index.

### Context passed by the match controller

```js
{
  rng,        // seeded random function for reproducible choices
  seed,
  matchId,
  player,
  opponent,
  turn
}
```

Bots should use `context.rng()` rather than `Math.random()` whenever random behaviour needs to be repeatable in simulations.

## 2. Three creation modes

### Assisted Mode

```js
import { createAssistedBot, getAssistedSuggestions, getAssistedChallenge } from './src/index.js';

const bot = createAssistedBot({
  id: 'comet-v1',
  name: 'Comet',
  version: 1,
  template: 'starter', // starter | defender | attacker
});

const suggestions = getAssistedSuggestions(observation);
const challenge = getAssistedChallenge(0);
```

Assisted templates are prebuilt rule sets. The UI can show them as editable steps. `checkAssistedChallenge(bot, challengeId)` checks whether the bot includes the challenge condition and action.

Templates:

- `starter`: win, block, take centre, then take a corner.
- `defender`: win, block, reduce fork risk, then choose a safer square.
- `attacker`: win, block, claim an open centre/corner and use the opposite-corner tactic.

### Bare-Bones Mode

```js
import { createBareBonesBot } from './src/index.js';

const bot = createBareBonesBot({
  id: 'blank-01',
  name: 'My First Bot',
  version: 1,
  rules: [],
  fallback: { type: 'select-random-move' },
});

// Add a rule after a child builds it in the workspace.
bot.rules.push({
  id: 'block-first',
  name: 'Block the opponent',
  priority: 80,
  when: { type: 'opponent-has-winning-move' },
  action: { type: 'select-blocking-move' },
});
```

An empty rule list is valid. The fallback makes the bot playable before the child has added any rules. Bare-Bones Mode intentionally does not auto-insert suggestions.

### Programmer Mode — structured logic

```js
import { createProgrammerBot } from './src/index.js';

const bot = createProgrammerBot({
  id: 'logic-01',
  name: 'Logic Bot',
  variables: { aggression: 0.7 },
  parameters: { preferCentre: true },
  rules: [{
    id: 'smart-start',
    name: 'Use the centre when possible',
    priority: 50,
    when: {
      type: 'all',
      conditions: [
        { type: 'variable', name: 'aggression', operator: 'gte', value: 0.5 },
        { type: 'center-available' },
      ],
    },
    action: { type: 'select-center' },
  }],
  fallback: { type: 'select-safest-move' },
});
```

Programmer Mode also supports nested `all`, `any` and `not` conditions; numeric comparison operators; named variables; parameters; and `sequence` actions. The maximum structured rule count is 100 and maximum nesting depth is 8.

### Programmer Mode — optional JavaScript source

The package deliberately does **not** execute student source in the main application context and does not call `eval` or `new Function`. Raw source must be passed to a host-provided sandbox adapter:

```js
const sandbox = {
  validate: async (source) => { /* syntax + policy validation in sandbox */ },
  run: async (source, observation, safeContext) => {
    /* execute in an isolated runtime and return { move, explanation } */
  },
};

const bot = createProgrammerBot({
  id: 'js-bot-01',
  name: 'JavaScript Bot',
  source: `
    if (observation.legalMoves.includes(4)) {
      return { move: 4, explanation: 'The centre is open.' };
    }
    return { move: observation.legalMoves[0] };
  `,
  sandbox,
});
```

The sandbox receives the observation and a deliberately reduced context containing legal moves, marks, move number, settings, parameters, variables, seed/turn metadata and a 150 ms runtime budget. It does not receive the match controller or mutable game state. Both `validate` and `run` are required when creating a source-backed bot.

**Security requirement:** student-authored JavaScript is untrusted input. Agent 2 must provide an isolated execution environment with a strict timeout and memory/runtime limit, and must not use the main window, the Node process, or an unrestricted `eval` path. A worker or server-side sandbox is preferable; additionally disable network access, dynamic imports and access to app storage where the platform permits. The package validates the returned move but cannot make an unsafe host runtime safe.

`validateProgrammerSource(source, sandbox)` delegates syntax and policy validation to the sandbox's `validate` method. It intentionally reports a missing validator as invalid rather than pretending source is safe.

## 3. Rule schema

```js
{
  id: 'block-threat',
  name: 'Block the opponent',
  priority: 90,
  when: { type: 'opponent-has-winning-move' },
  action: { type: 'select-blocking-move' }
}
```

Rules are sorted by descending priority. Ties retain the original insertion order. The first rule whose condition matches and whose action produces a legal move wins. If none succeeds, the fallback action is run.

`chooseMove()` returns a trace showing each evaluated rule, whether it matched and its explanation. The selected rule id and explanation are stored in match history.

## 4. Bot configuration and save/load

```js
import {
  serializeBot, deserializeBot,
  createBotStore, createMemoryStorageAdapter,
} from './src/index.js';

const json = serializeBot(bot, { pretty: true });
const restored = deserializeBot(json);

const store = createBotStore(createMemoryStorageAdapter());
await store.save(bot);
const savedBot = await store.load(bot.id);
const library = await store.list();
```

For browser persistence, wrap `window.localStorage` using `createLocalStorageAdapter(window.localStorage)`. The core package does not read browser globals by itself. A custom adapter can save to IndexedDB or an application API by implementing asynchronous `get`, `set`, `remove` and `keys` methods.

Raw JavaScript bot configs store their source, but loading one requires the same sandbox adapter:

```js
const restored = deserializeBot(savedConfig, { sandbox });
```

## 5. Baseline opponents

```js
import { createBaselineBots } from './src/index.js';
const [randomBot, tacticalBot, perfectPlayBot] = createBaselineBots();
```

Individual constructors are also exported: `createRandomBot`, `createTacticalBot`, `createUnbeatableBot`.

## 6. Evaluation APIs

```js
import {
  simulateBatch,
  evaluateAgainstBaselines,
  compareBotVersions,
} from './src/index.js';

const headToHead = await simulateBatch({
  botA: botV2,
  botB: tacticalBot,
  games: 100,
  swapSides: true,
  seed: 42,
  includeMatches: true,
});

const benchmark = await evaluateAgainstBaselines(botV2, [randomBot, tacticalBot, perfectPlayBot], {
  gamesPerBaseline: 100,
  seed: 42,
});

const versions = await compareBotVersions([botV1, botV2, botV3], {
  gamesPerPair: 50,
  seed: 42,
});
```

Batch evaluation alternates X/O positions when `swapSides` is true and uses deterministic match seeds. Each bot's result includes wins, losses, draws, games, win rate, draw rate and points (3 per win, 1 per draw).

## 7. Main exports

| API | Purpose |
|---|---|
| `createGameState(settings)` | Create an initial engine state |
| `getLegalMoves(state)` | Return legal board indices |
| `applyMove(state, index, options)` | Apply a validated immutable move |
| `getObservation(state, player)` | Build a player-relative bot observation |
| `createMatchController(options)` | Manage live human/bot turns and replay |
| `createRuleBot(options)` | Create a rule-composed bot |
| `createBareBonesBot(options)` | Create an empty/editable Bare-Bones bot |
| `createAssistedBot(options)` | Create an Assisted template bot |
| `createProgrammerBot(options)` | Create structured or sandboxed-source Programmer bot |
| `validateStrategy(strategy)` | Validate a structured strategy |
| `getComponentCatalog()` | Return UI-ready condition/action metadata |
| `serializeBot(bot)` / `deserializeBot(config)` | Export/import bots |
| `createBotStore(adapter)` | Save/load/list bot configurations |
| `createBaselineBots()` | Get the three baseline opponents |
| `simulateBatch(options)` | Run reproducible head-to-head matches |
| `evaluateAgainstBaselines(bot, baselines, options)` | Benchmark one bot against multiple baselines |
| `compareBotVersions(versions, options)` | Run round-robin version comparisons |
