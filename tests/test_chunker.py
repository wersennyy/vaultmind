import tempfile
import unittest
from pathlib import Path

from vaultmind.chunker import chunk_note, extract_links
from vaultmind.parser import scan_vault


class ChunkerTests(unittest.TestCase):
    def test_keeps_heading_hierarchy_and_wikilink_alias(self):
        note = {
            "title": "План",
            "path": "План.md",
            "content": "# Учёба\n\nТекст [[ОГЭ|экзамен]].\n\n## Информатика\n\nАлгоритмы.",
        }

        chunks = chunk_note(note)

        self.assertEqual([chunk["section"] for chunk in chunks], ["Учёба", "Учёба > Информатика"])
        self.assertEqual(chunks[0]["links"], ["ОГЭ"])
        self.assertEqual(chunks[1]["section_path"], ["Учёба", "Информатика"])

    def test_splits_long_paragraph_without_losing_text(self):
        content = "слово " * 180
        chunks = chunk_note(
            {"title": "Длинная заметка", "path": "long.md", "content": content},
            max_chunk_size=80,
        )

        self.assertGreater(len(chunks), 1)
        self.assertTrue(all(len(chunk["raw_text"]) <= 80 for chunk in chunks))
        self.assertEqual(" ".join(chunk["raw_text"] for chunk in chunks), content.strip())

    def test_ignores_obsidian_configuration_markdown(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            vault = Path(temp_dir)
            (vault / "note.md").write_text("# Note\n\nVisible", encoding="utf-8")
            config = vault / ".obsidian"
            config.mkdir()
            (config / "settings.md").write_text("Private config", encoding="utf-8")

            notes = scan_vault(vault)

        self.assertEqual([note["title"] for note in notes], ["note"])

    def test_code_fence_comments_are_not_headings(self):
        note = {"title": "Code", "path": "Code.md", "content":
                "# Real\r\n\r\nExample:\r\n\r\n```bash\r\n# comment\r\necho hi\r\n```\r\n\r\n## Next\r\n\r\nText"}
        chunks = chunk_note(note)
        self.assertEqual([chunk["section"] for chunk in chunks], ["Real", "Real > Next"])
        self.assertIn("# comment", chunks[0]["text"])

    def test_empty_note_produces_no_chunks(self):
        self.assertEqual(chunk_note({"title": "Empty", "path": "empty.md", "content": ""}), [])


if __name__ == "__main__":
    unittest.main()
