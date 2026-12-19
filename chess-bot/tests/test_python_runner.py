import importlib.util
import pathlib
import subprocess
import sys
import json
import os
import tempfile
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
SERVER_PATH = ROOT / "backend" / "python_sandbox" / "server.py"
spec = importlib.util.spec_from_file_location("chess_bot_python_runner", SERVER_PATH)
server = importlib.util.module_from_spec(spec)
assert spec and spec.loader
spec.loader.exec_module(server)


class PythonRunnerTests(unittest.TestCase):
    def setUp(self):
        self.payload = {
            "code": 'def choose_move(position):\n    return position["legal_moves"][0]["uci"]\n',
            "position": {
                "fen": "startpos-fen",
                "turn": "w",
                "board": {"e2": {"type": "p", "color": "w"}},
                "legal_moves": [{"uci": "e2e4", "is_capture": False}],
                "pieces": [],
                "in_check": False,
                "status": {"state": "active"},
                "move_number": 1,
            },
        }

    def test_valid_payload_returns_legal_move_set(self):
        code, position, legal = server.validate_payload(self.payload)
        self.assertIn("choose_move", code)
        self.assertEqual(position["turn"], "w")
        self.assertEqual(legal, {"e2e4"})

    def test_rejects_empty_code(self):
        bad = {**self.payload, "code": "  "}
        with self.assertRaises(server.RequestError) as raised:
            server.validate_payload(bad)
        self.assertEqual(raised.exception.code, "EMPTY_CODE")

    def test_rejects_oversized_code(self):
        bad = {**self.payload, "code": "x" * (server.MAX_CODE_CHARS + 1)}
        with self.assertRaises(server.RequestError) as raised:
            server.validate_payload(bad)
        self.assertEqual(raised.exception.code, "CODE_TOO_LARGE")

    def test_rejects_missing_or_invalid_legal_moves(self):
        bad = {**self.payload, "position": {**self.payload["position"], "legal_moves": [{"uci": "not-a-move"}]}}
        with self.assertRaises(server.RequestError):
            server.validate_payload(bad)

    def test_rejects_no_legal_moves(self):
        bad = {**self.payload, "position": {**self.payload["position"], "legal_moves": []}}
        with self.assertRaises(server.RequestError) as raised:
            server.validate_payload(bad)
        self.assertEqual(raised.exception.code, "NO_LEGAL_MOVES")

    def test_container_command_has_security_controls(self):
        command = server.build_docker_command("python:3.12-alpine")
        joined = " ".join(command)
        for required in ("--network none", "--read-only", "--cap-drop ALL", "--security-opt no-new-privileges", "--memory 96m", "--pids-limit 16", "--user 65534:65534"):
            self.assertIn(required, joined)
        self.assertIn("python:3.12-alpine", command)
        self.assertIn("-S", command)

    def test_trusted_runner_executes_a_safe_example_and_returns_move(self):
        request = {"code": self.payload["code"], "position": self.payload["position"]}
        result = subprocess.run(
            [sys.executable, "-I", "-S", "-c", server.RUNNER_CODE],
            input=json.dumps(request),
            text=True,
            capture_output=True,
            timeout=2,
            check=True,
        )
        payload = json.loads(result.stdout.strip().splitlines()[-1])
        self.assertTrue(payload["ok"])
        self.assertEqual(payload["move"], "e2e4")

    def test_trusted_runner_does_not_provide_import_builtin(self):
        code = "import os\ndef choose_move(position):\n    return position['legal_moves'][0]['uci']\n"
        request = {"code": code, "position": self.payload["position"]}
        result = subprocess.run(
            [sys.executable, "-I", "-S", "-c", server.RUNNER_CODE],
            input=json.dumps(request),
            text=True,
            capture_output=True,
            timeout=2,
            check=True,
        )
        payload = json.loads(result.stdout.strip().splitlines()[-1])
        self.assertFalse(payload["ok"])
        self.assertIn("Import", payload["error"])

    def test_trusted_runner_reports_syntax_error_line(self):
        code = "def choose_move(position)\n    return position['legal_moves'][0]['uci']\n"
        request = {"code": code, "position": self.payload["position"]}
        result = subprocess.run(
            [sys.executable, "-I", "-S", "-c", server.RUNNER_CODE],
            input=json.dumps(request), text=True, capture_output=True,
            timeout=2, check=True,
        )
        payload = json.loads(result.stdout.strip().splitlines()[-1])
        self.assertFalse(payload["ok"])
        self.assertEqual(payload["line"], 1)
        self.assertIn("syntax", payload["error"].lower())

    def test_trusted_runner_rejects_attribute_access(self):
        code = "def choose_move(position):\n    return position.__class__\n"
        request = {"code": code, "position": self.payload["position"]}
        result = subprocess.run(
            [sys.executable, "-I", "-S", "-c", server.RUNNER_CODE],
            input=json.dumps(request),
            text=True,
            capture_output=True,
            timeout=2,
            check=True,
        )
        payload = json.loads(result.stdout.strip().splitlines()[-1])
        self.assertFalse(payload["ok"])
        self.assertIn("Attribute", payload["error"])

    def test_all_progressive_python_challenge_templates_run(self):
        challenges = json.loads((ROOT / "backend" / "data" / "python_challenges.json").read_text(encoding="utf-8"))["challenges"]
        position = {
            "fen": "startpos-fen", "turn": "w",
            "board": {"e2": {"type": "p", "color": "w"}},
            "legal_moves": [
                {"uci": "e2e4", "from": "e2", "to": "e4", "is_capture": False, "is_safe": True,
                 "piece_under_threat": False, "gives_check": False},
                {"uci": "d4d5", "from": "d4", "to": "d5", "is_capture": True, "is_safe": True,
                 "piece_under_threat": True, "gives_check": True},
            ],
            "pieces": [], "in_check": False, "status": {"state": "active"}, "move_number": 1,
        }
        for challenge in challenges:
            with self.subTest(challenge=challenge["id"]):
                request = {"code": challenge["starter_code"], "position": position}
                result = subprocess.run(
                    [sys.executable, "-I", "-S", "-c", server.RUNNER_CODE],
                    input=json.dumps(request), text=True, capture_output=True,
                    timeout=2, check=True,
                )
                payload = json.loads(result.stdout.strip().splitlines()[-1])
                self.assertTrue(payload["ok"], payload)
                self.assertIn(payload["move"], {item["uci"] for item in position["legal_moves"]})

    def test_trusted_runner_wrapper_is_valid_python(self):
        compile(server.RUNNER_CODE, "<runner>", "exec")

    def test_run_in_container_transport_with_fake_docker_cli(self):
        # This validates the bounded stdin/stdout orchestration only. It does
        # not claim to test Docker isolation; no Docker Engine is installed here.
        with tempfile.TemporaryDirectory() as directory:
            fake_docker = pathlib.Path(directory) / "fake-docker"
            fake_docker.write_text(
                "#!/usr/bin/env python3\n"
                "import os, sys\n"
                "args = sys.argv[1:]\n"
                "if args and args[0] == 'run':\n"
                "    os.execv(sys.executable, [sys.executable, '-I', '-S', '-c', args[-1]])\n"
                "if args and args[0] == 'kill':\n"
                "    raise SystemExit(0)\n"
                "raise SystemExit(0)\n",
                encoding="utf-8",
            )
            fake_docker.chmod(0o755)
            result = server.run_in_container(
                self.payload["code"], self.payload["position"],
                docker_path=str(fake_docker), timeout=2,
            )
            self.assertTrue(result["ok"])
            self.assertEqual(result["move"], "e2e4")

    def test_rate_limiter_blocks_over_limit(self):
        limiter = server.RateLimiter(limit=2, window=60)
        self.assertTrue(limiter.allow("student-local"))
        self.assertTrue(limiter.allow("student-local"))
        self.assertFalse(limiter.allow("student-local"))


if __name__ == "__main__":
    unittest.main()
