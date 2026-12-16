# GAME_DESIGN.md

## 1. Module goals

The Tic-Tac-Toe module provides one authoritative rules engine and one bot decision contract for every play mode. The engine does not know about screens, buttons, animations, React, or a particular persistence provider.

The module supports:

- 3×3 Tic-Tac-Toe with configurable `winLength` of 2 or 3.
- Configurable player symbols and starting player.
- Human vs Human, Human vs Bot and Bot vs Bot matches.
- Legal move enforcement, win/loss/draw outcomes and immutable state transitions.
- Match history, deterministic replay and bot decision explanations.
- Assisted, Bare-Bones and Programmer bot creation modes.
- Random, Tactical and Perfect Play baseline opponents.
- Repeated simulations, baseline evaluation and version comparison.

## 2. Engine rules

### Board

The board is a flat nine-cell array. Indices map to the board as follows:

```text
0 | 1 | 2
---------
3 | 4 | 5
---------
6 | 7 | 8
```

An empty square is `null`. Occupied squares contain one of the two configured symbols.

### Settings

`createGameState(settings)` accepts:

| Setting | Default | Allowed values |
|---|---|---|
| `boardSize` | `3` | `3` only in this module |
| `winLength` | `3` | `2` or `3` |
| `startingPlayer` | `'X'` | One of `symbols` |
| `symbols` | `['X', 'O']` | Two distinct non-empty strings, up to 8 characters |

The board is intentionally fixed at 3×3. A configurable board dimension is a future game/module extension, not a hidden feature of this implementation.

### Turn and outcome rules

1. The configured starting player moves first.
2. Only an empty cell can be selected.
3. A valid move is applied to a new state object. The input state is not mutated.
4. A player wins when they form a horizontal, vertical or diagonal line of `winLength` symbols.
5. A win sets `status: 'won'`, `winner`, `loser` and `winningLine`.
6. When all nine cells are occupied and no player has won, the state becomes `status: 'draw'`.
7. A finished game has `currentPlayer: null` and no legal moves.
8. Attempts to make illegal moves throw a `GameError` with a stable `code` and useful `details`.

### State shape

```js
{
  gameId: 'tic-tac-toe',
  gameVersion: 1,
  settings: {
    boardSize: 3,
    winLength: 3,
    startingPlayer: 'X',
    symbols: ['X', 'O']
  },
  board: [null, null, null, null, null, null, null, null, null],
  currentPlayer: 'X',
  status: 'active', // active | won | draw
  winner: null,
  loser: null,
  winningLine: null,
  moves: []
}
```

Each move record contains `index`, `player` and `turn`. Bot moves additionally store a compact `decision` object containing bot identity, rule id, explanation and trace.

## 3. Match modes

`createMatchController({ players, settings, seed })` is the match coordinator. It infers the match mode from the player definitions:

| Players | Inferred mode |
|---|---|
| Human + Human | `human-vs-human` |
| Human + Bot | `human-vs-bot` |
| Bot + Bot | `bot-vs-bot` |

Each player is keyed by the configured mark:

```js
const players = {
  X: { type: 'human', name: 'Player 1' },
  O: { type: 'bot', name: 'Comet', bot: cometBot },
};
```

The UI calls `submitHumanMove(index)` when a human selects a square. It calls `playBotTurn()` when the current player is a bot. `runBotsToEnd()` runs consecutive bot turns until the game ends or a human turn is reached.

The controller rejects a human move during a bot turn and rejects a bot turn during a human turn. Bot responses are checked against the current legal move list before the engine commits them.

## 4. Observation model

Bots receive a read-only, player-relative observation. They do not receive a mutable engine state or access to the UI.

```js
{
  gameId,
  gameVersion,
  settings,
  board,             // copy of the 9 cells
  ownMark,
  opponentMark,
  currentPlayer,
  legalMoves,        // array of legal cell indices
  moveNumber,        // one-based next turn number
  ownMoves,
  opponentMoves,
  moveHistory,
  lastMove
}
```

`getObservation(state, player)` can build an observation for either player. The normal match controller passes the current player's mark. Observations expose public move records only; private bot decision traces remain in match history and are not leaked to the opponent.

## 5. Match history and replay

`match.exportHistory()` returns a JSON-safe record with:

- Game and match identifiers.
- Settings, seed and inferred mode.
- Player metadata and bot versions.
- The ordered move list, including bot explanations.
- Final status, winner and winning line.

`replayMoves(record)` reconstructs the state by applying the recorded moves through the same engine validator. `match.replay({ throughMove })` replays the current match to a specific move count. Replays therefore cannot silently bypass move legality.

## 6. Baseline opponents

| Bot | Behaviour | Intended use |
|---|---|---|
| Random Bot | Chooses uniformly from legal cells using the match RNG. | First test opponent; demonstrates that a bot can be simple. |
| Tactical Bot | Wins immediately, blocks immediate losses, prefers centre, then corners and sides. | A clear benchmark for basic strategy rules. |
| Perfect Play Bot | Searches legal continuations with minimax. It will not lose in standard 3×3 play. | Strong benchmark for evaluation and advanced testing. |

Every baseline implements the same `chooseMove(observation, context)` contract as created bots.

## 7. Architecture boundaries

```text
UI / Agent 2
    │
    ├── Match controller ─────── Game engine
    │       │                        │
    │       └── Bot contract         └── State + legal move validation
    │              │
    │              ├── Assisted strategy templates
    │              ├── Bare-Bones rule builder
    │              ├── Programmer rules / sandbox adapter
    │              └── Baseline bots
    │
    ├── Bot store adapter
    └── Evaluation / replay APIs
```

The engine does not import bot code. Bot strategies consume observations and return a proposed move. The match controller validates that move through the engine. This keeps the engine deterministic and makes different bot implementations interchangeable.

## 8. Future-game extension

The bot language is intentionally described in terms of observations, conditions, actions and a selected legal action. A future game can reuse the general rule interpreter only where its action model maps cleanly. Game-specific tactical components should be registered by a game adapter rather than embedding assumptions about another board or rule set in Tic-Tac-Toe components.
