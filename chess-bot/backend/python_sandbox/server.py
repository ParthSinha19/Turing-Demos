#!/usr/bin/env python3
"""Local, Docker-isolated runner for child-authored Chess Bot Creator Python bots.

The browser app remains static. Start this optional service locally (or deploy it
behind an authenticated school service) to enable Level 3 Python execution.
User code is never executed in the service process.
"""
from __future__ import annotations

import argparse
import json
import os
import selectors
import shutil
import subprocess
import time
import threading
import uuid
from collections import defaultdict, deque
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any

MAX_BODY_BYTES = 131_072
MAX_CODE_CHARS = 8_000
MAX_LEGAL_MOVES = 256
MAX_OUTPUT_BYTES = 12_000
MAX_ERROR_BYTES = 4_000
DEFAULT_TIMEOUT_SECONDS = 2.5
RATE_LIMIT_REQUESTS = 12
RATE_LIMIT_WINDOW_SECONDS = 60
ENDPOINT = "/api/bots/python/run"
DEFAULT_ALLOWED_ORIGINS = {
    "http://localhost:8000",
    "http://127.0.0.1:8000",
    "http://localhost:5173",
    "http://127.0.0.1:5173",
}

# This trusted wrapper runs inside the container. User code receives only a
# JSON position, a small builtins allow-list and a restricted AST subset. No imports,
# attributes, file APIs, process APIs, network APIs or JavaScript bridge are provided.
RUNNER_CODE = r'''import ast
import contextlib
import json
import sys

payload = json.loads(sys.stdin.read())
sys.setrecursionlimit(200)
class OutputBuffer:
    def __init__(self, limit=2000):
        self.limit = limit
        self.parts = []
        self.size = 0
    def write(self, value):
        text = str(value)
        remaining = self.limit - self.size
        if remaining > 0:
            self.parts.append(text[:remaining])
            self.size += min(len(text), remaining)
        return len(text)
    def flush(self):
        return None
    def getvalue(self):
        return "".join(self.parts)

def safe_range(*args):
    values = range(*args)
    if len(values) > 5000:
        raise ValueError("Use a range of 5,000 items or fewer.")
    return values

output = OutputBuffer()
SAFE_BUILTINS = {
    "abs": abs, "all": all, "any": any, "bool": bool, "dict": dict,
    "enumerate": enumerate, "filter": filter, "float": float, "int": int,
    "isinstance": isinstance, "len": len, "list": list, "map": map,
    "max": max, "min": min, "range": safe_range, "reversed": reversed,
    "round": round, "set": set, "sorted": sorted, "str": str,
    "sum": sum, "tuple": tuple, "zip": zip, "print": print,
}
ALLOWED_NODES = {
    ast.Module, ast.FunctionDef, ast.arguments, ast.arg, ast.Return, ast.Expr,
    ast.Assign, ast.AugAssign, ast.For, ast.If, ast.IfExp, ast.Break,
    ast.Continue, ast.Pass, ast.BoolOp, ast.And, ast.Or, ast.UnaryOp,
    ast.Not, ast.UAdd, ast.USub, ast.BinOp, ast.Add, ast.Sub, ast.Mult,
    ast.Div, ast.FloorDiv, ast.Mod, ast.Compare, ast.Eq, ast.NotEq, ast.Lt,
    ast.LtE, ast.Gt, ast.GtE, ast.In, ast.NotIn, ast.Is, ast.IsNot,
    ast.Name, ast.Load, ast.Store, ast.Constant, ast.Subscript, ast.List,
    ast.Tuple, ast.Set, ast.Dict, ast.Call, ast.keyword, ast.ListComp,
    ast.SetComp, ast.DictComp, ast.GeneratorExp, ast.comprehension,
}
namespace = {"__builtins__": SAFE_BUILTINS, "position": payload["position"]}
try:
    with contextlib.redirect_stdout(output):
        tree = ast.parse(payload["code"], filename="<chess-bot>", mode="exec")
        function_names = {node.name for node in tree.body if isinstance(node, ast.FunctionDef)}
        allowed_calls = set(SAFE_BUILTINS) | function_names
        for node in ast.walk(tree):
            if type(node) not in ALLOWED_NODES:
                raise ValueError(f"The Python feature {type(node).__name__} is not enabled in this classroom editor.")
            if isinstance(node, ast.Name) and node.id.startswith("__"):
                raise ValueError("Names beginning with double underscores are not allowed.")
            if isinstance(node, ast.Call):
                if not isinstance(node.func, ast.Name) or node.func.id not in allowed_calls:
                    raise ValueError("Use only the provided functions and your own named helper functions.")
            if isinstance(node, ast.FunctionDef):
                if node.decorator_list or node.args.vararg or node.args.kwarg or node.args.kwonlyargs or node.args.defaults or node.args.kw_defaults:
                    raise ValueError("Decorators and advanced function arguments are not enabled.")
        if not tree.body or any(not isinstance(node, ast.FunctionDef) for node in tree.body):
            raise ValueError("Put your bot instructions inside def choose_move(position):")
        if "choose_move" not in function_names:
            raise ValueError("Define a function named choose_move(position).")
        compiled = compile(tree, "<chess-bot>", "exec")
        exec(compiled, namespace, namespace)
        chosen = namespace["choose_move"](namespace["position"])
    if isinstance(chosen, dict):
        chosen = chosen.get("uci")
    if not isinstance(chosen, str):
        raise ValueError("choose_move must return a move string such as 'e2e4'.")
    print(json.dumps({"ok": True, "move": chosen, "output": output.getvalue()[-2000:]}))
except SyntaxError as exc:
    print(json.dumps({"ok": False, "error": "Check the Python syntax on this line.", "line": exc.lineno, "output": output.getvalue()[-2000:]}))
except Exception as exc:
    message = str(exc).replace("\\n", " ")[:240]
    print(json.dumps({"ok": False, "error": f"{type(exc).__name__}: {message}", "output": output.getvalue()[-2000:]}))
'''


class RequestError(Exception):
    def __init__(self, message: str, code: str = "INVALID_REQUEST", status: int = 400):
        super().__init__(message)
        self.code = code
        self.status = status


def _is_uci(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    if len(value) == 4:
        return value[0] in "abcdefgh" and value[1] in "12345678" and value[2] in "abcdefgh" and value[3] in "12345678"
    return (
        len(value) == 5
        and value[0] in "abcdefgh" and value[1] in "12345678"
        and value[2] in "abcdefgh" and value[3] in "12345678"
        and value[4] in "qrbn"
    )


def validate_payload(payload: Any) -> tuple[str, dict[str, Any], set[str]]:
    if not isinstance(payload, dict):
        raise RequestError("Request body must be a JSON object.")
    code = payload.get("code")
    position = payload.get("position")
    if not isinstance(code, str) or not code.strip():
        raise RequestError("Add Python code before running the bot.", "EMPTY_CODE")
    if len(code) > MAX_CODE_CHARS:
        raise RequestError(f"Python code must be {MAX_CODE_CHARS} characters or fewer.", "CODE_TOO_LARGE")
    if not isinstance(position, dict):
        raise RequestError("The current chess position is missing.", "POSITION_MISSING")
    fen = position.get("fen")
    moves = position.get("legal_moves")
    board = position.get("board")
    if not isinstance(fen, str) or len(fen) > 200:
        raise RequestError("The chess position has an invalid FEN value.", "BAD_POSITION")
    if not isinstance(board, dict) or len(board) > 32:
        raise RequestError("The board snapshot is invalid.", "BAD_POSITION")
    if not isinstance(moves, list) or len(moves) > MAX_LEGAL_MOVES:
        raise RequestError("The legal-move list is invalid.", "BAD_POSITION")
    legal_uci: set[str] = set()
    for move in moves:
        if not isinstance(move, dict) or not _is_uci(move.get("uci")):
            raise RequestError("The legal-move list contains an invalid move.", "BAD_POSITION")
        legal_uci.add(move["uci"])
    if not legal_uci:
        raise RequestError("There are no legal moves in this position.", "NO_LEGAL_MOVES")
    return code, position, legal_uci


def build_docker_command(image: str, docker_path: str = "docker", container_name: str | None = None) -> list[str]:
    """Build a constrained container invocation; user code never becomes an argument."""
    command = [
        docker_path, "run", "--rm", "--interactive", "--pull=never",
        "--network", "none",
        "--memory", "96m", "--memory-swap", "96m", "--cpus", "0.50",
        "--pids-limit", "16",
        "--read-only",
        "--cap-drop", "ALL",
        "--security-opt", "no-new-privileges",
        "--user", "65534:65534",
        "--ulimit", "cpu=2:2",
        "--ulimit", "nofile=64:64",
        "--ulimit", "fsize=1048576:1048576",
        "--env", "PYTHONDONTWRITEBYTECODE=1",
        "--env", "PYTHONUNBUFFERED=1",
    ]
    if container_name:
        command.extend(["--name", container_name])
    command.extend([image, "python", "-I", "-S", "-c", RUNNER_CODE])
    return command


def _stop_container(docker_path: str, container_name: str) -> None:
    # Killing the Docker client alone does not guarantee the daemon stops the
    # container. Explicitly stop it when a run exceeds a host-side limit.
    try:
        subprocess.run([docker_path, "kill", container_name], stdout=subprocess.DEVNULL,
                       stderr=subprocess.DEVNULL, timeout=1, check=False)
    except (OSError, subprocess.TimeoutExpired):
        pass


def run_in_container(code: str, position: dict[str, Any], *, image: str | None = None,
                     docker_path: str | None = None, timeout: float = DEFAULT_TIMEOUT_SECONDS) -> dict[str, Any]:
    image = image or os.environ.get("CHESS_BOT_SANDBOX_IMAGE", "python:3.12-alpine")
    docker_path = docker_path or shutil.which("docker") or "docker"
    container_name = "chess-bot-" + uuid.uuid4().hex[:20]
    command = build_docker_command(image, docker_path, container_name)
    input_bytes = json.dumps({"code": code, "position": position}, separators=(",", ":")).encode("utf-8")
    try:
        process = subprocess.Popen(
            command,
            stdin=subprocess.PIPE,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            bufsize=0,
        )
    except FileNotFoundError as exc:
        raise RequestError("Docker is not installed or not available to this service.", "SANDBOX_UNAVAILABLE", 503) from exc
    except OSError as exc:
        raise RequestError(f"Could not start the Docker sandbox: {exc}", "SANDBOX_UNAVAILABLE", 503) from exc

    assert process.stdin is not None
    assert process.stdout is not None
    assert process.stderr is not None
    started = time.monotonic()
    selector = selectors.DefaultSelector()
    buffers: dict[str, bytearray] = {"stdout": bytearray(), "stderr": bytearray()}
    input_offset = 0
    try:
        # Use non-blocking pipe I/O so even Docker startup is covered by the
        # host-side deadline. A full input pipe cannot stall the request thread.
        os.set_blocking(process.stdin.fileno(), False)
        selector.register(process.stdin, selectors.EVENT_WRITE, "stdin")
        selector.register(process.stdout, selectors.EVENT_READ, "stdout")
        selector.register(process.stderr, selectors.EVENT_READ, "stderr")
        while selector.get_map():
            remaining = timeout - (time.monotonic() - started)
            if remaining <= 0:
                raise TimeoutError("Python bot exceeded the execution time limit.")
            events = selector.select(min(remaining, 0.1))
            if not events and process.poll() is not None:
                # The process has exited; read available EOF notifications.
                events = selector.select(0)
                if not events:
                    break
            for key, _ in events:
                name = key.data
                if name == "stdin":
                    try:
                        written = os.write(key.fileobj.fileno(), input_bytes[input_offset:input_offset + 4096])
                        input_offset += written
                    except BlockingIOError:
                        # The pipe is temporarily full; wait for the next writable event.
                        continue
                    except BrokenPipeError as exc:
                        selector.unregister(key.fileobj)
                        raise RequestError("The Docker sandbox exited before the bot started.", "SANDBOX_FAILED", 503) from exc
                    if input_offset >= len(input_bytes):
                        selector.unregister(key.fileobj)
                        key.fileobj.close()
                    continue
                chunk = os.read(key.fileobj.fileno(), 4096)
                if not chunk:
                    selector.unregister(key.fileobj)
                    continue
                buffers[name].extend(chunk)
                limit = MAX_OUTPUT_BYTES if name == "stdout" else MAX_ERROR_BYTES
                if len(buffers[name]) > limit:
                    raise RequestError("Bot output was too large. Keep print messages short.", "OUTPUT_TOO_LARGE")
        return_code = process.wait(timeout=max(0.1, timeout - (time.monotonic() - started)))
        stdout = bytes(buffers["stdout"]).decode("utf-8", errors="replace").strip()
        stderr = bytes(buffers["stderr"]).decode("utf-8", errors="replace").strip()
        if return_code != 0 and not stdout:
            raise RequestError("The Python sandbox could not complete this run.", "SANDBOX_FAILED", 503)
        try:
            result = json.loads(stdout.splitlines()[-1])
        except (json.JSONDecodeError, IndexError) as exc:
            detail = stderr[:300] or "The sandbox did not return a valid result."
            raise RequestError(detail, "SANDBOX_BAD_RESPONSE", 503) from exc
        if not isinstance(result, dict):
            raise RequestError("The Python sandbox returned an invalid result.", "SANDBOX_BAD_RESPONSE", 503)
        if stderr:
            result["runner_stderr"] = stderr[:500]
        return result
    except (TimeoutError, subprocess.TimeoutExpired) as exc:
        _stop_container(docker_path, container_name)
        if process.poll() is None:
            process.kill()
            try:
                process.wait(timeout=1)
            except subprocess.TimeoutExpired:
                pass
        raise RequestError("Your bot took too long. Try a simpler rule.", "TIME_LIMIT", 408) from exc
    except RequestError:
        # Also clean up after output limits, broken pipes and runner errors.
        if process.poll() is None:
            _stop_container(docker_path, container_name)
            process.kill()
            try:
                process.wait(timeout=1)
            except subprocess.TimeoutExpired:
                pass
        raise
    except OSError as exc:
        # Unexpected pipe/selector failures must not leave an orphaned container.
        if process.poll() is None:
            _stop_container(docker_path, container_name)
            process.kill()
            try:
                process.wait(timeout=1)
            except subprocess.TimeoutExpired:
                pass
        raise RequestError("The Python sandbox connection failed. Please try again.", "SANDBOX_IO_ERROR", 503) from exc
    finally:
        selector.close()
        for stream in (process.stdin, process.stdout, process.stderr):
            try:
                if stream and not stream.closed:
                    stream.close()
            except OSError:
                pass


class RateLimiter:
    def __init__(self, limit: int = RATE_LIMIT_REQUESTS, window: int = RATE_LIMIT_WINDOW_SECONDS):
        self.limit = limit
        self.window = window
        self.events: dict[str, deque[float]] = defaultdict(deque)

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        queue = self.events[key]
        while queue and now - queue[0] > self.window:
            queue.popleft()
        if len(queue) >= self.limit:
            return False
        queue.append(now)
        return True


class Handler(BaseHTTPRequestHandler):
    server_version = "ChessBotPythonRunner/1.0"
    rate_limiter = RateLimiter()
    sandbox_slots = threading.BoundedSemaphore(2)

    def _allowed_origins(self) -> set[str]:
        configured = os.environ.get("CHESS_BOT_ALLOWED_ORIGINS", "")
        if configured.strip():
            return {item.strip() for item in configured.split(",") if item.strip()}
        return set(DEFAULT_ALLOWED_ORIGINS)

    def _send_json(self, status: int, body: dict[str, Any]) -> None:
        raw = json.dumps(body, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(raw)))
        self.send_header("Cache-Control", "no-store")
        origin = self.headers.get("Origin")
        if origin and origin in self._allowed_origins():
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.end_headers()
        self.wfile.write(raw)

    def do_OPTIONS(self) -> None:  # noqa: N802 - stdlib handler API
        origin = self.headers.get("Origin")
        if origin and origin not in self._allowed_origins():
            self._send_json(403, {"ok": False, "code": "ORIGIN_DENIED", "error": "This site is not allowed to use the Python runner."})
            return
        self.send_response(204)
        if origin:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")
        self.send_header("Access-Control-Allow-Methods", "POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Max-Age", "600")
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        if self.path != "/health":
            self._send_json(404, {"ok": False, "error": "Not found."})
            return
        docker_available = bool(shutil.which("docker"))
        self._send_json(200 if docker_available else 503, {
            "ok": docker_available,
            "service": "chess-bot-python-runner",
            "sandbox": "docker" if docker_available else "unavailable",
        })

    def do_POST(self) -> None:  # noqa: N802
        if self.path != ENDPOINT:
            self._send_json(404, {"ok": False, "error": "Not found."})
            return
        origin = self.headers.get("Origin")
        if origin and origin not in self._allowed_origins():
            self._send_json(403, {"ok": False, "code": "ORIGIN_DENIED", "error": "This site is not allowed to use the Python runner."})
            return
        client_ip = self.client_address[0] if self.client_address else "unknown"
        if not self.rate_limiter.allow(client_ip):
            self._send_json(429, {"ok": False, "code": "RATE_LIMITED", "error": "Too many runs. Take a short break and try again."})
            return
        content_length = self.headers.get("Content-Length")
        try:
            length = int(content_length or "0")
        except ValueError:
            length = -1
        if length < 1 or length > MAX_BODY_BYTES:
            self._send_json(413, {"ok": False, "code": "BODY_TOO_LARGE", "error": "Request is empty or too large."})
            return
        try:
            payload = json.loads(self.rfile.read(length))
            code, position, legal_uci = validate_payload(payload)
            if not self.sandbox_slots.acquire(timeout=0.25):
                self._send_json(503, {"ok": False, "code": "SANDBOX_BUSY", "error": "The Python runner is busy. Try again in a moment."})
                return
            try:
                result = run_in_container(code, position)
            finally:
                self.sandbox_slots.release()
            if not result.get("ok"):
                self._send_json(200, {
                    "ok": False,
                    "code": "PYTHON_ERROR",
                    "error": str(result.get("error") or "Your bot could not run.")[:300],
                    "line": result.get("line"),
                    "output": str(result.get("output") or "")[:2000],
                })
                return
            move = result.get("move")
            if move not in legal_uci:
                self._send_json(200, {
                    "ok": False,
                    "code": "ILLEGAL_MOVE",
                    "error": "Your bot returned a move that is not in the legal-move list. Return one of the listed UCI moves.",
                    "output": str(result.get("output") or "")[:2000],
                })
                return
            self._send_json(200, {"ok": True, "move": move, "output": str(result.get("output") or "")[:2000]})
        except RequestError as exc:
            self._send_json(exc.status, {"ok": False, "code": exc.code, "error": str(exc)})
        except (json.JSONDecodeError, UnicodeDecodeError):
            self._send_json(400, {"ok": False, "code": "BAD_JSON", "error": "Send a valid JSON request."})
        except Exception:
            # Do not leak stack traces, file paths, or server internals to pupils.
            self._send_json(500, {"ok": False, "code": "SERVER_ERROR", "error": "The Python runner had a problem. Please try again."})

    def log_message(self, fmt: str, *args: Any) -> None:
        # Keep the local service log minimal; deployments should use structured logs.
        print("[python-runner] " + (fmt % args))


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Chess Bot Creator Python bots inside isolated Docker containers.")
    parser.add_argument("--host", default=os.environ.get("CHESS_BOT_BIND", "127.0.0.1"), help="Bind address (default: loopback only).")
    parser.add_argument("--port", type=int, default=int(os.environ.get("CHESS_BOT_PORT", "8765")))
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.host, args.port), Handler)
    print(f"Chess Bot Creator Python runner listening on http://{args.host}:{args.port}")
    print(f"POST endpoint: {ENDPOINT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
