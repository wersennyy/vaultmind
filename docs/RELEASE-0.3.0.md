# VaultMind Local Search 0.3.0

Local semantic and keyword search, with a more useful everyday workflow.

- Incremental indexing reuses unchanged embeddings. Optional automatic updates
  batch note changes after a two-second pause; automatic updates start off.
- Exclude folders, choose English or Russian, and inspect index counts and date.
- Read one best passage per note, navigate with arrow keys, and press Enter to
  open the matching heading in the current file.
- Indexing displays its stage and supports cancellation between batches.
  Failed or cancelled operations retain the previous index.
- Legacy indexes are read and migrated with preferences on the next save.
- Use the WASM-only execution provider and standard runtime. The main bundle
  no longer contains `eval()` or `new Function()`.
- Include the prepared privacy validation, Markdown parsing, and result-layout
  fixes described in CHANGELOG.md.

Update using Obsidian's Community plugins, or copy all three release assets
(`main.js`, `manifest.json`, `styles.css`) into the plugin folder. Then run
**Update index** once. Python and a terminal are not needed for plugin use.

The first run downloads a model (about 118 MB plus supporting files) from
Hugging Face and a pinned WASM runtime from jsDelivr. Note text and queries are
processed locally. Saved excerpts can be copied by vault sync and backups.

## Русский

Поиск по смыслу и словам, обновление изменённых заметок, исключения папок,
два языка интерфейса и переход к найденному разделу. Автообновление включается
в настройках и изначально выключено. Индексацию можно отменить; при ошибке
сохраняется предыдущий индекс.

Обновите плагин в Obsidian или замените три файла релиза в папке плагина.
После обновления запустите **Обновить индекс**. Для плагина не нужны Python
и терминал. Сведения о загрузках, хранении данных и проверках — в руководстве.
