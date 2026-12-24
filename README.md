# VaultMind

VaultMind scans Markdown notes in an Obsidian vault, extracts `[[wikilinks]]`,
and splits note text into smaller chunks grouped by headings. These chunks are
the first building block for a local RAG assistant.

## Requirements

- Python 3.9 or newer
- `uv`

## Scan a vault

```bash
uv run vaultmind scan --vault "/path/to/your/vault"
```

Change how many chunks are shown:

```bash
uv run vaultmind scan --vault "/path/to/your/vault" --limit 10
```

The scan command prints the number of notes and chunks, then shows a few chunk
examples. It excludes files inside Obsidian's `.obsidian` settings directory.

Build or refresh a local ChromaDB index:

```bash
uv run vaultmind index --vault "/path/to/your/vault"
```

The index is stored under `~/Library/Application Support/VaultMind/chroma` by
default. Pass `--db` to choose another folder. Indexing uses ChromaDB's default
embedding function, which may download its model the first time it runs.

Search the index and show the closest note fragments:

```bash
uv run vaultmind search "Как проверить настройку?"
```

## Project layout

- `src/vaultmind/parser.py` reads Markdown notes and collects chunks.
- `src/vaultmind/chunker.py` splits note sections and extracts wikilinks.
- `src/vaultmind/main.py` provides the command-line interface.
- `parser.py` is a small standalone example that prints a few chunks.

Run the standalone example with an explicit vault path:

```bash
uv run parser.py "/path/to/your/vault"
```
