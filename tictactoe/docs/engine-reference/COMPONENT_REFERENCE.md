# COMPONENT_REFERENCE.md

This reference is also available programmatically through `getComponentCatalog()`.

## 1. Condition components

A rule's `when` field contains one condition object. Nested conditions can be combined with `all`, `any` and `not`.

| Type | Parameters | Meaning |
|---|---|---|
| `always` | none | Always matches. Useful as a final rule before fallback. |
| `has-winning-move` | none | Matches when the bot can win with one legal move. |
| `opponent-has-winning-move` | none | Matches when the opponent has a one-move winning threat that can be blocked. |
| `center-available` | none | Matches while index `4` is empty. |
| `corner-available` | none | Matches while at least one of indices `0, 2, 6, 8` is empty. |
| `side-available` | none | Matches while at least one of indices `1, 3, 5, 7` is empty. |
| `move-number` | `operator`, `value` | Compares the one-based upcoming move number. |
| `own-move-count` | `operator`, `value` | Compares the number of moves already made by this bot. |
| `opponent-move-count` | `operator`, `value` | Compares the number of moves made by the opponent. |
| `has-fork-move` | none | Matches if the bot has a legal move that creates two immediate winning threats. |
| `opponent-has-fork` | none | Matches if the opponent can create at least two immediate winning continuations from a hypothetical next move. |
| `variable` | `name`, `operator`, `value` | Compares a named Programmer Mode variable. |
| `all` | `conditions: []` | Matches only when every nested condition matches. An empty list is false. |
| `any` | `conditions: []` | Matches when at least one nested condition matches. |
| `not` | `condition` | Inverts a nested condition. |

### Comparison operators

`eq`, `neq`, `gt`, `gte`, `lt`, `lte` map to strict equality, strict inequality, greater than, greater than or equal, less than and less than or equal.

Example:

```js
{
  type: 'all',
  conditions: [
    { type: 'move-number', operator: 'lte', value: 3 },
    { type: 'center-available' }
  ]
}
```

## 2. Action components

An action returns a single legal board index or `null` so the next rule/fallback can be tried.

| Type | Parameters | Meaning |
|---|---|---|
| `select-winning-move` | none | Choose an immediate winning square. |
| `select-blocking-move` | none | Choose a square that blocks an immediate opponent win. |
| `select-fork-move` | none | Choose a square that creates at least two immediate winning threats. |
| `select-center` | none | Select index `4`, or return `null` if occupied. |
| `select-corner` | none | Select an available corner. |
| `select-opposite-corner` | none | Prefer the opposite of the opponent's most recent corner; otherwise choose an available corner. |
| `select-side` | none | Select an available side square. |
| `select-safest-move` | none | Minimise immediate opponent winning replies and fork threats. |
| `select-random-move` | none | Select any legal square. Uses the match RNG if provided. |
| `select-move` | `index` | Select a specific index only if it is legal. |
| `set-variable` | `name`, `value` | Set a per-decision variable. Intended for a `sequence`. |
| `sequence` | `actions: []` | Run nested actions in order until one chooses a move. |

A `sequence` can make a choice conditional on a selection succeeding:

```js
{
  type: 'sequence',
  actions: [
    { type: 'select-center' },
    { type: 'select-corner' },
    { type: 'select-random-move' }
  ]
}
```

## 3. Rule priorities

```js
[
  {
    id: 'win-now',
    name: 'Win now',
    priority: 100,
    when: { type: 'has-winning-move' },
    action: { type: 'select-winning-move' }
  },
  {
    id: 'block-now',
    name: 'Block now',
    priority: 90,
    when: { type: 'opponent-has-winning-move' },
    action: { type: 'select-blocking-move' }
  }
]
```

Higher numeric priority runs first. Equal priorities preserve array order. A matched rule whose action cannot return a legal move does not end the turn; the interpreter tries the next rule. The configured fallback runs after all rules.

## 4. Component metadata

Each catalog entry contains:

- `type`: stable component identifier used in saved bot configs.
- `label`: short UI-facing name.
- `description`: concise child-facing explanation.
- `group`: condition grouping metadata where applicable.

Saved configurations should store the stable `type`, not the display label. Labels and explanations can be changed by the UI without migrating bot configs.

## 5. Programmer Mode limits

- Up to 100 top-level rules.
- Maximum structured nesting depth: 8.
- Source length: 20,000 characters.
- Requested execution budget: 150 ms per move; the host sandbox must enforce it.
- The rule interpreter is deterministic when given the seeded match RNG.
- Raw JavaScript requires a sandbox adapter; source is never run by this package in the main application context.
