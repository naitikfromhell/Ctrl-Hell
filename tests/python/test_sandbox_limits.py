"""Local regression tests for the judge's bounded subprocess capture."""
import importlib.util
import os
import sys
import unittest
from pathlib import Path

spec = importlib.util.spec_from_file_location(
    "ctrlhell_exec", Path(__file__).resolve().parents[2] / "docker/judge/ctrlhell-exec.py"
)
runner = importlib.util.module_from_spec(spec)
spec.loader.exec_module(runner)


class SandboxLimitsTest(unittest.TestCase):
    def run_code(self, code, timeout=3, stdin=None):
        return runner.run_limited([sys.executable, "-c", code], os.getcwd(), timeout, stdin)

    def test_echo_with_stdin_and_stderr(self):
        code, stdout, stderr, _, timeout, overflow = self.run_code(
            "import sys; print(sys.stdin.read()); print('note', file=sys.stderr)", stdin=b"hello"
        )
        self.assertEqual((code, stdout, stderr, timeout, overflow), (0, b"hello\n", b"note\n", False, False))

    def test_combined_stream_cap(self):
        _, stdout, stderr, _, timeout, overflow = self.run_code(
            "import os; os.write(1, b'a' * 40000); os.write(2, b'b' * 40000)"
        )
        self.assertEqual(len(stdout) + len(stderr), runner.MAX_OUTPUT_BYTES)
        self.assertTrue(overflow)
        self.assertFalse(timeout)

    def test_deadline_when_program_closes_streams(self):
        _, _, _, _, timeout, overflow = self.run_code(
            "import os, time; os.close(1); os.close(2); time.sleep(10)", timeout=0.2
        )
        self.assertTrue(timeout)
        self.assertFalse(overflow)

    def test_large_input_does_not_block_output_limit(self):
        _, stdout, stderr, _, timeout, overflow = self.run_code(
            "import os; os.write(1, b'x' * 100000)", stdin=b'z' * 262144
        )
        self.assertTrue(overflow)
        self.assertFalse(timeout)
        self.assertLessEqual(len(stdout) + len(stderr), runner.MAX_OUTPUT_BYTES)


if __name__ == "__main__":
    unittest.main()
