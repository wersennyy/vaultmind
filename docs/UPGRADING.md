# Updating VaultMind Local Search / Обновление VaultMind Local Search

[English](#english) · [Русский](#русский) · [Full guide / Полное руководство](GUIDE.md)

## English

These steps cover updating an older plugin to **0.5.0**. Obsidian **1.8.0 or
newer** is required. Toggling a plugin reloads its installed files; it does not
download an update.

### Choose the right path

Check the version in **Settings → Community plugins → Installed plugins**.
Work in the vault where that version is installed: each vault has its own plugins.

| Installed version | Plugin folder inside the vault | Update path |
| --- | --- | --- |
| 0.2.0, named VaultMind | `.obsidian/plugins/vaultmind/` | [Move to the new ID](#from-020-move-to-the-new-id). |
| 0.2.1–0.5.0, named VaultMind Local Search | `.obsidian/plugins/vaultmind-local-search/` | [Update in place](#from-021-or-newer-update-in-place). |

If the vault uses a custom configuration folder, substitute it for `.obsidian`
in the paths below. On macOS, Finder's **Cmd+Shift+.** shows hidden folders.

### Before changing files

Disable VaultMind in Community plugins, then fully quit Obsidian. On macOS use
**Cmd+Q**; closing the window alone may leave the app running. Copy the **whole
installed plugin folder** to a backup location outside `.obsidian/plugins/`.
Keep its original name so you know which ID to restore.

The backup must include `data.json` if present: that file holds the saved index
and, in newer versions, preferences. The three release files alone are not a
data backup. The index contains note excerpts; store the backup as private note
data and do not attach it to bug reports. Sync/backups may retain older copies.
Keep this backup until the updated plugin works.

### From 0.2.1 or newer: update in place

**Through Obsidian:** after making the backup, reopen the app. In **Settings →
Community plugins**, select **Check for updates**, then **Update** next to
VaultMind Local Search. Enable it if needed and [check the result](#check-the-result).
See the [official Obsidian update instructions](https://help.obsidian.md/community-plugins#Update+plugins).

**Manual alternative:** with Obsidian still fully closed, download `main.js`,
`manifest.json` and `styles.css` from the
[0.5.0 release's Assets](https://github.com/wersennyy/vaultmind/releases/tag/0.5.0).
Replace only those three files inside `.obsidian/plugins/vaultmind-local-search/`.
Keep `data.json` and the folder itself. Open Obsidian, enable the plugin if needed,
and check the result.

Use all three files from the same release. The GitHub source-code archive is not
the installable plugin. Do not uninstall the plugin or clear its index as an
update step.

### From 0.2.0: move to the new ID

The ID changed from `vaultmind` to `vaultmind-local-search` in 0.2.1. Updating the
old entry in Obsidian does not transfer its data to the new ID. For an update to
0.5.0 that keeps the old saved index:

1. Complete [the backup steps](#before-changing-files), leaving Obsidian closed.
2. Inside `.obsidian/plugins/`, rename `vaultmind` to `vaultmind-local-search`.
   This moves the existing `data.json` with the folder; do not edit its contents.
   If the destination already exists, use the next section instead.
3. Download `main.js`, `manifest.json` and `styles.css` from the
   [0.5.0 release's Assets](https://github.com/wersennyy/vaultmind/releases/tag/0.5.0).
   Replace those three files in the renamed folder, keeping `data.json`.
   The files must sit directly in `vaultmind-local-search/`, without an extra
   nested folder. Do not change the ID inside `manifest.json`.
4. Open Obsidian. Enable **VaultMind Local Search** in Community plugins;
   enabling the old VaultMind entry is not enough. There is no need to edit
   `community-plugins.json` manually.
5. [Check the result](#check-the-result). Reassign any custom hotkeys to the new
   plugin's commands: hotkeys for the old ID are not transferred by renaming.

Version 0.2.0 had no language, folder-exclusion or automatic-update preferences.
Those use the new defaults; automatic updates start off. Review folder exclusions
before starting a new indexing run.

### If both plugin folders already exist

Disable both plugins, fully quit Obsidian and back up **both folders separately**
outside `.obsidian/plugins/`. Do not merge or overwrite their `data.json` files:
they can contain different indexes and preferences.

- To keep the newer installation's data, leave `vaultmind-local-search/` in place
  and follow the in-place update. Keep old VaultMind disabled.
- To carry over 0.2.0's data instead, move the existing `vaultmind-local-search/`
  folder to another unused location outside `plugins/`, keeping the backups
  untouched. Then follow the 0.2.0 migration,
  starting with renaming `vaultmind/`. This selects the old data, rather than
  combining the two installations.

### Check the result

1. In Community plugins, confirm **VaultMind Local Search — 0.5.0** is enabled.
2. Open the command palette with **Cmd+P** on macOS or **Ctrl+P** on Windows/Linux
   and type `VaultMind`. Open **Search notes** (Russian: **Поиск по заметкам**).
3. In the plugin settings, check the index status and any saved preferences.
   A valid compatible index can be reused; rebuilding it solely because of the
   upgrade is not required. Run **Update index / Обновить индекс** if the index is
   missing or needs to catch up with changed notes, after checking exclusions.

The plugin validates saved indexes, including the model and revision. It does
not use invalid or incompatible data, and it filters passages that are no longer
eligible under the current privacy rules. Older valid plain indexes are read
directly and wrapped with preferences on the next save; an upgrade alone does
not require manually converting `data.json`.

| Symptom | What to check |
| --- | --- |
| Still shows 0.2.0 | Check the active vault and folder. All three 0.5.0 release files must be in `vaultmind-local-search/`. Fully quit and reopen Obsidian. |
| No VaultMind commands | Enable **VaultMind Local Search**, then reopen the palette and type `VaultMind`. The displayed command language follows the plugin's language setting. |
| Index is missing | Confirm the original `data.json` is in the new folder; keep the backup. If it is invalid or incompatible, check exclusions and build a new index. |

### Restore the previous installation

Disable the updated plugin and fully quit Obsidian. Move its current folder to a
separate location outside `plugins/` to keep any newer data. Restore the **whole
original backup folder**, with its original name, to `.obsidian/plugins/`.
Reopen Obsidian and enable the restored plugin. For 0.2.0 this is **VaultMind** in
`vaultmind/`; for 0.2.1 or later it is **VaultMind Local Search** in
`vaultmind-local-search/`. Restore code and data together, without mixing releases.

## Русский

Инструкция для перехода со старого плагина на **0.5.0**. Нужен Obsidian **1.8.0
или новее**. Выключение и включение плагина перезагружает установленные файлы,
но не скачивает обновление.

### Выбери свой вариант

Посмотри версию в **Настройки → Сторонние плагины → Установленные плагины**.
Работай с тем хранилищем, где она установлена: у каждого хранилища свои плагины.

| Установленная версия | Папка плагина внутри хранилища | Как обновить |
| --- | --- | --- |
| 0.2.0, название VaultMind | `.obsidian/plugins/vaultmind/` | [Перейти на новый ID](#переход-с-020-на-новый-id). |
| 0.2.1–0.5.0, название VaultMind Local Search | `.obsidian/plugins/vaultmind-local-search/` | [Обновить в той же папке](#обновление-с-021-и-новее). |

Если для хранилища выбрана другая служебная папка, подставь её вместо `.obsidian`
в путях ниже. В Finder на Mac скрытые папки показывает **Cmd+Shift+.**.

### Перед изменением файлов

Отключи VaultMind в сторонних плагинах, затем полностью закрой Obsidian. На Mac
используй **Cmd+Q**: закрытие окна может оставить приложение работающим.
Скопируй **всю установленную папку плагина** в резервную папку вне
`.obsidian/plugins/`. Сохрани её исходное название, чтобы понимать, какой ID
восстанавливать.

В копии должен быть `data.json`, если он существует: там находятся индекс, а в
новых версиях ещё и настройки. Только три файла релиза не являются резервной
копией данных. Индекс содержит фрагменты заметок — храни копию как личные данные
и не прикладывай её к сообщениям об ошибках. В синхронизации и резервных копиях
могут оставаться старые экземпляры. Сохраняй резервную папку, пока не убедишься,
что обновление работает.

### Обновление с 0.2.1 и новее

**Через Obsidian:** после резервного копирования открой приложение. В
**Настройки → Сторонние плагины** нажми **Проверить обновления / Check for updates**,
затем **Обновить / Update** рядом с VaultMind Local Search. При необходимости
включи плагин и [проверь результат](#проверка-результата).
См. [официальную инструкцию Obsidian](https://help.obsidian.md/community-plugins#Update+plugins).

**Вручную:** пока Obsidian полностью закрыт, скачай `main.js`, `manifest.json` и
`styles.css` из раздела **Assets**
[релиза 0.5.0](https://github.com/wersennyy/vaultmind/releases/tag/0.5.0).
Замени только эти три файла в `.obsidian/plugins/vaultmind-local-search/`.
Сохрани `data.json` и саму папку. Открой Obsidian, при необходимости включи
плагин и проверь результат.

Все три файла должны быть из одного релиза. Архив исходного кода GitHub не
подходит для установки плагина. Удалять плагин через **Удалить / Uninstall** или
очищать индекс для обновления не нужно.

### Переход с 0.2.0 на новый ID

В версии 0.2.1 идентификатор изменился с `vaultmind` на `vaultmind-local-search`.
Обновление старой записи в Obsidian не переносит её данные под новый ID.
Чтобы перейти на 0.5.0 и сохранить старый индекс:

1. Выполни [подготовку и резервное копирование](#перед-изменением-файлов).
   Оставь Obsidian закрытым.
2. Внутри `.obsidian/plugins/` переименуй `vaultmind` в `vaultmind-local-search`.
   Существующий `data.json` переместится вместе с папкой; его содержимое менять
   не нужно. Если папка назначения уже есть, сначала прочитай следующий раздел.
3. Скачай `main.js`, `manifest.json` и `styles.css` из раздела **Assets**
   [релиза 0.5.0](https://github.com/wersennyy/vaultmind/releases/tag/0.5.0).
   Замени эти три файла в переименованной папке, сохранив `data.json`.
   Файлы должны лежать прямо в `vaultmind-local-search/`, без лишней вложенной
   папки. ID внутри `manifest.json` менять не нужно.
4. Открой Obsidian. В сторонних плагинах включи **VaultMind Local Search**:
   включения старого VaultMind недостаточно. Редактировать
   `community-plugins.json` вручную не требуется.
5. [Проверь результат](#проверка-результата). Если были свои горячие клавиши,
   назначь их командам нового плагина: переименование не переносит привязки
   со старого ID.

В 0.2.0 не было настроек языка, исключений папок и автообновления. Для них
используются новые значения по умолчанию; автообновление изначально выключено.
Перед запуском новой индексации проверь исключённые папки.

### Если уже существуют обе папки плагина

Отключи оба плагина, полностью закрой Obsidian и сделай **отдельную резервную
копию каждой папки** вне `.obsidian/plugins/`. Не объединяй и не перезаписывай
их `data.json`: в них могут быть разные индексы и настройки.

- Если нужны данные новой установки, оставь `vaultmind-local-search/` на месте
  и выполни обычное обновление в той же папке. Старый VaultMind оставь отключённым.
- Если нужны именно данные 0.2.0, сначала перемести существующую папку
  `vaultmind-local-search/` в отдельное свободное место вне `plugins/`, не заменяя
  сделанные резервные копии. Затем выполни переход
  с 0.2.0, начиная с переименования `vaultmind/`. Так выбираются старые данные,
  а не объединяются две установки.

### Проверка результата

1. В сторонних плагинах должна быть включена **VaultMind Local Search — 0.5.0**.
2. Нажми **Cmd+P** на Mac или **Ctrl+P** на Windows/Linux, введи `VaultMind` и
   открой **Поиск по заметкам / Search notes**.
3. В настройках плагина проверь состояние индекса и сохранённые настройки.
   Корректный совместимый индекс можно использовать дальше — перестраивать его
   только из-за обновления не требуется. Запусти **Обновить индекс / Update index**,
   если индекса нет или нужно учесть изменения заметок, предварительно проверив
   исключённые папки.

Плагин проверяет сохранённый индекс, в том числе модель и её ревизию.
Повреждённые или несовместимые данные не используются; фрагменты, которые больше
не допускаются текущими правилами приватности, отфильтровываются. Старый корректный
индекс без контейнера настроек читается напрямую и переносится в контейнер при
следующем сохранении. Вручную преобразовывать `data.json` для обновления не нужно.

| Что произошло | Что проверить |
| --- | --- |
| По-прежнему показана 0.2.0 | Проверь активное хранилище и папку. Все три файла релиза 0.5.0 должны находиться в `vaultmind-local-search/`. Полностью закрой и снова открой Obsidian. |
| Команд VaultMind нет | Включи **VaultMind Local Search**, затем снова открой палитру и введи `VaultMind`. Язык команд зависит от настройки языка плагина. |
| Индекс не появился | Проверь, что исходный `data.json` находится в новой папке; сохрани резервную копию. Если индекс повреждён или несовместим, проверь исключения и создай новый. |

### Возврат к предыдущей установке

Отключи обновлённый плагин и полностью закрой Obsidian. Перемести его текущую
папку в отдельное место вне `plugins/`, чтобы сохранить новые данные. Восстанови
**всю исходную резервную папку** под её прежним названием в `.obsidian/plugins/`.
Открой Obsidian и включи восстановленный плагин. Для 0.2.0 это **VaultMind** в
`vaultmind/`, для 0.2.1 и новее — **VaultMind Local Search** в
`vaultmind-local-search/`. Возвращай код и данные вместе, не смешивая релизы.
