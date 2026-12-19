# Restricted Python Bot Runner

This optional local service enables the Level 3 Python editor. It is separate from the static HTML app and is not required for Basic or Block bots.

## Why a service is required

Do not run pupil-authored Python in the browser page, in `eval`, or inside the UI's JavaScript context. This implementation sends a serialisable position to a small HTTP service. The service runs each bot in a fresh Docker container and validates the returned move against the legal-move list provided with that position. The browser validates it again and chess.js performs the final move validation.

## Requirements

- Python 3.10 or newer for the service process.
- Docker Engine installed and available to the service account.
- The configured sandbox image already pulled locally by an administrator. The per-move runner uses `--pull=never` so the request path cannot perform an unbounded image download.
- Serve the static app over HTTP, for example `python -m http.server 8000`; `file://` origins are not allowed by default.

## Start locally

From the project root, first prepare the sandbox image as an administrator:

```bash
docker pull python:3.12-alpine
```

Then start the service:

```bash
python backend/python_sandbox/server.py --host 127.0.0.1 --port 8765
```

The service listens only on loopback by default. Set the allowed UI origin(s) if the UI is served from another local port:

```bash
CHESS_BOT_ALLOWED_ORIGINS="http://localhost:8000,http://127.0.0.1:8000" \
  python backend/python_sandbox/server.py --host 127.0.0.1 --port 8765
```

The UI creates `PythonBot` with an explicit endpoint:

```js
const bot = new ChessBotPython.PythonBot({
  code: editorValue,
  endpoint: "http://127.0.0.1:8765/api/bots/python/run"
});
```

Health check:

```bash
curl http://127.0.0.1:8765/health
```

## Request contract

`POST /api/bots/python/run` with JSON:

```json
{
  "code": "def choose_move(position):\\n    return position['legal_moves'][0]['uci']\\n",
  "position": {
    "fen": "...",
    "turn": "w",
    "board": {},
    "pieces": [],
    "legal_moves": [],
    "in_check": false,
    "status": {},
    "move_number": 1
  }
}
```

Successful response:

```json
{ "ok": true, "move": "e2e4", "output": "" }
```

Errors include `code`, a child-friendly `error`, optional `line`, and bounded `output`. The endpoint accepts only a move present in the supplied legal list.

## Container restrictions

Each run uses a fresh, uniquely named container with (the service also stops the container explicitly when a host-side timeout or output limit is reached):

- `--network none`;
- a read-only root filesystem;
- non-root UID/GID 65534;
- no Linux capabilities and `no-new-privileges`;
- 96 MB memory, 0.5 CPU and 16 process limit;
- two seconds of container CPU time and a 2.5-second host-side timeout;
- bounded request, code, stdout and stderr sizes;
- a small builtins allow-list and AST restrictions that reject imports, attribute access, classes, arbitrary module-level statements, file APIs, shell, process or network APIs.

The service itself binds to `127.0.0.1` by default, checks allowed browser origins and rate-limits runs per client IP. It never exposes Docker's socket or host paths to pupil code.

## Production / school deployment notes

This is a local development runner, not a complete multi-tenant hosted platform. Before exposing it beyond loopback:

1. Put it behind authenticated school infrastructure and HTTPS.
2. Pin `CHESS_BOT_SANDBOX_IMAGE` to a verified image digest, not a floating tag.
3. Keep Docker and the host kernel patched; use a dedicated locked-down host or VM.
4. Configure exact CORS origins, request quotas and concurrency limits.
5. Add structured monitoring and an administrator-managed log-retention policy.
6. Consider an additional sandbox runtime (for example, gVisor or another hardened isolation layer) appropriate to the deployment environment.
7. Never mount the Docker socket, host directories, credentials or student files into the bot container.

The Python sandbox is not available automatically from GitHub Pages. A static site must be paired with this service or a separately operated compatible endpoint. The UI should show a clear unavailable state rather than displaying pretend execution feedback.
