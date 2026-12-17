# Component Reference

Each component is selected by its `type` key and may be configured with `config`, `priority`, `weight` and `enabled`. A component can return a move recommendation, a predicted opponent move, both, or no recommendation when it lacks enough information.

## Shared selection behaviour

A recommendation receives this influence score:

`priority × weight × confidence`

The strategy engine adds influence scores for each proposed move and selects the move with the highest total. Equal scores are broken using the seeded random source. Prediction votes are aggregated independently. If no component recommends a move, the engine chooses randomly.

## Components

### `random`

Chooses one of the three moves using the match's seeded random source.

```js
{ type: 'random', priority: 1, weight: 1 }
```

Suggested learning use: first bot, chance and randomness.

### `fixed`

Always recommends one configured move, or selects from weighted preferences.

```js
{ type: 'fixed', config: { move: 'paper' }, priority: 1, weight: 1 }
```

Weighted example:

```js
{
  type: 'fixed',
  config: { weights: { rock: 2, paper: 1, scissors: 1 } },
  priority: 1,
  weight: 1
}
```

Weights are relative, non-negative values. They are not percentages and do not have to sum to 100.

### `conditional`

Checks rules in array order. The first matching rule returns its configured move.

```js
{
  type: 'conditional',
  config: {
    rules: [
      { when: { opponentLastMove: 'rock' }, move: 'paper', label: 'Beat the last Rock' },
      { when: { opponentLastMove: 'paper' }, move: 'scissors' },
      { when: { opponentLastMove: 'scissors' }, move: 'rock' }
    ]
  },
  priority: 2,
  weight: 1
}
```

Supported conditions:

| Condition | Meaning |
|---|---|
| `opponentLastMove` | The latest opponent move equals this value. |
| `opponentLastTwo` | The two latest opponent moves equal this ordered pair. |
| `roundAtLeast` | Current round is at least this number. |
| `roundAtMost` | Current round is no greater than this number. |
| `opponentCountsAtLeast` | Each listed move has appeared at least the specified number of times. |
| `opponentHasRepeatedLastMove` | The opponent's latest two moves are the same. |

A rule may also set `confidence` between 0 and 1 and a child-readable `label`.

### `history-counter`

Counters the opponent's latest move. It returns no recommendation when the opponent has no history.

```js
{ type: 'history-counter', priority: 2, weight: 1 }
```

Suggested learning use: history and counter-moves.

### `frequency`

Counts opponent moves in a configurable recent window and counters a most-frequent move.

```js
{
  type: 'frequency',
  config: { windowSize: 12 },
  priority: 2,
  weight: 1
}
```

When multiple moves are tied for most frequent, the seeded random source breaks the tie.

### `pattern`

Looks for the latest sequence of a configured length earlier in the opponent history. If it finds an earlier occurrence followed by another move, it predicts that continuation and counters it.

```js
{
  type: 'pattern',
  config: { patternLength: 2 },
  priority: 2,
  weight: 1
}
```

The component returns no recommendation until enough history exists to check for a previous occurrence. This is a simple sequence heuristic, not a general-purpose pattern-mining algorithm.

### `prediction`

Uses the opponent's latest move as a state and looks at what move followed that state in earlier history. It predicts the most common observed follower and counters it. If no matching transition exists, it falls back to the recent overall history.

```js
{
  type: 'prediction',
  config: { windowSize: 20 },
  priority: 2,
  weight: 1
}
```

Suggested learning use: estimate what may happen next from earlier examples.

### `counter-strategy`

Predicts the opponent's most frequent move in a recent window and recommends the move that beats it. When history is empty, an optional `fallbackPrediction` can be supplied.

```js
{
  type: 'counter-strategy',
  config: { windowSize: 8, fallbackPrediction: 'rock' },
  priority: 2,
  weight: 1
}
```

## Tuning priority and weight

- Increase `priority` to make a component's recommendation more important.
- Increase `weight` to increase its influence without changing its category or rule order.
- Set `enabled: false` to keep a component in the workspace but temporarily remove its influence.
- Use small, controlled changes during experiments. Record the old configuration before changing it.

## Component discovery

```js
import { getComponentReference } from 'rps-bot-creator-engine';

const availableComponents = getComponentReference();
```

This returns each component's type, label and short description for frontend component palettes and help panels.
