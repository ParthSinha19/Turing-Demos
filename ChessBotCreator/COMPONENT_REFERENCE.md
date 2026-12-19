# Chess Bot Creator — Backend Component Reference

This document is the integration reference for the UI agent. It describes the backend-owned components and the UI surfaces that consume them. **No frontend components are implemented by this backend handover.**

## 1. File map

| File | Responsibility | Browser namespace |
|---|---|---|
| `backend/js/engine-adapter.js` | chess.js compatibility, game state, FEN/PGN, move history, threats | `ChessBotEngine` |
| `backend/js/bot-api.js` | immutable BotContext, serialisation and result validation | `ChessBotAPI` |
| `backend/js/bots.js` | Basic, Random, Strategic and Minimax bots | `ChessBotBots` |
| `backend/js/block-interpreter.js` | visual-block schema validation, interpreter and debug trace | `ChessBotBlocks` |
| `backend/js/workshop-adapter.js` | compiles the child-facing Bare-Bones rule editor into validated block programs | `ChessBotWorkshop` |
| `backend/js/python-client.js` | browser client and PythonBot adapter | `ChessBotPython` |
| `backend/js/simulation.js` | BotRegistry, Human-vs-Bot and Bot-vs-Bot matches, round-robin tournament | `ChessBotSimulation` |
| `backend/js/browser-entry.js` | verifies script order and exposes a single facade | `ChessBotBackend` |
| `backend/python_sandbox/server.py` | optional isolated Python-runner HTTP service | HTTP API |
| `backend/data/python_challenges.json` | six ordered Python challenges and starter code | JSON data |

## 2. UI-owned surfaces and backend contracts

### Arena

**UI owns:** board rendering, selection, click/tap handling, move animations, score/status presentation, sound and visual replay controls.

**Backend owns:** all legal moves, rule enforcement, check/checkmate/stalemate/draw status, undo/reset/replay and bot move selection.

Recommended UI flow:

1. `engine.legalMoves({square})` when the pupil selects a piece.
2. Highlight returned destinations.
3. `engine.move({from,to,promotion})` when a destination is selected.
4. `engine.status()` for the status line.
5. `engine.undo()`, `engine.reset()` or `engine.replay(moves)` for controls.

The engine supports promotion. The UI should display a promotion choice rather than hard-code a queen if the learner interaction is intended to teach all promotion options. If the existing UI keeps queen-only promotion, document that as a UI simplification.

### Opponent selection

The UI may offer Human vs Human, Human vs Bot and Bot vs Bot.

- Human vs Bot: call `playHumanVsBot` with `getHumanMove(context, turnInfo)`. The UI waits for a human board interaction and returns the selected UCI move; the backend validates and applies it, then runs the bot turn. Render each `onPly` event.
- Bot vs Bot: call `playMatch` and render each `onPly` event.
- Tournament: call `runRoundRobin` and render the returned standings.

No game result should be inferred from the UI animation; use `engine.status()` / simulation results.

### Bot Workshop — Basic level

**UI elements:** friendly setting cards/toggles for Random legal move, Prefer captures, Protect valuable pieces and Prioritise the centre. Optional extra settings are safe captures, develop minor pieces, avoid attacked squares and protect king.

**Profile persisted by UI:**

```json
{
  "id": "child-bot-1",
  "name": "My First Bot",
  "level": "basic",
  "settings": {
    "randomLegalMove": false,
    "preferCaptures": true,
    "protectValuablePieces": true,
    "prioritiseCentre": true,
    "safeCaptures": true
  }
}
```

Create with `ChessBotSimulation.createBotFromProfile(profile)` or `new ChessBotBots.BasicBot({settings: profile.settings})`. Legacy modes are accepted: `assisted` → `basic`, `barebones` → `blocks`, and `programmer` → `python`.

### Bot Workshop — Block Programming

**UI elements:** draggable and keyboard-activatable strategy chips, a workspace, an IF/AND/OR/NOT/THEN/ELSE/REPEAT rule builder, priority controls, validation messages and debug trace.

**Backend contract:** store a JSON `program`, validate with `validateProgram`, create `BlockProgramBot`, and call `bot.test(context)` for detailed scores and trace. UI should not reimplement block evaluation.

The current interpreter accepts `program`, `if`, `repeat`, `strategy`, `and`, `or`, `not`, and `condition` nodes. Repeat count is 1–5; a program is capped at 80 blocks and 12 nested levels.

### Bot Workshop — Python

**UI elements:** editor, starter templates, challenge selector, Run Test, syntax/runtime feedback, output display, and safe-run warning.

**Backend contract:** `new ChessBotPython.PythonBot({code, endpoint})`. The client posts a serialised position to `/api/bots/python/run`. The optional service returns only a selected legal UCI move plus bounded output/error information.

A plain static GitHub Pages deployment cannot run the Python service by itself. For a real Python editor, provide a local or hosted sandbox service. Do not silently pretend code ran when the service is unavailable.

## 3. UI status / reasoning labels

Map backend states to child-friendly labels:

| Backend state | Suggested display |
|---|---|
| `active` | “White to move” / “Black to move” |
| `check` | “Check! The king needs help.” |
| `checkmate` | “Checkmate — the game is over.” |
| `stalemate` | “Stalemate — no legal move, so it is a draw.” |
| `draw-repetition` | “Draw — the same position happened three times.” |
| `draw-fifty-move` | “Draw — the fifty-move rule applies.” |
| `draw-insufficient-material` | “Draw — neither side has enough pieces to checkmate.” |
| `draw` | “The game is a draw.” |

For a bot explanation use `bot.explain(move, context)` or the block bot's `lastDebug.trace`. Do not claim the bot reasoned about something unless the recorded move fields or strategy score support that explanation.

## 4. UI-to-backend event contract

| UI event | Backend action | Backend result |
|---|---|---|
| New game | `engine.reset()` or new engine instance | initial FEN and active status |
| Piece selected | `engine.legalMoves({square})` | highlighted legal destinations |
| Human move | `engine.move({from,to,promotion})` | applied move or null/error |
| Undo | `engine.undo()` | last move record |
| Save Basic Bot | persist profile JSON | no game mutation |
| Test Block Bot | `validateProgram`, `bot.test(context)` | errors, score ranking, trace |
| Test Python Bot | `PythonBot.chooseMove(context)` | legal UCI or actionable error |
| Bot turn | `context`, `chooseMove`, `validateUci`, `engine.move` | applied move plus explanation |
| Bot match | `playMatch` | replay history and result |
| Tournament | `runRoundRobin` | matches and standings |
| Mission complete | UI persistence | mission progress; not an engine concern |

## 5. Responsibilities deliberately excluded

This package does not implement the visual board, block-drag/drop UI, syntax-highlighted code editor, mission cards, player accounts, online multiplayer, cloud persistence, animations or audio. The backend provides stable data and behaviour for the UI agent to consume.
