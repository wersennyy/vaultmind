# Changelog

## 0.2.0

- Add an Obsidian plugin with local multilingual semantic search.
- Store the Python CLI index in SQLite instead of ChromaDB. Existing ChromaDB
  files are left untouched; run `vaultmind index` to create the new index.
- Pin the Python model revision and refuse remote model code execution.
- Disable Hugging Face Python telemetry and implicit account tokens.
- Add Python and Obsidian plugin unit tests, type checking, and release builds.
- Expand setup and privacy documentation in English and Russian.
