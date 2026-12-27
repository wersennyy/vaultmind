# Security / Безопасность

## Reporting a concern

For suspected exposure of note text, credentials, or personal data, use GitHub's
**Security → Report a vulnerability** on this repository. Do not put sensitive
content in public issues. If private reporting is unavailable, open an issue
asking for a private contact without including the details.

For ordinary bugs, use [GitHub Issues](https://github.com/wersennyy/vaultmind/issues).
Include the plugin version, Obsidian version, operating system, and a synthetic
example. Never upload your vault, `data.json`, model cache, or access tokens.
There is no promised response deadline or commercial support agreement.

## Data handling

If reading plugin storage fails, check access to the vault configuration directory and reload the plugin. A privacy reset notice requires reviewing excluded folders and selecting Apply before rebuilding. See [0.6.0 verification](docs/REVIEW-0.6.0.md).


VaultMind performs embedding inference locally. The plugin downloads public
model files from Hugging Face and may download ONNX runtime files from jsDelivr.
These providers receive download metadata such as your IP address. Note text and
queries are not included in the download URLs or request bodies by VaultMind.
The third-party model/runtime remain part of the trusted software supply chain.

The local index stores excerpts and vectors in plaintext. It is not encrypted
by VaultMind. Backups and vault sync may copy it. Deleting a note does not erase
older indexes or backups: rebuild or clear the index, and manage any synced
copies separately. The clear command does not erase the model cache or backups.

## Сообщить о проблеме

Если есть подозрение на раскрытие заметок, токенов или личных данных, используйте
**Security → Report a vulnerability** в репозитории. Не публикуйте такие данные
в открытом issue. Если приватная форма недоступна, попросите приватный контакт
через issue без подробностей проблемы.

Обычные ошибки можно сообщать в GitHub Issues. Укажите версии плагина и Obsidian,
систему и вымышленный пример. Не прикладывайте хранилище, `data.json`, кэш модели
или токены. Гарантированного срока ответа и договора коммерческой поддержки нет.

Модель работает локально. При скачивании модели и компонентов Hugging Face и
jsDelivr получают сетевые метаданные, включая IP-адрес. VaultMind не добавляет
текст заметок и вопросы в адреса и тела этих запросов. Зависимости и скачанные
модель/компоненты остаются частью доверенной цепочки программного обеспечения.

Индекс содержит фрагменты заметок и векторы в открытом виде; VaultMind его не
шифрует. Индекс может попасть в синхронизацию и резервные копии. Для обновления
используйте индексацию, для удаления — команду очистки. Удаление заметки само
по себе не удаляет старые индексы, копии в облаке или резервные копии.
