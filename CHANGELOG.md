# Changelog

## 0.2.2

- Add a root pnpm workspace and production build command so the Community
  directory can discover the plugin build.
- Generate GitHub artifact attestations for release assets in the release workflow.
- Include the existing Obsidian `createEl` UI correction in the next release.
- Add contributor instructions and version compatibility metadata.
- Refresh bilingual documentation and project presentation.

## 0.2.1

- Give the Obsidian plugin the unique directory ID `vaultmind-local-search` and
  display name `VaultMind Local Search` to distinguish it from an existing
  Community plugin with the same ID.
- Update manual installation paths and document migration from plugin 0.2.0.

## 0.2.0

- Add an Obsidian plugin with local multilingual semantic search.
- Store the Python CLI index in SQLite instead of ChromaDB. Existing ChromaDB
  files are left untouched; run `vaultmind index` to create the new index.
- Pin the Python model revision and refuse remote model code execution.
- Disable Hugging Face Python telemetry and implicit account tokens.
- Add Python and Obsidian plugin unit tests, type checking, and release builds.
- Expand setup and privacy documentation in English and Russian.
