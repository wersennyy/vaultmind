from __future__ import annotations

import json
import os
import sqlite3
from contextlib import closing
from pathlib import Path
from typing import Any

import numpy as np

EMBEDDING_MODEL = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
MODEL_REVISION = "e8f8c21"
COLLECTION_NAME = "vaultmind_multilingual_minilm_l12_v2"
DATABASE_FILENAME = "vaultmind.sqlite3"

_model: Any | None = None


def _get_model() -> Any:
    global _model
    if _model is None:
        from sentence_transformers import SentenceTransformer

        _model = SentenceTransformer(
            EMBEDDING_MODEL,
            device="cpu",
            revision=MODEL_REVISION,
            trust_remote_code=False,
            token=False,
        )
    return _model


def _embed_texts(texts: list[str]) -> np.ndarray:
    if not texts:
        return np.empty((0, 0), dtype=np.float32)
    embeddings = _get_model().encode(
        texts,
        batch_size=32,
        convert_to_numpy=True,
        normalize_embeddings=True,
        show_progress_bar=False,
    )
    vectors = np.asarray(embeddings, dtype=np.float32)
    if vectors.ndim != 2 or vectors.shape[0] != len(texts):
        raise ValueError("Модель вернула embeddings неожиданного размера")
    if not np.isfinite(vectors).all():
        raise ValueError("Модель вернула нечисловые embeddings")
    return vectors


def _database_file(db_path: str | Path) -> Path:
    path = Path(db_path).expanduser()
    if path.suffix.lower() in {".db", ".sqlite", ".sqlite3"}:
        database = path
    else:
        database = path / DATABASE_FILENAME
    # Do not let a substituted index path redirect writes to another database.
    # This rejects existing links, not a concurrent filesystem attacker.
    if database.is_symlink():
        raise ValueError("Файл индекса не должен быть символьной ссылкой")
    if database.exists() and not database.is_file():
        raise ValueError("Путь индекса должен указывать на обычный файл")
    database.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    # The index contains note text: new databases must not be world-readable.
    try:
        descriptor = os.open(database, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    except FileExistsError:
        pass
    else:
        os.close(descriptor)
    return database


def _connect(db_path: str | Path) -> sqlite3.Connection:
    connection = sqlite3.connect(_database_file(db_path))
    connection.row_factory = sqlite3.Row
    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS chunks (
            chunk_id TEXT PRIMARY KEY,
            text TEXT NOT NULL,
            title TEXT NOT NULL,
            section TEXT NOT NULL,
            section_path TEXT NOT NULL,
            path TEXT NOT NULL,
            links TEXT NOT NULL,
            embedding BLOB NOT NULL
        )
        """
    )
    connection.execute(
        """
        CREATE TABLE IF NOT EXISTS index_metadata (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL
        )
        """
    )
    connection.execute("PRAGMA user_version = 1")
    connection.commit()
    return connection


def _validated_vectors(
    chunks: list[dict[str, Any]],
    embeddings: list[list[float]] | None,
) -> list[np.ndarray]:
    if embeddings is None:
        matrix = _embed_texts([chunk["text"] for chunk in chunks])
    else:
        if len(embeddings) != len(chunks):
            raise ValueError("Количество embeddings должно совпадать с количеством chunks")
        matrix = np.asarray(embeddings, dtype=np.float32)

    if matrix.ndim != 2 or matrix.shape[0] != len(chunks) or matrix.shape[1] < 1:
        raise ValueError("Embeddings должны иметь одинаковый ненулевой размер")
    if not np.isfinite(matrix).all():
        raise ValueError("Embeddings должны содержать только конечные числа")
    return [np.ascontiguousarray(vector, dtype=np.float32) for vector in matrix]


def index_chunks(
    chunks: list[dict[str, Any]],
    db_path: str | Path,
    collection_name: str = COLLECTION_NAME,
    embeddings: list[list[float]] | None = None,
) -> int:
    ids = [chunk["chunk_id"] for chunk in chunks]
    if len(ids) != len(set(ids)):
        raise ValueError("В чанках есть повторяющиеся chunk_id")

    vectors = _validated_vectors(chunks, embeddings) if chunks else []
    rows = [
        (
            chunk["chunk_id"],
            chunk["text"],
            chunk.get("title", ""),
            chunk.get("section", ""),
            json.dumps(chunk.get("section_path", []), ensure_ascii=False),
            chunk.get("path", ""),
            json.dumps(chunk.get("links", []), ensure_ascii=False),
            sqlite3.Binary(vector.tobytes()),
        )
        for chunk, vector in zip(chunks, vectors)
    ]

    with closing(_connect(db_path)) as connection:
        with connection:
            connection.execute("DELETE FROM chunks")
            connection.executemany(
                """
                INSERT INTO chunks (
                    chunk_id, text, title, section, section_path, path, links, embedding
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                rows,
            )
            connection.execute(
                "INSERT OR REPLACE INTO index_metadata (key, value) VALUES (?, ?)",
                ("collection_name", collection_name),
            )
            connection.execute(
                "INSERT OR REPLACE INTO index_metadata (key, value) VALUES (?, ?)",
                ("model", f"{EMBEDDING_MODEL}@{MODEL_REVISION}"),
            )

    return len(rows)


def search_chunks(
    query: str,
    db_path: str | Path,
    limit: int = 5,
    collection_name: str = COLLECTION_NAME,
    query_embedding: list[float] | None = None,
) -> list[dict[str, Any]]:
    if limit < 1:
        raise ValueError("limit должен быть больше нуля")
    if not query.strip():
        raise ValueError("Вопрос не должен быть пустым")

    with closing(_connect(db_path)) as connection:
        metadata = connection.execute(
            "SELECT value FROM index_metadata WHERE key = ?", ("collection_name",)
        ).fetchone()
        if metadata is not None and metadata["value"] != collection_name:
            return []
        model = connection.execute(
            "SELECT value FROM index_metadata WHERE key = ?", ("model",)
        ).fetchone()
        rows = connection.execute(
            "SELECT chunk_id, text, title, section, section_path, path, links, embedding "
            "FROM chunks"
        ).fetchall()

    if not rows:
        return []

    if query_embedding is None:
        if model is None or model["value"] != f"{EMBEDDING_MODEL}@{MODEL_REVISION}":
            raise ValueError("Модель индекса изменилась. Повторно запустите vaultmind index.")
        query_vector = _embed_texts([query])[0]
    else:
        query_vector = np.asarray(query_embedding, dtype=np.float32)
    if query_vector.ndim != 1 or query_vector.size < 1 or not np.isfinite(query_vector).all():
        raise ValueError("Query embedding должен быть конечным вектором ненулевого размера")

    matching_rows: list[sqlite3.Row] = []
    vectors: list[np.ndarray] = []
    for row in rows:
        data = row["embedding"]
        if not isinstance(data, bytes) or len(data) % np.dtype(np.float32).itemsize:
            continue
        vector = np.frombuffer(data, dtype=np.float32)
        if vector.size == query_vector.size and np.isfinite(vector).all():
            matching_rows.append(row)
            vectors.append(vector)
    if not vectors:
        return []

    scores = np.vstack(vectors) @ query_vector
    order = np.argsort(-scores, kind="stable")[:limit]
    results = []
    for index in order:
        row = matching_rows[int(index)]
        results.append(
            {
                "chunk_id": row["chunk_id"],
                "text": row["text"],
                "metadata": {
                    "title": row["title"],
                    "section": row["section"],
                    "section_path": json.loads(row["section_path"]),
                    "path": row["path"],
                    "links": row["links"],
                },
                "distance": float(1.0 - scores[int(index)]),
            }
        )
    return results
