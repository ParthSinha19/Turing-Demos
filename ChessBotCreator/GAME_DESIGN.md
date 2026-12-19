# Chess Bot Creator — Backend Game Design

## 1. Purpose

Chess Bot Creator is a practical AI-and-chess learning environment for UK Years 3–6. Pupils move from understanding legal chess choices to describing strategies, arranging visual rules, writing Python decision logic and evaluating bots in fair matches.

This Agent 2 package owns the rules adapter, bot API, bot implementations, simulation and curriculum content. It does not create or redesign the frontend.

## 2. Separation of concerns

```text
Existing UI (Agent 1)
  ├─ Arena / Workshop / Lab / Tournament / Curriculum views
  ├─ Board rendering, inputs, animation, accessible feedback
  └─ Profile and mission persistence
           │
           ▼
Shared Bot API (Agent 2)
  ├─ BasicBot
  ├─ BlockProgramBot + validator/debug trace
  ├─ PythonBot client ───────────────► Restricted Python service
  ├─ RandomBot
  ├─ StrategicBot
  └─ MinimaxBot (alpha-beta)
           │
           ▼
ChessEngine adapter (chess.js)
  ├─ legal move generation / validation
  ├─ check, checkmate, stalemate and draw state
  ├─ castling, en passant, promotion
  ├─ history, undo, reset, FEN / PGN / replay
  └─ board snapshots and threat annotations
```

**Rule:** strategies never alter chess rules. All bot levels receive a common context created from the current engine position and return a UCI move. The selected move is validated against the legal-move list, then applied by chess.js.

## 3. Chess engine decision

The supplied project is a static HTML application with no production build step and loads the committed `chess.js` 0.13.4 browser bundle from `vendor/chess.min.js`. The adapter therefore uses the global `Chess` by default, accepts an injected constructor for tests and Node integrations, and maps old snake-case status methods to newer camel-case equivalents.

This avoids replacing the current UI architecture or introducing a frontend bundler. Move generation, legality, castling, en passant, promotion and game termination remain in the third-party rules engine. The adapter adds normalised move records, position snapshots, replay utilities and teaching-oriented threat annotations.

The adapter's `is_safe` value is deliberately a simple positional aid: it checks whether an opponent piece attacks the destination after the move. It is not a full exchange evaluation and can conservatively count pinned attackers. The engine remains authoritative.

## 4. Bot levels

### Level 1 — Basic

A settings profile is converted to `BasicBot`. It can select a random legal move or apply transparent score preferences for captures, protection, safe destinations, centre control, development and king safety. No code is required.

### Level 2 — Block Programming

A JSON abstract syntax tree represents `IF`, `THEN`, `ELSE`, `AND`, `OR`, `NOT`, `REPEAT` and strategy blocks. A validator checks the program shape and limits nested work. The interpreter evaluates conditions for candidate legal moves and accumulates strategy scores. A trace shows how many moves matched each condition and which strategy blocks ran.

The visual editor itself belongs to the UI agent. It should save this JSON representation and use the backend validator/interpreter rather than implementing its own rule logic.

### Level 3 — Python

The Python editor uses the same serialisable position and legal-move data. The pupil defines `choose_move(position)` and returns a UCI move. Browser-side and service-side checks ensure the move appears in the supplied legal list; chess.js checks it once more when applied.

Python is not executed inside the UI page or the Node/browser process. The optional service starts a fresh Docker container for each run with no network, read-only filesystem, dropped Linux capabilities, a non-root UID, CPU/memory/process/file limits and a short outer timeout. The service binds to loopback by default. A school-hosted deployment must add authentication, HTTPS, network controls, image pinning, monitoring and an administrator-managed retention policy.

A static GitHub Pages site cannot host this Python API. The UI should display a clear service-unavailable message until it is connected to a local or hosted sandbox.

## 5. Opponent intelligence

| Bot | Decision method | Teaching purpose |
|---|---|---|
| Random | Uniform random choice from legal moves | Shows that legal does not mean strategic. |
| Strategic | Heuristic scoring for captures, safety, protection, centre, development and checks | Demonstrates explicit preferences and trade-offs. |
| Minimax | Alpha-beta lookahead over cloned positions, with material and positional evaluation | Demonstrates planning and the computational cost of looking ahead. |

Minimax has a maximum depth, node cap and time cap. The default depth is deliberately low for browser responsiveness. It should not be described as a perfect chess engine.

## 6. Match and evaluation design

A match runner accepts White and Black bots, creates a fresh chess engine, supplies the current context at every turn, awaits the selected move, validates it, records it and stops on terminal state or a maximum-ply limit. The result includes UCI/SAN move history, explanations, final FEN/PGN and termination reason.

Round-robin evaluation runs each pair for at least two games and swaps colours on the second game. Standings use simple classroom scoring: win = 1 point, draw = 0.5, loss = 0. Tournaments are demonstrations, not statistically conclusive ranking systems; pupils should replay games and describe the evidence behind an improvement.

## 7. Curriculum progression

1. **Meet the Chessboard:** legal moves and piece movement, with no assumed notation.
2. **Build Your First Bot:** create a settings-based bot and observe its choices.
3. **Learn to Defend and Attack:** threats, safe destinations and protection.
4. **Discover Block Programming:** IF/ELSE, AND/OR, REPEAT, ordering and debugging.
5. **Write Your First Python Chess Bot:** functions, lists, loops, conditions and return values.
6. **Chess Bot Championship:** bot comparison, replay, fair colour swaps and iterative improvement.

Each mission has a practical demonstration, do/don't guidance, a worked example, explanation, independent repetition, activities, hints, challenge and assessment criteria in `CURRICULUM.md`.

## 8. Persistence boundary

The existing UI persists its own profiles and mission progress in `localStorage`. This backend package does not add child accounts, cloud persistence or analytics. A profile should contain the selected level and its level-specific settings/program/code; it should not persist a live engine object or raw chess.js state object.

Suggested profile format:

```json
{
  "id": "child-bot-1",
  "name": "My Bot",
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

## 9. Known constraints and future work

- The current HTML loads the vendored chess.js 0.13.4 bundle. If that dependency changes, rebuild `vendor/chess.min.js` and run the real-engine compatibility suite against the exact committed bundle.
- The engine adapter's board attack map is a teaching heuristic, not a legal attack-map replacement for all tactical analysis.
- Minimax is suitable as a baseline opponent, not for engine-strength chess.
- Python mode requires Docker and an HTTP service. It is intentionally unavailable in a standalone static deployment.
- `python:3.12-alpine` is a default image tag, not a supply-chain pin. Production deployments should configure a verified image digest and regularly update/scan it.
- For a multi-user hosted school deployment, add authenticated sessions, per-user rate limits, quotas, observability, secure CORS configuration, and a documented retention/deletion policy.
