import os
import sqlite3
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from vaultmind.indexer import index_chunks, search_chunks
from vaultmind.parser import scan_vault


class PrivacyTests(unittest.TestCase):
    def test_scanner_excludes_hidden_dependencies_and_external_symlinks(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            base = Path(temp_dir)
            vault = base / "vault"
            vault.mkdir()
            (vault / "Note.md").write_text("Public test text", encoding="utf-8")
            for name in [".obsidian", ".git", ".venv", "node_modules"]:
                folder = vault / name
                folder.mkdir()
                (folder / "private.md").write_text("Not a note", encoding="utf-8")
            external = base / "private.md"
            external.write_text("Outside vault", encoding="utf-8")
            (vault / "link.md").symlink_to(external)
            (vault / "linked-folder").symlink_to(base, target_is_directory=True)
            self.assertEqual([note["title"] for note in scan_vault(vault)], ["Note"])

    def test_new_index_file_is_owner_only_on_posix(self):
        if os.name != "posix":
            self.skipTest("POSIX permissions only")
        with tempfile.TemporaryDirectory() as directory:
            db = Path(directory) / "index.sqlite3"
            index_chunks([], db)
            self.assertEqual(db.stat().st_mode & 0o777, 0o600)

    def test_model_mismatch_requires_reindex_before_inference(self):
        with tempfile.TemporaryDirectory() as directory:
            db = Path(directory) / "index.sqlite3"
            index_chunks([{"chunk_id": "a", "text": "test"}], db, embeddings=[[1, 0]])
            with sqlite3.connect(db) as connection:
                connection.execute("UPDATE index_metadata SET value = ? WHERE key = ?", ("other-model", "model"))
            with patch("vaultmind.indexer._embed_texts", side_effect=AssertionError("model loaded")):
                with self.assertRaisesRegex(ValueError, "Модель индекса"):
                    search_chunks("question", db)

    def test_corrupted_vector_does_not_break_other_search_results(self):
        with tempfile.TemporaryDirectory() as directory:
            db = Path(directory) / "index.sqlite3"
            index_chunks([{"chunk_id":"bad","text":"bad"}, {"chunk_id":"good","text":"good"}],
                         db, embeddings=[[1, 0], [1, 0]])
            with sqlite3.connect(db) as connection:
                connection.execute("UPDATE chunks SET embedding = ? WHERE chunk_id = ?", (b"bad", "bad"))
            result = search_chunks("question", db, query_embedding=[1, 0])
            self.assertEqual([item["chunk_id"] for item in result], ["good"])
