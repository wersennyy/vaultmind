# VaultMind Local Search 0.5.0

## English

Search within a folder or tag while keeping the familiar result cards.

- Pick one folder and one tag with searchable native Obsidian lists; use Reset to clear the scope.
- Include subfolders and nested tags, with case-insensitive tag matching.
- Apply filters before ranking; unknown tag metadata is disclosed, never assumed to match.
- Clear stale results after metadata/privacy changes and recheck the scope before opening a note.
- Keep valid existing indexes, the 1.8.0 minimum, model/runtime pins and English/Russian support.

Filters stay in the current search window; no query/filter history is saved.
Indexing exclusions remain the privacy control. First use still downloads public
model/runtime files from Hugging Face and jsDelivr; notes are processed locally.
Saved excerpts can be copied by sync/backups. Mobile remains unverified.

[Validation and security scope](https://github.com/wersennyy/vaultmind/blob/main/docs/REVIEW-0.5.0.md).

## Русский

Поиск внутри папки или по тегу с прежними карточками результатов.

- Выберите папку и тег через поиск вариантов Obsidian. «Сбросить» очищает область.
- Поддерживаются подпапки, вложенные теги и регистр тегов без различий.
- Фильтры применяются до ранжирования. Недоступные метаданные не считаются совпадением.
- Устаревшие результаты сбрасываются, а область повторно проверяется перед открытием заметки.
- Сохранены старый корректный индекс, Obsidian 1.8.0+, версии модели/runtime и RU/EN.

Фильтры живут только в открытом окне: история не сохраняется. Для приватных папок
по-прежнему нужны исключения индексации. Обработка локальная; первый запуск
скачивает общедоступную модель и runtime. Индекс может копироваться sync/backup.
Мобильная совместимость пока не подтверждена.
