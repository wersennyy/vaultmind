# VaultMind Local Search 0.4.0

## English

- Review manual indexing before starting: eligible notes, source size, excluded folders and large-scope warnings. The preview reads metadata only.
- If files or exclusions change, review the refreshed scope before continuing. Cancel leaves the saved index untouched.
- See keyword/meaning ranking labels, note paths, text-only exact-word highlights and context around matches.
- English/Russian copy, theme-aware styling and narrow-screen layouts.
- Queries are limited to 1,000 characters before inference. Existing valid indexes are retained.

Requires Obsidian 1.8.0+. Note processing remains local; first use downloads public
model/runtime files from Hugging Face and jsDelivr. The saved index contains
plaintext excerpts and can be copied by sync/backups. Mobile remains unverified.
See [validation and security scope](https://github.com/wersennyy/vaultmind/blob/main/docs/REVIEW-0.4.0.md).

## Русский

- Предпросмотр перед ручной индексацией: число заметок, исходный размер, исключённые папки и предупреждения об объёме. Используются только метаданные.
- При изменении файлов или исключений потребуется проверить обновлённые данные. Отмена сохраняет прежний индекс.
- Карточки поиска с метками ранжирования, путями заметок, безопасной подсветкой точных слов и контекстом вокруг совпадения.
- Русский/английский интерфейс, цвета темы Obsidian и компоновка для узких экранов.
- Запросы ограничены 1000 символами до запуска модели. Старый корректный индекс сохраняется.

Требуется Obsidian 1.8.0+. Обработка локальная; при первом запуске скачиваются
общедоступные модель/runtime с Hugging Face и jsDelivr. Индекс содержит открытые
фрагменты заметок и может копироваться синхронизацией и резервными копиями.
Работа на мобильных устройствах пока не подтверждена.
