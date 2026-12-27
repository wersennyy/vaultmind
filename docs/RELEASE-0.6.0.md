# VaultMind Local Search 0.6.0

## Русский

Введите одно слово для точного поиска или вопрос для поиска по смыслу. На Mac нажмите **⌘P**, на Windows и Linux **Ctrl+P**, введите `VaultMind` и выберите **Поиск по заметкам**.

- Поиск находит слово целиком без учёта регистра. Если «асус» отсутствует, выдача пуста. Для латинского написания используйте `ASUS`.
- Для фраз плагин отсеивает слабые совпадения. При пустой выдаче он может один раз уточнить запрос по локальному словарю. Например, «вайфаю» подсказывает `Wi-Fi`. Фильтры папок и тегов действуют при обеих попытках.
- Перед первой индексацией можно проверить объём и исключения. После подтверждения и сохранения индекса с фрагментами откроется поиск, если вы начали из окна поиска.
- Если плагин не смог прочитать настройки, проверьте доступ к файлу данных и перезапустите плагин. При предупреждении о повреждённых исключениях проверьте список папок и нажмите **Применить**.
- Версию 0.5.0 можно обновить через список сторонних плагинов Obsidian. Если у вас установлена 0.2.0, сначала сохраните папку плагина вместе с `data.json` и следуйте [инструкции перехода](https://github.com/wersennyy/vaultmind/blob/main/docs/UPGRADING.md#русский).

Модель работает локально. При первой загрузке Hugging Face и jsDelivr получают сведения о подключении. Индекс содержит фрагменты заметок в открытом виде. Синхронизация и резервные копии могут их сохранять. [Проверки и ограничения](https://github.com/wersennyy/vaultmind/blob/main/docs/REVIEW-0.6.0.md).

## English

Use a single word for a whole-word match or a question for semantic search. Press **Cmd+P** on Mac or **Ctrl+P** on Windows/Linux, type `VaultMind` and select **Search notes**.

- Single terms match whole words regardless of case. Absent terms can return zero cards. Technical identifiers such as `C++` and `Wi-Fi` stay intact.
- Weak semantic neighbors are filtered. Empty phrase searches can retry once with local vocabulary hints in the same scope.
- Review scope and exclusions before first indexing. Starting from search returns you to the search field after saving a nonempty index.
- A storage read error stops activation. Check access and reload. If saved exclusions are damaged, review excluded folders and click **Apply**.
- Update 0.5.0 in place. For 0.2.0, back up the plugin directory including `data.json` and follow the [migration guide](https://github.com/wersennyy/vaultmind/blob/main/docs/UPGRADING.md#english).

Inference runs locally. Initial downloads expose connection metadata to Hugging Face and jsDelivr. Sync and backups can copy plaintext excerpts stored in the index. [Checks and limitations](https://github.com/wersennyy/vaultmind/blob/main/docs/REVIEW-0.6.0.md).
