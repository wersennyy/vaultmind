import tempfile
import unittest
from pathlib import Path
from typer.testing import CliRunner

from vaultmind.main import app


class CliTests(unittest.TestCase):
    def test_scan_displays_literal_note_markup_and_requires_positive_limit(self):
        with tempfile.TemporaryDirectory() as directory:
            Path(directory, "Note.md").write_text("# Note\n\n[red]literal[/red]", encoding="utf-8")
            runner = CliRunner()
            result = runner.invoke(app, ["scan", "--vault", directory])
            self.assertEqual(result.exit_code, 0, result.output)
            self.assertIn("[red]literal[/red]", result.output)
            result = runner.invoke(app, ["scan", "--vault", directory, "--limit", "0"])
            self.assertNotEqual(result.exit_code, 0)

    def test_blank_query_has_a_clear_error_without_loading_the_model(self):
        with tempfile.TemporaryDirectory() as directory:
            result = CliRunner().invoke(app, ["search", "   ", "--db", str(Path(directory, "index.sqlite3"))])
            self.assertEqual(result.exit_code, 1, result.output)
            self.assertIn("Поиск не выполнен", result.output)
            self.assertNotIn("Traceback", result.output)
