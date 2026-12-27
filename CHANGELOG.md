# Changelog

## 0.6.0 (plugin)

- Stop startup on storage read errors and pause indexing if saved privacy settings are incomplete.
- Reject invalid exclusion lists and discard a file moved while indexing.
- Match a single word exactly across indexed titles, headings and passages, ignoring case.
- Show an empty result for absent words and discard stale cards when the query changes.
- Filter weak semantic results on phrases and keep passages containing every query word.
- Match technical identifiers, normalize composed Unicode and ignore generated section labels.
- Retry empty phrase searches once with local vocabulary hints and require evidence in the candidate passage.
- Consider е/ё spelling variants as partial support for longer Russian words in phrases.
- Exercise 89 baseline queries and 12 extra variations against the real WASM model in the opt-in search check.
- Skip model inference for single words and keep semantic search for phrases and questions.

Запрос из одного слова ищет его целиком без учёта регистра. Если слова нет
в выбранной области индекса, VaultMind показывает пустую выдачу.


- Show a command palette tip when enabling a fresh installation in an open vault.
- Guide the first search through a scope preview and explicit indexing confirmation.
- Open search after the first successful nonempty index started from search.
- Explain local processing, stored excerpts and initial downloads in English and Russian.

При включении VaultMind в открытом хранилище без сохранённых данных появляется
подсказка с командой поиска. После проверки объёма и подтверждения индексации
из окна первого поиска можно сразу ввести запрос.

### Upgrade guide

- Document in-place updates and migration from the 0.2.0 plugin ID with saved data.
- Cover backups, existing destination folders, verification and rollback in English/Russian.
- Correct old command names and remove advice to rebuild every valid index after upgrading.

## 0.5.0 (plugin)

- Add transient folder/tag filters with searchable Obsidian pickers and Reset.
- Apply folder boundaries and case-insensitive nested tags before ranking.
- Use metadata only for eligible indexed files; disclose unavailable tag metadata.
- Invalidate stale search results on metadata, index and privacy changes; recheck scope before opening notes.
- Keep result-card presentation, schema-1 indexes and model/runtime versions.
- Add adversarial metadata, lifetime, filter-intersection and race regression tests.

Фильтры папки и тега работают только в окне поиска. История не сохраняется;
исключения имеют приоритет. Карточки и формат индекса сохранены.

## 0.4.1 (plugin)

- Remove optional box-decoration-break declarations flagged by Community CSS compatibility checks.
- Keep the 0.4.0 indexing preview, search cards, highlights and saved-index format.

Удалены два необязательных CSS-свойства подсветки из предупреждения Community.
Функциональность 0.4.0 и формат индекса сохранены.

## 0.4.0 (plugin)

- Preview manual indexing using metadata only: eligible note count, source size, excluded folders and large-scope warnings.
- Recheck file metadata and privacy settings before starting; cancel without reading note contents.
- Explain search ranking signals, show vault-relative paths, highlight exact query words as text and center long excerpts on a match.
- Add English/Russian copy, scoped theme-aware styles and narrow-screen layout.
- Bound queries to 1,000 characters before inference; retain schema-1 index compatibility.
- Add privacy, stale-preview, cancellation, literal-HTML and rendering regressions.

Предпросмотр ручной индексации и понятные карточки поиска. Подсветка не
обрабатывает HTML заметок. Версия 0.4.0 сохраняет старый корректный индекс. Релиз 0.3.1 и его тег не изменены.

## 0.2.3 (Python CLI source update)

- Neutralize terminal control sequences in note text, paths and errors.
- Route legacy parser.py through the safe CLI renderer.
- Pass 21 Python tests, including C0/C1 and terminal-title regression checks.

## 0.3.1 (plugin) / 0.2.2 (Python CLI)

- Guard the language API by its actual Obsidian version; keep the 1.8.0 minimum.
- Adopt searchable settings on Obsidian 1.13+ while retaining older-host controls.
- Use createSpan, window timers, typed replacements and explicit control-character validation.
- Stop indexing when saved folder exclusions are damaged until the user reapplies them.
- Reject symlinked Python index files and skip non-binary vectors in damaged SQLite data.
- Add official Obsidian linting to CI and release checks, including deprecated API checks.
- Pin a patched minimatch for the lint toolchain.

Исправлены замечания Community к 0.3.0 и три воспроизведённые локальные проблемы:
сброс повреждённых исключений, запись через символическую ссылку SQLite и сбой
поиска при неверном типе сохранённого вектора.

## 0.3.0 (plugin) / 0.2.1 (Python CLI)

- Reuse unchanged embeddings and optionally update changed notes after a two-second pause.
- Add validated folder exclusions, index status, and English/Russian preferences.
- Combine semantic ranking with exact-keyword evidence.
- Navigate search results with arrow keys and open their current source heading.
- Add cancellable indexing stages and preserve the previous index after failures.
- Migrate valid legacy indexes without changing note files.
- Bundle only the WASM execution provider and select the standard non-Asyncify runtime.
- Remove generated JavaScript execution from the main bundle; document third-party canvas helpers and vault enumeration.

- Redesign the search modal with auto-height cards, bounded previews and a scrollable results list.
- Show the best passage per note and simplify Markdown snippets without rendering HTML.

- Validate chunk size, saved index paths and embedding values.
- Recover from unreadable saved indexes and open results only as existing notes.
- Add a command to clear the saved plugin index.
- Explicitly select browser WASM inference and disable model filesystem probing.
- Ignore code-fence comments when splitting notes by headings.
- Exclude hidden/dependency folders and symbolic links from Python scans.
- Create new SQLite indexes with owner-only permissions on POSIX systems.
- Reject incompatible model indexes and skip corrupted saved vectors in Python search.
- Treat note text as text rather than Rich markup in CLI output.
- Replace the redundant catalog installation card with a quick-start card.
- Document privacy limitations and security reporting.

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
