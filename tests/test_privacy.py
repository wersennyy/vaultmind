import os
import sqlite3
import tempfile
import unittest
from contextlib import closing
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
            with closing(sqlite3.connect(db)) as connection, connection:
                connection.execute("UPDATE index_metadata SET value = ? WHERE key = ?", ("other-model", "model"))
            with patch("vaultmind.indexer._embed_texts", side_effect=AssertionError("model loaded")):
                with self.assertRaisesRegex(ValueError, "Модель индекса"):
                    search_chunks("question", db)

    def test_corrupted_vector_does_not_break_other_search_results(self):
        with tempfile.TemporaryDirectory() as directory:
            db = Path(directory) / "index.sqlite3"
            index_chunks([{"chunk_id":"bad","text":"bad"}, {"chunk_id":"good","text":"good"}],
                         db, embeddings=[[1, 0], [1, 0]])
            with closing(sqlite3.connect(db)) as connection, connection:
                connection.execute("UPDATE chunks SET embedding = ? WHERE chunk_id = ?", (b"bad", "bad"))
            result = search_chunks("question", db, query_embedding=[1, 0])
            self.assertEqual([item["chunk_id"] for item in result], ["good"])

    def test_non_binary_vectors_are_skipped_without_losing_valid_results(self):
        with tempfile.TemporaryDirectory() as directory:
            db = Path(directory) / "index.sqlite3"
            index_chunks([{"chunk_id": "bad", "text": "bad"}, {"chunk_id": "good", "text": "good"}],
                         db, embeddings=[[1, 0], [1, 0]])
            for value in [123, "text", "", 1.5]:
                with self.subTest(value=value):
                    with closing(sqlite3.connect(db)) as connection, connection:
                        connection.execute("UPDATE chunks SET embedding = ? WHERE chunk_id = ?", (value, "bad"))
                    result = search_chunks("question", db, query_embedding=[1, 0])
                    self.assertEqual([item["chunk_id"] for item in result], ["good"])

    def test_index_path_cannot_redirect_writes_through_a_symlink(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "target.sqlite3"
            link = Path(directory) / "linked.sqlite3"
            index_chunks([{"chunk_id": "keep", "text": "synthetic"}], target, embeddings=[[1, 0]])
            link.symlink_to(target)
            with self.assertRaisesRegex(ValueError, "символьной ссылкой"):
                index_chunks([], link)
            self.assertEqual(len(search_chunks("question", target, query_embedding=[1, 0])), 1)
            with self.assertRaisesRegex(ValueError, "символьной ссылкой"):
                search_chunks("question", link, query_embedding=[1, 0])

    def test_dangling_index_symlink_is_rejected_without_creating_its_target(self):
        with tempfile.TemporaryDirectory() as directory:
            target = Path(directory) / "missing.sqlite3"
            link = Path(directory) / "linked.sqlite3"
            link.symlink_to(target)
            with self.assertRaisesRegex(ValueError, "символьной ссылкой"):
                index_chunks([], link)
            self.assertFalse(target.exists())
