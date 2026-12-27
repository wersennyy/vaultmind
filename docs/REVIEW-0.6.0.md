# VaultMind 0.6.0 verification

## Search

Run `node scripts/smoke-model.mjs` from the plugin directory. The opt-in check uses the pinned WASM model in Node, synthetic notes and locally installed runtime files. The 89-query baseline gave the expected note first for 37/37 answerable requests and an empty list for 52/52 absent topics. Twelve additional formulations passed. The baseline helped tune the vocabulary and thresholds. These counts describe the fixtures and do not estimate accuracy on a new vault.

One word uses the local index directly. Phrases may trigger one local retry after an empty response. Suggested words must be present in the selected passage, title or heading. Existing folder, tag and privacy limits apply to both passes.

## Privacy and packaging

- The opt-in check wraps the model pipeline's fetch calls and checks origin, path, method, query parameters, authorization, cookies, bodies and synthetic markers. Six initial public model requests and zero additional fetches occurred during the remaining synthetic indexing and searches. This is scoped to the Node test pipeline. Production uses jsDelivr for the pinned runtime. Redirects, other plugins, sync, mobile devices and live Obsidian traffic fall outside this measurement.
- A failed storage read aborts activation before commands and writers are registered. Missing or invalid privacy settings in saved plugin containers pause indexing and restoration. Legacy standalone indexes are still recognized. A rename during an awaited read stops that build before the moved contents reach inference.
- Saved passages and embeddings are plaintext. Exclude sensitive folders before indexing. To remove an existing local index use **Clear index**. Synced replicas, deleted files and backups have separate retention policies.
- Local verification passed 143 plugin tests, 21 Python core tests, TypeScript, lint and the production build. Dependency checks found zero reported advisories in the pnpm audit and no OSV matches for 72 registry packages in uv.lock. The scan reflects the advisory data available at review time.
- The release allowlist is `main.js`, `manifest.json`, `styles.css`. Tests use synthetic notes. No live Obsidian UI or mobile device verification is claimed.

## Русский

На реальной модели проверены 89 исходных запросов и 12 новых формулировок. Для исходного набора нужная заметка была первой в 37 случаях, ещё в 52 случаях выдача осталась пустой. При загрузке модели тест зафиксировал шесть запросов, затем при индексации и поиске дополнительных запросов не было. В тесте среда WASM загружалась с диска. В Obsidian при первой загрузке она может скачиваться с jsDelivr.

Файл данных содержит открытые фрагменты заметок и векторы. Синхронизация может копировать эти данные. Если настройки прочитать не удалось, плагин останавливает запуск. При повреждении списка исключений требуется проверить папки и применить настройки.
