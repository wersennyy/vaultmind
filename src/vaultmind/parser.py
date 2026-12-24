from __future__ import annotations

from pathlib import Path
from typing import Any

from vaultmind.chunker import DEFAULT_MAX_CHUNK_SIZE, chunk_note, extract_links


def parse_note(file_path: Path) -> dict[str, Any]:
    try:
        content = file_path.read_text(encoding="utf-8")
    except Exception as e:
        print(f"Ошибка при чтении {file_path.name}: {e}")
        return {}

    return {
        "title": file_path.stem,
        "path": str(file_path),
        "content": content,
        "links": extract_links(content),
    }


def scan_vault(vault_path: str | Path) -> list[dict[str, Any]]:
    path = Path(vault_path).expanduser()
    if not path.exists():
        raise FileNotFoundError(f"Путь не найден: {path}")

    files = [f for f in path.glob("**/*.md") if ".obsidian" not in f.parts]
    notes = []

    for f in files:
        note = parse_note(f)
        if note:
            notes.append(note)

    return notes


def process_vault_chunks(
    vault_path: str | Path,
    max_chunk_size: int = DEFAULT_MAX_CHUNK_SIZE,
) -> list[dict[str, Any]]:
    notes = scan_vault(vault_path)
    return chunk_notes(notes, max_chunk_size=max_chunk_size)


def chunk_notes(
    notes: list[dict[str, Any]],
    max_chunk_size: int = DEFAULT_MAX_CHUNK_SIZE,
) -> list[dict[str, Any]]:
    all_chunks = []

    for note in notes:
        chunks = chunk_note(note, max_chunk_size=max_chunk_size)
        all_chunks.extend(chunks)

    return all_chunks
