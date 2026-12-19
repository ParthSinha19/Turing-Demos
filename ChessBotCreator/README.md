# Chess Bot Creator

A browser-based chess and bot-building studio for UK Years 3–6. Pupils can play chess, create bots in Assisted, Bare-Bones and Programmer modes, run repeatable matches, compare bots in a tournament, and work through six practical missions.

This is a static HTML/CSS/JavaScript application. There is no Vite or React build step. The chess rules are provided by `chess.js`; bot behaviour, block-program interpretation and simulation are provided by the backend modules in `backend/js/`.

## Project status

The frontend and backend are connected in this package. The automated backend, vendored `chess.js` rule, Python-runner and static-integration checks are covered by the local test commands. Full browser workflow acceptance and a real Docker-backed Python service still need separate verification. See `INTEGRATION_REPORT.md`, `TEST_REPORT.md` and `KNOWN_ISSUES.md` before using this as a classroom release.

The separate Agent 1 frontend ZIP was not present among the supplied files. The available frontend source was `chess-bot-creator.html` and its UI handover/architecture documents inside the Agent 2 archive; these were used as the UI baseline.

## Requirements

- A modern browser with JavaScript, Web Workers not required for the normal chess UI, `fetch`, and `localStorage` enabled.
- Nothing else. `chess.js`, Three.js and the Lexend font are vendored in `vendor/`, so the app works offline on school networks.
- Node.js 18+ and npm 9+ to run the test suite.
- Python 3.10+ for the optional Python-runner service.
- Docker Engine and the `python:3.12-alpine` image for actual Programmer Mode execution.

## Install and test

From the project root:

```bash
npm install
npm test
npm run syntax
npm run test:python
```

`npm test` runs the backend contract tests, frontend static-integration checks and the real chess-rule suite. The JavaScript adapter contract tests also use a deliberately limited deterministic chess test double. The real-engine suite uses the installed `chess.js` package when available, otherwise it loads the exact committed browser engine from `vendor/chess.min.js`; it covers castling, en passant, promotion, checkmate, stalemate and draw cases.

`npm run test:python` checks the Python request validator, challenge templates, rate limits and Docker command restrictions. Its container-transport test uses a fake Docker executable; it does not prove that a real Docker daemon can run a student program.

## Run the web application

Serve the project root over HTTP rather than opening the HTML file directly:

```bash
python -m http.server 8000
```

Open the folder root:

```text
http://localhost:8000/
```

`index.html` is the GitHub Pages entry point and is kept byte-for-byte in sync with `chess-bot-creator.html`, the canonical editable page. The page loads the vendored `vendor/chess.min.js` first, then the backend scripts in dependency order, then the inline application code. Keep `backend/`, `css/`, `js/` and `vendor/` beside both HTML files when copying or deploying the app.

### GitHub Pages deployment

This package is static and intentionally has no `build` script. Your repository workflow can skip its npm build step and copy the game folder directly into the Pages artifact. Publish the whole folder, including `index.html`, `backend/`, `css/`, `js/` and `vendor/`. Because asset URLs are relative, the app works under a project path such as `/Turing-Demos/ChessBotCreator/` as well as at a domain root. Do not deploy only the HTML file.

After deployment, open the game folder URL ending in `/`; GitHub Pages will serve `index.html`. The named `chess-bot-creator.html` URL remains available for direct access.

## Enable Programmer Mode

Basic/Assisted and Bare-Bones bots run in the browser. Programmer Mode does not evaluate pupil Python in the page. It sends the code and a serialisable chess position to the optional restricted Python service.

Prepare the image once:

```bash
docker pull python:3.12-alpine
```

Start the service in a separate terminal:

```bash
CHESS_BOT_ALLOWED_ORIGINS="http://localhost:8000,http://127.0.0.1:8000" \
  python backend/python_sandbox/server.py --host 127.0.0.1 --port 8765
```

Check it:

```bash
curl http://127.0.0.1:8765/health
```

The default endpoint in the Workshop is:

```text
http://127.0.0.1:8765/api/bots/python/run
```

The service uses short-lived Docker containers with network disabled, a read-only root filesystem, an unprivileged UID, capability restrictions, CPU/memory/process limits, bounded input/output and a request timeout. The service binds to loopback by default. Do not expose it directly to the public internet; follow `backend/python_sandbox/README.md` for deployment requirements.

The six progressive Python challenges are loaded from `backend/data/python_challenges.json` in Programmer Mode. Selecting a challenge loads its starter code, hint and success criteria. If the service is unreachable, the UI reports that; it does not show pretend execution success.

## Application features

### Arena

- Human vs Human, Human vs Bot and Bot vs Bot.
- Random, Strategic, Minimax and saved-bot opponents.
- Legal destination highlighting, move history, check/status display, undo, replay and promotion selection.
- Bot move explanations and block rule traces where provided by the bot.

### Bot Workshop

- **Assisted:** capture and positional preferences plus explicit defensive settings.
- **Bare-Bones:** draggable strategy chips plus an IF-rule builder for AND, OR and NOT conditions, THEN/ELSE strategies, REPEAT 1–5 and priorities. The editor state is compiled to the backend block schema and validated before saving.
- **Programmer:** Python editor, six challenge templates, hint and success criteria, and execution through the optional Python service.
- Save and load bot profiles in the current browser.

### Training and tournaments

- The Training Lab runs repeated head-to-head games against Random, Strategic or Minimax and swaps colours between games.
- The Tournament runs a round-robin between the active bot and three baseline opponents, with two games per pair and colour swaps.
- Match histories are retained for replay in the Arena.
- These are strategy simulations, not machine-learning model training.

### Curriculum

Six guided missions take pupils from board movement to bot comparison. Each mission includes learning objectives, a practical demonstration, what to do, what not to do, a rationale, activities, hints, a challenge, an independent repeat and an assessment. Progress is stored locally. The six Python code challenges are provided separately in `backend/data/python_challenges.json`.

## Data and privacy

Saved bots and mission progress are stored in the browser's `localStorage`. There are no user accounts, central database, teacher dashboard or cross-device synchronisation. Clearing browser storage removes locally saved profiles and progress.

## Main files

```text
chess-bot-creator.html            Integrated UI
backend/js/engine-adapter.js      chess.js adapter and game state
backend/js/bot-api.js             Immutable bot context and legal-move validation
backend/js/bots.js                Basic, Random, Strategic and Minimax bots
backend/js/block-interpreter.js   Validated visual-block interpreter
backend/js/workshop-adapter.js    Bare-Bones editor-to-program compiler
backend/js/python-client.js       Python service client
backend/js/simulation.js          Matches, baselines and tournaments
backend/python_sandbox/server.py Restricted Python execution service
backend/data/python_challenges.json  Six progressive Python challenges
CURRICULUM.md                     Full mission curriculum
INTEGRATION_REPORT.md             Integration decisions and status
TEST_REPORT.md                    Test evidence and unverified checks
KNOWN_ISSUES.md                   Remaining blockers and release caveats
```


## UI refresh (Years 3-6)

- **Look:** near-black with light green, Lexend font, chunky buttons. Styles are in `css/app.css`; helper-bot "Rookie" and bot avatars are in `js/ui-kit.js` (rename Rookie by changing `ROOKIE_NAME` there).
- **3D board:** `src/board3d.mjs` (Three.js) is bundled to `vendor/board3d.bundle.js` with `npm run build:vendor` (needs `npm install`). `js/board-view.js` wraps it and falls back to a flat, keyboard-accessible 2D board when WebGL is unavailable or the player toggles it off (button in the dock/top bar).
- **Tutorial:** `js/tutorial.js` is a 7-step interactive tour using the real engine and bots. It opens on first visit; the `?` button reopens it.
- **Missions:** each mission has Learn / Try it / Quiz / Teacher tabs; mission data and completion rules are unchanged.
- **Fix:** `isSquareAttacked` no longer loops forever when a queen is not on a line with the target square (regression test added).
- Do not ship `node_modules/`; only `vendor/` is needed at runtime.
