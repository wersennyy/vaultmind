# VaultMind Local Search 0.3.1

## English

This patch addresses the Community review findings for 0.3.0 and hardens local
privacy and index handling. The minimum Obsidian version remains 1.8.0.

- Version-guard language detection; searchable settings on 1.13+ with an older-host fallback.
- Correct DOM helpers, window timers, typed text replacements and path validation.
- Pause indexing and saved results if folder exclusions are damaged. Review and Apply them in settings to resume.
- Add the official Obsidian linter to both CI and release checks.
- Python CLI 0.2.2 rejects symlinked index files and skips corrupted non-binary vectors.

Validated with 32 plugin tests, 18 Python tests, TypeScript, official linting,
production builds and real WASM inference on synthetic notes. These checks do
not replace live Obsidian, cross-platform or packet-capture testing. A new
Community score requires a completed scan; no rating is promised.

Download `main.js`, `manifest.json` and `styles.css` for manual installation,
or update through Community Plugins when the directory recognizes this release.
Note processing remains local. Initial model/runtime downloads use Hugging Face
and jsDelivr. The plaintext index can be copied by vault sync or backups.

## Русский

Исправлены замечания Community к версии 0.3.0 и обработка локального индекса.
Минимальная версия Obsidian остаётся 1.8.0. Настройки доступны поиску Obsidian
1.13+, а на старых версиях сохранён обычный интерфейс.

При повреждённых исключениях папок индексация и сохранённые результаты
блокируются: проверьте список папок и нажмите «Применить» в настройках.
В Python CLI 0.2.2 запрещены символические ссылки вместо файла индекса;
повреждённые векторы неправильного типа пропускаются без сбоя поиска.

Проверены 32 теста плагина, 18 Python-тестов, типы, официальный линтер,
сборка и настоящая WASM-модель на вымышленных заметках. Полный запуск в
Obsidian, на разных ОС и перехват трафика этими проверками не заменяются.
Новый рейтинг определит только завершённая проверка Community.

Для ручной установки нужны `main.js`, `manifest.json`, `styles.css`.
Либо обновите плагин в Community Plugins, когда каталог обнаружит выпуск.
Обработка заметок локальная; для первой загрузки используются Hugging Face
и jsDelivr. Незашифрованный индекс может копироваться синхронизацией и backup.
