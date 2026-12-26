import io
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from rich.console import Console
from typer.testing import CliRunner

from vaultmind.main import app
from vaultmind.presentation import terminal_text


class TerminalTests(unittest.TestCase):
    def test_controls_are_visible_text_and_unicode_is_preserved(self):
        self.assertEqual(terminal_text("Заметка\n\tтекст"), "Заметка\n\tтекст")
        for code in [0, 7, 13, 27, 127, 155, 157]:
            self.assertEqual(terminal_text(chr(code)), f"\\x{code:02x}")

    def test_cli_does_not_emit_note_terminal_commands(self):
        with tempfile.TemporaryDirectory() as directory:
            Path(directory, "Note.md").write_text("# Note\n\n\x1b]0;synthetic-title\x07", encoding="utf-8")
            output = io.StringIO()
            with patch("vaultmind.main.console", Console(file=output, force_terminal=True)):
                result = CliRunner().invoke(app, ["scan", "--vault", directory])
            self.assertEqual(result.exit_code, 0, result.output)
            self.assertNotIn("\x1b]", output.getvalue())
            self.assertNotIn("\x07", output.getvalue())

    def test_legacy_entry_point_uses_the_safe_renderer(self):
        root = Path(__file__).resolve().parents[1]
        with tempfile.TemporaryDirectory() as directory:
            Path(directory, "Note.md").write_text("# Note\n\n\x1b]0;synthetic-title\x07", encoding="utf-8")
            result = subprocess.run([sys.executable, str(root / "parser.py"), directory],
                                    capture_output=True, env={**os.environ, "PYTHONPATH": str(root / "src")})
            self.assertEqual(result.returncode, 0, result.stderr.decode())
            self.assertNotIn(b"\x1b]", result.stdout)
            self.assertNotIn(b"\x07", result.stdout)
