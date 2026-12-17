# Game Design: Rock-Paper-Scissors Bot Creator

## Purpose

A standalone, engine-first learning game for UK Key Stage 2 (Years 3–6). Children begin with the familiar Rock-Paper-Scissors rules and gradually build bots that use randomness, conditions, history, frequency analysis and prediction. The project deliberately contains no frontend or visual styling. Its public APIs are intended to be consumed by a separate frontend.

## Learning experience

The six-mission sequence moves from rules to experimentation:

1. Meet the Game: moves, outcomes, draws and scorekeeping.
2. Your First Bot: algorithms, random choice and early probability language.
3. Become a Strategist: IF/THEN conditions and counter-moves.
4. Spot the Pattern: move history, frequencies and repeated sequences.
5. Predict the Opponent: evidence-based predictions and prediction accuracy.
6. Bot Championship: repeated trials, baselines, rates and version comparisons.

The system does not require reinforcement learning. Its central learning loop is **build → play → inspect evidence → change one thing → test again**.

## Game rules

- Valid moves are `rock`, `paper` and `scissors`.
- Rock beats Scissors; Scissors beats Paper; Paper beats Rock.
- Matching moves draw the round.
- A standard match is configured as an odd `bestOf` value (for example, best of 3, 5 or 7). It ends when a player reaches `floor(bestOf / 2) + 1` wins or all configured rounds have been played.
- A fixed-round match can instead be configured with `rounds: 10`, for example. It always plays the configured number of rounds.
- Either match type can finish tied if both players have the same number of wins at the end.

The engine accepts player objects that implement `chooseDecision(context)` or `chooseMove(context)`. A human can submit moves to `Match.playRound()` while a bot chooses its move from the same round context. This supports human-vs-human, human-vs-bot and bot-vs-bot without separate rules engines.

## Match lifecycle

1. Create two players with unique IDs.
2. Create a match using `GameEngine.createMatch({ players, bestOf, seed })`.
3. For each round, the engine creates a context containing only completed history, scores and a random source.
4. Each player supplies a move or decision.
5. The rules resolver determines the outcome.
6. Per-player wins, losses and draws are updated.
7. A round record stores moves, outcome, predictions, explanations and the score snapshot.
8. The match ends when its win target or round limit is reached.

A bot cannot inspect the opponent's current hidden choice through the context. It receives only previous moves. This keeps prediction exercises meaningful.

## Three creation modes

### Assisted Mode

`createAssistedBot()` builds a working bot from a named template. Templates are deliberately small and editable: Random Explorer, Quick Counter, Frequency Scout and Pattern Spotter. A frontend can display the template description, expose its components and offer hints without needing a separate execution model.

### Bare-Bones Mode

`BareBonesWorkspace` starts with no components. Children add, update, remove and tune reusable components. An empty workspace still produces a valid bot: the strategy engine uses a random fallback until the child adds an active strategy. This prevents an unfinished workspace from crashing the match engine.

### Programmer Mode

`createProgrammerBot({ chooseMove })` accepts a JavaScript function that returns a move or a decision object. It uses the same `chooseDecision` contract as component-built bots. The package does not evaluate arbitrary source strings or call `eval`/`Function`. A frontend that offers free-form code entry must run that code in a separately isolated, resource-limited Worker or server sandbox before adapting it to this function interface. Do not execute learner-authored source in the main application context.

## Shared bot contract

All bots implement one of:

```js
chooseMove(context) => 'rock' | 'paper' | 'scissors'
chooseDecision(context) => {
  move: 'rock' | 'paper' | 'scissors',
  predictedOpponentMove?: 'rock' | 'paper' | 'scissors' | null,
  explanation?: string
}
```

`StrategyBot` and `ProgrammerBot` implement both methods. The engine prefers `chooseDecision()` so it can preserve prediction and explanation metadata.

## Strategy component model

Each component descriptor has:

- `id`: unique ID within that bot configuration.
- `type`: key from the component registry.
- `config`: settings specific to that component.
- `priority`: non-negative importance multiplier.
- `weight`: non-negative influence multiplier.
- `enabled`: whether the component participates.

Each active component may recommend a move and optionally a predicted opponent move. A recommendation's vote strength is:

`priority × weight × confidence`

The move with the highest total vote is selected. Ties are resolved using the match's seeded random source. When no component makes a recommendation, the strategy engine makes a random choice. Prediction metadata is aggregated separately from move votes.

Priority and weight are intentionally exposed as separate concepts in the API, although both multiply influence. A frontend may explain priority as the importance of a rule and weight as how strongly that component should influence the final choice.

## Built-in baseline opponents

- Random Bot: makes an equally likely random choice.
- Cycle Bot: repeats Rock → Paper → Scissors.
- Last-Move Counter: counters the opponent's most recent move.
- Frequency Bot: counters the most common move in a recent history window.
- Pattern Bot: looks for a repeated two-move sequence and counters its continuation.
- Majority Counter: predicts the opponent's most frequent move and counters it.

These are comparison baselines, not unbeatable opponents. Their weaknesses are pedagogically useful: for example, a cycle can be learned, but can also be changed.

## Training and evaluation

`Simulator.runSeries()` runs repeated matches and can alternate player seats. It reports wins, losses, draws and rates. `Simulator.evaluateBot()` compares a candidate against named opponent factories and adds move frequencies and prediction accuracy. `ComparisonEngine.compare()` creates pairwise standings for a set of bot versions.

A prediction is counted only when a bot actually returns `predictedOpponentMove`. Accuracy is correct predictions divided by predictions made. Rounds with no prediction are excluded from the denominator. Move frequencies count only the candidate bot's actual moves.

For sound classroom comparisons:

- Use the same match length and number of tests for every version.
- Compare against the same baseline opponents.
- Alternate seats to reduce first-seat effects.
- Change one strategy feature at a time where possible.
- Explain that small samples can vary and a successful strategy against one opponent may fail against another.

## Reproducibility

The engine and simulator accept a numeric seed. Each match uses a deterministic pseudo-random generator. A repeated run with the same factories, settings and seed is reproducible when the bots themselves do not use external randomness or hidden mutable state outside their factory.

## Modular extension points

Future games can reuse the separation between:

- game rules and match lifecycle;
- bot decision contract;
- strategy components and the extensible `ComponentRegistry`;
- creation-mode adapters;
- simulation and evaluation.

For another game, replace the move rules and game context while preserving the bot interface and compatible component conventions where they make sense. Components should declare their required context fields so a future game can reject incompatible components cleanly.

## Out of scope

- Frontend screens, animations, sound and styling.
- User accounts, cloud saves or multiplayer networking.
- Execution of arbitrary learner-provided JavaScript source inside this package.
- Reinforcement learning or neural-network training.
- Claims that one strategy is universally optimal.
