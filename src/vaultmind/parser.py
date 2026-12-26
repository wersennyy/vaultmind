from __future__ import annotations

import os
from pathlib import Path
from typing import Any

from vaultmind.chunker import DEFAULT_MAX_CHUNK_SIZE, chunk_note, extract_links
from vaultmind.presentation import terminal_text


def parse_note(file_path: Path) -> dict[str, Any]:
    try:
        content = file_path.read_text(encoding="utf-8")
    except (OSError, UnicodeError) as e:
        print(terminal_text(f"Ошибка при чтении {file_path.name}: {e}"))
        return {}

    return {
        "title": file_path.stem,
        "path": str(file_path),
        "content": content,
        "links": extract_links(content),
    }


def scan_vault(vault_path: str | Path) -> list[dict[str, Any]]:
    path = Path(vault_path).expanduser().resolve()
    if not path.is_dir():
        raise FileNotFoundError(f"Папка хранилища не найдена: {path}")

    files = []
    for directory, folders, filenames in os.walk(path, followlinks=False):
        folders[:] = sorted(
            name for name in folders
            if not name.startswith(".")
            and name not in {"node_modules", "__pycache__"}
            and not (Path(directory) / name).is_symlink()
        )
        for name in sorted(filenames):
            file = Path(directory) / name
            if name.startswith(".") or file.suffix.lower() != ".md":
                continue
            if file.is_symlink() or not file.is_file():
                continue
            # Recheck containment before reading a note.
            if path not in file.resolve().parents:
                continue
            files.append(file)
    notes = []

    for f in sorted(files):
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
