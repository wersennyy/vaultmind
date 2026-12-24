import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from vaultmind.indexer import index_chunks, search_chunks


def make_chunk(chunk_id, text, embedding):
    return {
        "chunk_id": chunk_id,
        "title": chunk_id,
        "section": "Основное",
        "section_path": ["Основное"],
        "text": text,
        "raw_text": text,
        "links": ["Другая заметка"],
        "path": f"{chunk_id}.md",
        "embedding": embedding,
    }


class IndexerTests(unittest.TestCase):
    def test_hugging_face_telemetry_and_implicit_tokens_are_disabled(self):
        self.assertEqual(os.environ.get("HF_HUB_DISABLE_TELEMETRY"), "1")
        self.assertEqual(os.environ.get("HF_HUB_DISABLE_IMPLICIT_TOKEN"), "1")

    def test_index_replaces_old_rows_and_search_returns_closest_passage(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "vaultmind.sqlite3"
            first = make_chunk("old", "старый фрагмент", [0.0, 1.0])
            current = make_chunk("near", "нужный фрагмент", [1.0, 0.0])
            farther = make_chunk("far", "похожий фрагмент", [0.6, 0.8])

            self.assertEqual(index_chunks([first], db_path, embeddings=[[0.0, 1.0]]), 1)
            self.assertEqual(
                index_chunks([farther, current], db_path, embeddings=[[0.6, 0.8], [1.0, 0.0]]),
                2,
            )
            results = search_chunks("question", db_path, query_embedding=[1.0, 0.0])

        self.assertEqual([result["chunk_id"] for result in results], ["near", "far"])
        self.assertAlmostEqual(results[0]["distance"], 0.0)
        self.assertEqual(results[0]["metadata"]["path"], "near.md")
        self.assertEqual(results[0]["metadata"]["section_path"], ["Основное"])

    def test_empty_index_clears_rows_without_loading_a_model(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "vaultmind.sqlite3"
            chunk = make_chunk("note", "text", [1.0, 0.0])
            index_chunks([chunk], db_path, embeddings=[[1.0, 0.0]])
            with patch("vaultmind.indexer._embed_texts", side_effect=AssertionError("model loaded")):
                self.assertEqual(index_chunks([], db_path), 0)
                self.assertEqual(search_chunks("query", db_path), [])

    def test_rejects_duplicate_ids_and_invalid_query_options(self):
        with tempfile.TemporaryDirectory() as temp_dir:
            db_path = Path(temp_dir) / "vaultmind.sqlite3"
            same = make_chunk("same", "text", [1.0, 0.0])
            with self.assertRaisesRegex(ValueError, "повторяющиеся"):
                index_chunks([same, same], db_path, embeddings=[[1.0, 0.0], [1.0, 0.0]])
            with self.assertRaisesRegex(ValueError, "больше нуля"):
                search_chunks("query", db_path, limit=0)
            with self.assertRaisesRegex(ValueError, "не должен быть пустым"):
                search_chunks("   ", db_path)


if __name__ == "__main__":
    unittest.main()
