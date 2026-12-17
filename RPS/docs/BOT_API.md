# Bot API

## Install and import

This is an ES module package targeting Node.js 20 or later. It has no runtime dependencies.

```js
import {
  GameEngine,
  StrategyBot,
  createRandomBot,
  createAssistedBot,
  createBareBonesWorkspace,
  createProgrammerBot,
  ComponentRegistry
} from 'rps-bot-creator-engine';
```

## Decision context

Every bot receives a context object for the current decision:

| Field | Type | Description |
|---|---|---|
| `matchId` | string | Current match ID. |
| `round` | number | One-based current round number. |
| `bestOf` | number | Configured maximum rounds. |
| `ownHistory` | move[] | This bot's earlier moves. |
| `opponentHistory` | move[] | Opponent's earlier moves. |
| `history` | round[] | Completed round records. |
| `ownStats` | object | Current wins, losses and draws for this bot. |
| `opponentStats` | object | Current wins, losses and draws for the opponent. |
| `playerId` | string | This bot's player ID. |
| `opponentId` | string | Opponent's player ID. |
| `random` | function | Seeded random number source returning a number in `[0, 1)`. |

Only completed rounds are included in history. The current opponent move is not available.

## Implementing a custom bot

The smallest valid bot:

```js
const alwaysRock = {
  id: 'always-rock',
  name: 'Always Rock',
  chooseMove() {
    return 'rock';
  }
};
```

A bot that also exposes a prediction:

```js
const paperPredictor = {
  id: 'paper-predictor',
  name: 'Paper Predictor',
  chooseDecision(context) {
    const lastMove = context.opponentHistory.at(-1);
    if (lastMove === 'rock') {
      return {
        move: 'paper',
        predictedOpponentMove: 'rock',
        explanation: 'The opponent just played Rock.'
      };
    }
    return { move: 'rock' };
  }
};
```

Valid move strings are exactly `rock`, `paper` and `scissors`.

## Create a component bot

```js
const bot = new StrategyBot({
  id: 'frequency-and-history',
  name: 'History Scout',
  version: '1.1.0',
  components: [
    {
      id: 'recent-frequency',
      type: 'frequency',
      config: { windowSize: 10 },
      priority: 2,
      weight: 1.5,
      enabled: true
    },
    {
      id: 'last-move',
      type: 'history-counter',
      priority: 1,
      weight: 1,
      enabled: true
    }
  ]
});
```


## Extend the component library

The built-in component library can be copied into a `ComponentRegistry` and extended with reusable components. A component implementation provides `recommend(context, config)` and returns either `null` or a recommendation containing a valid `move` and optional `confidence`, `predictedOpponentMove` and `explanation` fields.

```js
const componentRegistry = new ComponentRegistry();
componentRegistry.register('always-paper', {
  label: 'Always Paper',
  description: 'A simple custom strategy component.',
  recommend() {
    return { move: 'paper', confidence: 1 };
  }
});

const bot = new StrategyBot({
  id: 'extended-bot',
  components: [{ type: 'always-paper', priority: 1, weight: 1 }],
  componentRegistry
});
```

The registry allows future games or projects to add components without editing the built-in component definitions. Components should document which context fields they require.

## Assisted Mode

```js
const bot = createAssistedBot({
  id: 'learner-bot',
  template: 'frequencyScout',
  version: '1.0.0'
});
```

Available template keys: `randomExplorer`, `lastMoveCounter`, `frequencyScout`, `patternSpotter`.

## Bare-Bones Mode

```js
const workspace = createBareBonesWorkspace({
  id: 'learner-bot',
  name: 'My Bot'
});

const componentId = workspace.add('conditional', {
  config: {
    rules: [
      { when: { opponentLastMove: 'rock' }, move: 'paper' },
      { when: { opponentLastMove: 'paper' }, move: 'scissors' },
      { when: { opponentLastMove: 'scissors' }, move: 'rock' }
    ]
  },
  priority: 2,
  weight: 1
});

workspace.update(componentId, { weight: 1.5 });
const bot = workspace.build();
const portableConfig = workspace.exportConfig();
```

An empty workspace is valid and falls back to random choice.

## Programmer Mode

```js
const bot = createProgrammerBot({
  id: 'code-bot',
  name: 'Code Bot',
  version: '1.0.0',
  chooseMove(context) {
    const last = context.opponentHistory.at(-1);
    const counter = { rock: 'paper', paper: 'scissors', scissors: 'rock' };
    return counter[last] ?? 'rock';
  }
});
```

`chooseMove` may return a move string or a decision object. This API accepts executable functions. It does **not** compile or sandbox code strings. A frontend code editor must execute learner code in a constrained Worker or server sandbox, validate its output, then adapt the result to this API. Apply a timeout and memory limit; do not run untrusted code in the main page or Node process.

## Async bot decisions

The synchronous `Match.playRound()` / `playToCompletion()` API is retained for ordinary synchronous bots. The integrated frontend's Programmer Mode is Worker-backed and returns promises, so use:

```js
const record = await match.playRoundAsync({ playerA: 'rock' });
const summary = await match.playToCompletionAsync();
```

`Simulator` also exposes `runMatchAsync()`, `runSeriesAsync()` and `evaluateBotAsync()`. `ComparisonEngine.compareAsync()` runs pairwise comparisons for Worker-backed bots. These methods preserve the return shape of their synchronous counterparts.

## Run a match

```js
const engine = new GameEngine();
const match = engine.createMatch({
  players: [bot, createRandomBot()],
  bestOf: 5,
  seed: 42
});

const summary = match.playToCompletion();
console.log(summary.winnerId, summary.players, summary.rounds);
```


### Fixed-round match

Use `rounds` instead of `bestOf` when every match must play exactly that many rounds. Fixed-round matches can have an even length and may finish tied.

```js
const match = engine.createMatch({
  players: [playerA, playerB],
  rounds: 10,
  seed: 42
});
```

### Human versus bot

```js
const match = engine.createMatch({
  players: [createHumanPlayer({ id: 'human', name: 'Player' }), createRandomBot()],
  bestOf: 3
});

// A frontend calls this after the human selects a move.
match.playRound({ playerA: 'rock' });
```

### Human versus human

```js
const match = engine.createMatch({
  players: [
    createHumanPlayer({ id: 'human-a', name: 'Player A' }),
    createHumanPlayer({ id: 'human-b', name: 'Player B' })
  ],
  bestOf: 3
});

match.playRound({ playerA: 'paper', playerB: 'rock' });
```

## Replay

```js
const replay = Match.replay(summary.rounds);
const firstRound = replay.next();
const secondRound = replay.next();
replay.previous();
replay.seek(0);
replay.reset();
```

Replay recomputes each stored round's outcome from the two recorded moves and returns a `ReplaySession` with `next()`, `previous()`, `seek(index)`, `reset()`, `current` and `isFinished`. It does not re-run bot code. `seek()` uses a zero-based round index.

## Version snapshots

```js
const versions = new BotVersionStore();
versions.save(bot, 'Before frequency tuning');
const snapshot = versions.get(bot.id, bot.version);
const allVersions = versions.list(bot.id);
const restored = versions.restore(bot.id, bot.version);
const factory = versions.createFactory(bot.id, bot.version);
```

The current version store snapshots component-based configurations. Programmer bot function bodies are not serialised. `createFactory()` can be passed directly to `ComparisonEngine` so saved component versions can be compared in a tournament.

## Error handling

- Invalid moves throw `TypeError`.
- Even, zero or negative `bestOf` values throw `RangeError`.
- Matches reject a third or duplicate player ID.
- A match cannot accept another round after completion.
- A bot must return a valid move or decision object.
- A component with an unknown type or negative priority/weight is rejected when the strategy is constructed.
