# Chess Bot Creator — Bot API

**API version:** 1.0  
**Audience:** UI agent, backend agent and contributors implementing bots.  
**Runtime:** browser classic scripts, or Node.js with the same source files.

## 1. Design contract

All bots implement one interface:

```ts
type UciMove = string; // e.g. "e2e4" or "a7a8q"

interface ChessBot {
  id: string;
  name: string;
  kind: "baseline" | "basic" | "block" | "python";
  chooseMove(context: BotContext): UciMove | null | Promise<UciMove | null>;
  explain?(move: AnalysedMove, context?: BotContext): string;
}
```

`chooseMove` receives a read-only context. Built-in bots, visual-block bots and Python bots use this interface. A Python bot is asynchronous because it calls the separate sandbox service. The caller must await the result, validate it against `context.legalMoves`, and pass the selected move to the chess engine. **Only the chess engine changes the board.**

## 2. Chess rules engine adapter

The current project loads `chess.js` 0.13.4 as the global `Chess`. Load `backend/js/engine-adapter.js` after that dependency. The adapter supports the legacy names used by 0.13.4 and the newer camel-case names used by current chess.js releases.

```js
const engine = new ChessBotEngine.ChessEngine();
const moves = engine.legalMoves();
engine.move("e2e4");
engine.undo();
engine.reset();
const fen = engine.fen();
const replay = engine.replay(["e2e4", "e7e5", "g1f3"]);
```

### `ChessEngine` methods

| Method | Purpose |
|---|---|
| `new ChessEngine({ ChessClass?, fen?, pgn? })` | Create a new game or load a starting FEN/PGN. Uses `globalThis.Chess` when `ChessClass` is omitted. |
| `fen()` | Return current FEN. |
| `turn()` | Return `w` or `b`. |
| `board()` | Return chess.js 8×8 board matrix. |
| `get(square)` | Return piece at a square or null. |
| `legalMoves({ square? })` | Return normalised legal move records. |
| `analyzeLegalMoves()` | Add threat, safety, protection and check information to each legal move. |
| `move(uciOrObject)` | Apply a legal UCI string or `{from,to,promotion?}` object. Returns a normalised move or null. |
| `undo()` | Undo the last move. |
| `reset()` | Reset to the initial FEN supplied to the adapter. |
| `loadFen(fen)` | Load a FEN and set it as the reset position. |
| `loadPgn(pgn)` / `pgn()` | Load or export a PGN. |
| `history()` | Return move history. |
| `replay(moves, {fen?})` | Apply an array of UCI moves from the initial or supplied FEN; returns `{ok, applied, engine}` or an error with the failing index. |
| `status()` | Return `{state, gameOver, inCheck, winner, message}`. |
| `isCheck()`, `isCheckmate()`, `isStalemate()`, `isDraw()`, `isGameOver()` | Query game status. |
| `isThreefoldRepetition()`, `isFiftyMoveDraw()`, `isInsufficientMaterial()` | Query common draw causes when supported by the underlying chess.js version. |
| `fork()` | Create an independent engine at the current position. |
| `threatenedPieces(color)` | List pieces currently attacked by the other colour using a board attack map. |
| `snapshot({analyze?})` | Return a serialisable position snapshot. |

The adapter delegates legal chess move generation and game-state rules to chess.js. That covers ordinary movement, check, checkmate, stalemate, castling, en passant, promotion and the draw rules provided by the loaded chess.js version. The adapter's attack map is an analysis aid; it does not replace the engine's legal-move validator.

## 3. Shared `BotContext`

Create a bot context from the current engine before every bot turn:

```js
const context = ChessBotAPI.createContext(engine);
const chosenUci = await bot.chooseMove(context);
const checked = ChessBotAPI.validateUci(context, chosenUci);
if (!checked.ok) throw new Error(checked.error);
engine.move(checked.move.uci);
```

The context is frozen and contains:

| Field / method | Description |
|---|---|
| `apiVersion` | Currently `1.0`. |
| `position` | Immutable position snapshot. |
| `legalMoves` | Same analysed move records as `position.legal_moves`. |
| `getTurn()` | Side to move (`w` or `b`). |
| `getFen()` | Current FEN. |
| `pieceAt(square)` | Piece record or null. |
| `getPieces(color?)` | Pieces on the board, optionally filtered by colour. |
| `fork()` | New read-only context for the same position. |
| `toJSON()` | Plain serialisable object suitable for the Python service. |

### Position snapshot

```ts
interface PositionSnapshot {
  fen: string;
  turn: "w" | "b";
  board: Record<string, { type: PieceType; color: "w" | "b" }>;
  board_rows: (Piece | null)[][];
  pieces: { square: string; type: PieceType; color: "w" | "b"; value: number }[];
  legal_moves: AnalysedMove[];
  in_check: boolean;
  status: GameStatus;
  move_number: number;
  history_length: number;
}
```

### Analysed move record

| Field | Type | Meaning |
|---|---|---|
| `from`, `to` | string | Source and destination squares. |
| `uci` | string | Canonical short move label (`e2e4`, `a7a8q`). |
| `san` | string | Standard Algebraic Notation from chess.js. Bots do not need to write SAN. |
| `color`, `piece` | string | Moving side and piece type. |
| `captured` | string or null | Captured piece type, if any. |
| `promotion` | string or null | Promoted type (`q`, `r`, `b`, `n`). |
| `flags` | string | chess.js move flags. |
| `is_capture` | boolean | True for ordinary and en-passant captures. |
| `is_en_passant` | boolean | True for en passant. |
| `is_castling` | boolean | True for castling. |
| `is_promotion` | boolean | True for promotion. |
| `moving_piece_value` | number | Simple teaching value: pawn 100, knight 320, bishop 330, rook 500, queen 900, king 20000. |
| `captured_piece_value` | number | Teaching value of captured piece, or 0. |
| `piece_under_threat` | boolean | The moving piece's current square is attacked. |
| `is_safe` | boolean | The destination is not attacked after this move, according to the analysis attack map. |
| `destination_attacked` | boolean | Destination is attacked after this move. |
| `destination_protected` | boolean | Destination is defended by a friendly piece after this move. |
| `resulting_piece` | object or null | Piece occupying the destination after the move. |
| `gives_check` | boolean | The move leaves the opposing king in check. |

`is_safe` is a useful teaching heuristic, not a complete exchange evaluator. It may treat a pinned enemy piece as an attacker. The engine remains the authority on legal moves.

## 4. Bot implementations

### Built-in opponents

```js
const randomBot = new ChessBotBots.RandomBot();
const strategyBot = new ChessBotBots.StrategicBot({ profile: { preferCaptures: true } });
const searchBot = new ChessBotBots.MinimaxBot({ depth: 2, maxNodes: 18000, timeLimitMs: 1200 });
```

- **RandomBot:** uniform random choice from legal moves.
- **StrategicBot:** ranks moves using captures, safety, threatened pieces, centre control, minor-piece development, king safety and checks.
- **MinimaxBot:** alpha-beta search over cloned chess.js positions. Depth is clamped to 1–4; node and time limits prevent a long synchronous search.

The material guide values are not a substitute for official rules. Minimax uses the same legal move generator and terminal-state rules as all other bots.

### Basic Bot profile

```js
const basicBot = new ChessBotBots.BasicBot({
  settings: {
    randomLegalMove: false,
    preferCaptures: true,
    protectValuablePieces: true,
    prioritiseCentre: true,
    safeCaptures: true,
    developMinorPieces: false,
    avoidAttackedSquares: true,
    protectKing: true
  }
});
```

Setting names should be persisted in the child profile. The UI may present them as friendly chips or toggles; it should not implement another scoring engine. `createBotFromProfile()` accepts the legacy UI mode names `assisted` → `basic`, `barebones` → `blocks`, and `programmer` → `python` so the current Workshop labels can be migrated without changing bot interfaces.

### Block Program schema

The block program is JSON data. `AND`, `OR`, and `NOT` are condition nodes; `IF` contains `THEN` and optional `ELSE` lists; `REPEAT` is bounded to 1–5; strategy blocks add score to candidate legal moves.

```js
const program = {
  type: "program",
  version: 1,
  blocks: [
    {
      type: "if",
      priority: 10,
      condition: {
        type: "and",
        conditions: [
          { type: "condition", name: "pieceUnderThreat" },
          { type: "condition", name: "moveIsSafe" }
        ]
      },
      then: [{ type: "strategy", strategy: "moveToSafety", weight: 1 }],
      else: [{ type: "strategy", strategy: "moveToCenter" }]
    },
    {
      type: "repeat",
      times: 2,
      blocks: [{ type: "strategy", strategy: "preferSafeCaptures" }]
    }
  ]
};
const bot = new ChessBotBlocks.BlockProgramBot({ program });
const debug = bot.test(context); // {ok, move, scores, trace, fallbackApplied, validation}
```

Supported condition names: `hasCapture`, `canCapture`, `moveIsCapture`, `hasSafeCapture`, `moveIsSafe`, `pieceUnderThreat`, `destinationProtected`, `destinationAttacked`, `kingInCheck`, `givesCheck`, `capturesHigherValue`, `pieceIsPawn`, `pieceIsKnight`, `pieceIsBishop`, `pieceIsRook`, `pieceIsQueen`, `pieceIsKing`, `moveToCentre`, `materialAhead`, `materialBehind`.

Supported strategy names: `preferCaptures`, `preferSafeCaptures`, `moveToSafety`, `protectValuablePieces`, `moveToCenter`, `developMinorPieces`, `protectKing`, `avoidAttackedSquares`, `preferChecks`, `preferDefendedSquares`, `preferLowRisk`, `captureHighestValue`.

`validateProgram(program)` returns `{ok, errors, warnings, blockCount}`. Programs are limited to 80 blocks and 12 nesting levels to avoid runaway evaluation. Higher numeric `priority` values run first; equal-priority blocks retain their listed order. `weight` scales a strategy's effect.

### Python Bot API

A Python bot defines exactly one entry function:

```python
def choose_move(position):
    for move in position["legal_moves"]:
        if move["is_capture"] and move["is_safe"]:
            return move["uci"]
    return position["legal_moves"][0]["uci"]
```

The `position` object is JSON-compatible and has `fen`, `turn`, `board`, `pieces`, `legal_moves`, `in_check`, `status`, and `move_number`. Legal moves have the fields listed above. `choose_move` returns a UCI string or `{"uci": "e2e4"}`. The server and browser both check the result against the supplied legal list; the chess engine validates it again when applied.

The Python environment intentionally provides no imports, filesystem, shell, network, process, or browser/JavaScript APIs. The server executes the code inside a restricted Docker container. Limits are 8,000 code characters, 2.5 seconds, 96 MB memory, no network, read-only container filesystem, no Linux capabilities and a bounded output. See `backend/python_sandbox/README.md`.

## 5. Match and tournament API

```js
const result = await ChessBotSimulation.playMatch({
  white: new ChessBotBots.StrategicBot(),
  black: new ChessBotBots.MinimaxBot({ depth: 2 }),
  maxPlies: 240,
  onPly: (moveRecord, snapshot) => console.log(moveRecord)
});

const tournament = await ChessBotSimulation.runRoundRobin({
  bots: [randomBot, strategyBot, searchBot],
  gamesPerPair: 2,
  maxPlies: 240
});
```

`playMatch` returns result (`1-0`, `0-1` or `1/2-1/2`), termination reason, winner, move history, final FEN/PGN, ply count and elapsed time. An illegal bot return is recorded as a loss for that bot and is not applied.

For Human-vs-Bot, let the UI provide the human move callback. It returns a UCI move string (or `null` to cancel); the backend validates it and applies both human and bot moves through the same engine:

```js
const result = await ChessBotSimulation.playHumanVsBot({
  bot: new ChessBotBots.StrategicBot(),
  humanColor: "w",
  getHumanMove: async (context, turnInfo) => {
    // Wait for the UI's board interaction and return its selected legal UCI move.
    return await waitForHumanBoardMove(context.legalMoves, turnInfo);
  },
  onPly: (moveRecord, snapshot) => renderMove(moveRecord, snapshot)
});
```

`playHumanVsBot` returns a match record with `actor: "human"` or `actor: "bot"` for each ply. An invalid human choice is rejected without mutating the board; an invalid bot return is treated as a bot loss. The UI owns input collection and rendering, not chess legality.

`runRoundRobin` swaps colours on alternate games and returns match records, standings, points, win/draw/loss counts and champion. Scoring: win = 1, draw = 0.5, loss = 0.

## 6. Browser script order

The existing HTML uses classic scripts and no build step. Keep the chess.js script first, then load the following in order:

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/chess.js/0.13.4/chess.min.js"></script>
<script src="backend/js/engine-adapter.js"></script>
<script src="backend/js/bot-api.js"></script>
<script src="backend/js/bots.js"></script>
<script src="backend/js/block-interpreter.js"></script>
<script src="backend/js/workshop-adapter.js"></script>
<script src="backend/js/python-client.js"></script>
<script src="backend/js/simulation.js"></script>
<script src="backend/js/browser-entry.js"></script>
```

The UI agent can then call `window.ChessBotBackend` or the individual `window.ChessBot*` namespaces. Use paths relative to the app's GitHub Pages subdirectory; do not assume the site is hosted at `/`.

## 7. Integration rules for the UI agent

1. Do not write move legality checks in UI code. Ask `ChessEngine.legalMoves()` and call `ChessEngine.move()`.
2. Build a fresh `BotContext` at each bot turn; do not reuse a context after a move.
3. Always call `validateUci` before applying a bot result. The engine also performs the final validation.
4. Await `chooseMove`; it may be asynchronous when using Python.
5. Keep bot profile persistence separate from match state. A profile should contain `id`, `name`, `level`, and its `settings`, `program`, or `code` payload.
6. Do not send the raw chess.js object to Python or child-authored code.
7. For Python mode, show a useful message when `/api/bots/python/run` is unreachable; static GitHub Pages cannot host this Python service by itself.
8. Bot-vs-bot matches should use `ChessBotSimulation.playMatch` or `runRoundRobin`, not a second UI-only copy of bot logic.
