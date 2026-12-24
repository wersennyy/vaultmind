from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import chromadb


def index_chunks(
    chunks: list[dict[str, Any]],
    db_path: str | Path,
    collection_name: str = "vaultmind_notes",
    embeddings: list[list[float]] | None = None,
) -> int:
    if not chunks:
        return 0

    ids = [chunk["chunk_id"] for chunk in chunks]
    if len(ids) != len(set(ids)):
        raise ValueError("В чанках есть повторяющиеся chunk_id")
    if embeddings is not None and len(embeddings) != len(chunks):
        raise ValueError("Количество embeddings должно совпадать с количеством chunks")

    client = chromadb.PersistentClient(path=str(Path(db_path).expanduser()))
    collection = client.get_or_create_collection(name=collection_name)

    documents = [chunk["text"] for chunk in chunks]
    metadatas = [
        {
            "title": chunk.get("title", ""),
            "section": chunk.get("section", ""),
            "section_path": " > ".join(chunk.get("section_path", [])),
            "path": chunk.get("path", ""),
            "links": json.dumps(chunk.get("links", []), ensure_ascii=False),
        }
        for chunk in chunks
    ]

    existing_ids = set(collection.get(include=[])["ids"])
    upsert_args = {
        "ids": ids,
        "documents": documents,
        "metadatas": metadatas,
    }
    if embeddings is not None:
        upsert_args["embeddings"] = embeddings
    collection.upsert(**upsert_args)

    stale_ids = existing_ids.difference(ids)
    if stale_ids:
        collection.delete(ids=sorted(stale_ids))

    return len(chunks)


def search_chunks(
    query: str,
    db_path: str | Path,
    limit: int = 5,
    collection_name: str = "vaultmind_notes",
    query_embedding: list[float] | None = None,
) -> list[dict[str, Any]]:
    if limit < 1:
        raise ValueError("limit должен быть больше нуля")
    if not query.strip():
        raise ValueError("Вопрос не должен быть пустым")

    client = chromadb.PersistentClient(path=str(Path(db_path).expanduser()))
    collection = client.get_or_create_collection(name=collection_name)
    if collection.count() == 0:
        return []

    query_args = {
        "n_results": limit,
        "include": ["documents", "metadatas", "distances"],
    }
    if query_embedding is not None:
        query_args["query_embeddings"] = [query_embedding]
    else:
        query_args["query_texts"] = [query]

    matches = collection.query(**query_args)
    results = []
    for chunk_id, document, metadata, distance in zip(
        matches["ids"][0],
        matches["documents"][0],
        matches["metadatas"][0],
        matches["distances"][0],
    ):
        results.append({
            "chunk_id": chunk_id,
            "text": document,
            "metadata": metadata,
            "distance": distance,
        })
    return results
