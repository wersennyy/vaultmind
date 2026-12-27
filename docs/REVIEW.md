# VaultMind review / Проверка VaultMind

## 0.5.0 publication and filter validation

See [the filter security review](REVIEW-0.5.0.md) for the pre-implementation
threat model, 73 plugin tests, dependency checks and verified publication.
GitHub 0.5.0 is stable Latest; Community detection/review of this version is
not yet confirmed.
The release records below retain their historical versions and scope.

## Follow-up — 2026-12-27

The public Community listing now displays **0.4.1**, **Review Passed** and
**Health Excellent**. Plugin CI succeeded on Windows, Ubuntu and macOS. One
Python macOS CI job was cancelled by GitHub runner infrastructure; 21 Python
core tests passed again locally on Mac. See the [dated follow-up](FOLLOWUP-2026-12-27.md)
for evidence, limits and the user's not-yet-tested acceptance status.
The [folder/tag filter plan](PLAN-SEARCH-FILTERS.md) is design work only.
Earlier Pending and queued observations below are retained as history.

## 0.4.0 / 0.4.1 publication — 2026-12-26

See [the feature and security review](REVIEW-0.4.0.md) for metadata-only indexing
previews, text-only match highlighting, validation evidence and remaining limits.
Version 0.4.1 is the stable Latest GitHub release, with verified asset hashes.
It fixes the CSS compatibility warning found in the preliminary 0.4.0 review.
Community now lists Current version 0.4.1, with its automated Review Pending;
the 0.3.1 records below are historical.

## Platform review — 2026-12-26

See [PLATFORMS.md](PLATFORMS.md) for the current platform matrix, the reproduced
Windows/Unicode-checkout test issue, fixes, mobile limitations and CI evidence.
The historical checks below retain their original scope.

## Follow-up verification

The public Community listing now shows **0.3.1**, **Review Passed**, and
**Health Excellent**. GitHub CI and the release workflow for `3fad0da` succeeded.
The public release contains all three plugin assets.

Python CLI 0.2.3 additionally neutralizes C0/C1 terminal controls in note text,
paths and errors. The legacy parser uses the same safe renderer. All **21 Python
tests** pass, including terminal-control regressions. This source update does
not change plugin 0.3.1 assets or its tag. Live app, cross-platform and packet
capture limitations described below remain.

## 0.3.1 audit / Аудит 0.3.1

The completed Community review of 0.3.0 reported **Caution**, with 14 automated
findings: one unsupported-API error, eight warning instances and five other
findings. Version 0.3.0 appeared as the current directory release, but its owner-dashboard
review is marked **Failed** because of the unsupported API.
The earlier Pending observations below are historical. The final scan reproduced
`main.js` byte-for-byte, verified attestations and found no known vulnerable
dependencies or obfuscation.

| Reproduced issue | Fix and practical scope |
| --- | --- |
| Invalid persisted exclusions silently became an empty list | Pause indexing and saved results, disable automatic updates and require the user to review and Apply exclusions. This protects local privacy; no remote upload was demonstrated. |
| Python index path followed an existing symlink and could overwrite another SQLite index | Refuse existing symlinks, including dangling links, and non-file targets. This is not a defense against a concurrent local filesystem attacker or symlinked parent directories. |
| Non-binary vector data in a damaged SQLite row raised TypeError and stopped search | Skip rows with invalid vector storage types and keep valid results. |
| getLanguage requires 1.8.7, while minAppVersion is 1.8.0 | Guard with requireApiVersion; older hosts use English automatically and can explicitly select Russian. |
| DOM helper/timer/type/regex/settings findings | Use createSpan, window.setTimeout, a typed replacement callback and explicit control-character checks. Add searchable definitions on 1.13+, retaining an older-host renderer without deprecated method calls. Remove setWarning. |
| Two moderate minimatch advisories in the newly added lint toolchain | Override only eslint-plugin-n’s minimatch with the patched 11.x series. No runtime dependency changed. |

Validation: **32 plugin tests, 18 Python tests**, TypeScript and the official
Obsidian recommended lint rules (zero warnings, plus deprecated API checks).
Tests include the older 1.8.0 API fixture, modern settings controls, damaged
exclusions across restart, SQLite symlinks and malformed vectors. These host
fixtures are not real installed Obsidian versions. Real WASM inference passed
three queries against synthetic Docker/study/travel notes under Node.

A fresh npm audit found **zero advisories in 349 dependency entries**, including
development dependencies after the scoped patch. OSV found no advisory matches
for **72 Python packages**; the Python lock changed only the project version.
Selected secret/device/home-path patterns were checked across **145 historical
blobs**. Two home-path matches were the upstream Emscripten constant
`/home/web_user`, not personal paths. No credential-pattern matches or personal
Git identities were found; all commit identities used GitHub noreply. This is
a pattern scan, not proof that every possible secret is absent.

Публичный Review 0.3.0 — **Caution**; в кабинете проверка имеет статус
**Failed** из-за несовместимого API. Версия при этом указана как текущая. Исправлены
ошибка минимальной версии API, предупреждения исходников и три локальные
проблемы из таблицы. Официальный линтер теперь входит в CI и выпуск релиза.
Прошли 32 теста плагина, 18 Python-тестов, типы и линтер; настоящая WASM-модель
прошла три запроса на вымышленных заметках. npm audit и OSV не нашли известных
уязвимостей в проверенных зависимостях после исправления dev-зависимости.

No note/query upload route, application analytics, HTML rendering of note text,
shell execution or SQLite extension loading was found in the reviewed application
source. Model/runtime downloads still trust third-party code and files. Vault
enumeration remains necessary; unavailable Community malware/network scans
cannot be marked passed by changing the plugin. Plaintext indexes and backups
remain a privacy limitation. Live app testing, Windows/Linux/mobile testing and
packet capture remain outstanding. Only the next completed Community scan can
establish the new release’s rating.

## Community follow-up — 2026-12-25

The owner dashboard detected release 0.3.0 at `4ee8c07` after a manual
**Check for new releases**. The scan is still **Pending**; these results are
incomplete and do not establish a final rating:

- Verified GitHub attestations for `main.js` and `styles.css`.
- No known vulnerable dependencies found.
- No obfuscation detected.
- Vault Read through the Obsidian API passed.
- Vault enumeration remains a recommendation, as expected for indexing.
- The current behavior section does not list dynamic code execution. Source
  analysis and build verification must still finish before drawing a final conclusion.

The public About text was updated and verified. It now describes hybrid search,
optional index updates, both interface languages, model/runtime downloads and
plaintext-index sync/backup implications. The concise bilingual README was
published and verified on the public listing in both languages. There is no separate Overview field in the current listing editor.
See [listing management](https://docs.obsidian.md/community-directory/manage-entry)
and [listing contents](https://obsidian.md/help/community-directory).

The public 0.3.0 release is not a draft or prerelease. SHA-256 checks of all three
downloaded release assets matched the local files. This documentation update
does not change the plugin code, release tag, assets, guide, or design files.

### Проверка через кабинет Community — 25 декабря 2026

Кабинет обнаружил 0.3.0 (`4ee8c07`), проверка ещё **Pending**. Уже подтверждены
аттестации двух файлов, отсутствие известных уязвимых зависимостей и обфускации,
чтение через Obsidian API. Перечисление файлов осталось рекомендацией. Пункт о
динамическом коде в текущем разделе поведения не отображается, но окончательный
вывод возможен после завершения всех проверок.

Новый About сохранён и проверен на публичной странице. Краткий двуязычный README
опубликован и проверен на публичной странице на обоих языках. Отдельного поля
Overview в редакторе нет. Файлы релиза повторно сверены по SHA-256: совпадают.

## 0.3.0 follow-up

This section supersedes the older plugin runtime/test limitations below where
explicitly stated. The older source-review findings remain relevant.

- 28 JavaScript tests pass, including the actual plugin lifecycle/search-modal
  code with a fake Obsidian host and fake local model. They cover incremental
  updates, exclusions during active work, deletion, old-index migration,
  failed writes, keyboard focus, current-heading navigation and closed modals.
  This is a behavioral fixture, not a visual or live-app compatibility test.
- Type checking and the production build pass; 15 Python tests pass on Python 3.11.
- Real multilingual MiniLM inference was run with the standard WASM runtime and
  synthetic Docker, study and travel notes. Exact `docker`, a Russian container
  deployment query and a Russian exam-preparation query returned the expected
  note first. This small smoke test is not a retrieval-quality benchmark.
- The model test uses Node with installed copies of the same pinned runtime
  files; production downloads those runtime files in Obsidian's WebView.
- `pnpm audit` reports no known vulnerabilities in 108 dependency entries.
- Automatic updates default off, inference uses one WASM thread, and cancelled
  or failed work does not start an automatic retry loop.

### Community scorecard findings

The owner supplied the current 0.2.2 scorecard: six passed checks, one warning
and two other findings. These are automated findings, not three confirmed
vulnerabilities. Only a new Community scan can establish the 0.3.0 rating.

| Finding | 0.3.0 action / explanation |
| --- | --- |
| Dynamic code execution | Bundle only the WASM execution provider instead of the unused WebGPU/JSEP provider. Select pinned standard `ort-wasm-simd-threaded.mjs/.wasm`, rather than the Asyncify factory. The generated `main.js` has no direct `eval()` or `new Function()`; the installed standard runtime factory also has neither. The build rejects regressions in the main bundle. This is a focused check, not a proof of all dependency behavior. |
| `document.createElement` | VaultMind UI uses Obsidian helpers. Seven calls remain inside third-party ONNX/Transformers canvas and file-download helpers. They are not used to insert note HTML. Dependencies were not patched or disguised to hide this finding. |
| Vault enumeration | Required to discover Markdown notes for indexing. Uses `getMarkdownFiles()` rather than arbitrary OS directories; file paths stay local. Exclusions prevent reading/inference for their content, but enumeration still sees their paths. |
| Network requests / unrecognized WASM | Public model/runtime downloads are required at first use. Exact provider and runtime version are disclosed in code and docs. No note/query upload route is added. An unfamiliar-file disclosure is not a malware verdict. |
| Malware / network scan unavailable | Service-side scan availability; no claim that these checks passed. |

The concise bilingual README is maintained in [OVERVIEW.md](OVERVIEW.md),
preserving the graphite/lime assets and linking to the full guide. The Community
editor exposes short and long descriptions, but no separate Overview field.
The public Overview includes a README excerpt; its displayed content must be
verified after the directory refreshes the repository. The long description
controls the About text and does not replace the README excerpt.

Live Obsidian testing of this new release, Windows/Linux/mobile testing, and
live network capture remain outstanding. No personal notes were used.

### Итог проверки 0.3.0

Прошли 28 тестов плагина, 15 тестов Python, проверка типов и сборка. Проверены
обновление изменённых заметок, исключения во время индексации, удаление заметок,
сохранение прежнего индекса при ошибках, клавиатура и переход к текущему заголовку.
Реальная модель с обычной WASM-средой поставила ожидаемую заметку на первое место
для трёх запросов к вымышленным данным. Это небольшая проверка под Node, а не
полный тест интерфейса Obsidian или оценка качества на большом хранилище.

Неиспользуемый WebGPU/JSEP backend исключён из сборки. Выбрана обычная закреплённая
WASM-среда вместо Asyncify; в `main.js` нет прямых `eval()` и `new Function()`.
Перечисление Markdown-файлов необходимо для индексации. Вызовы создания canvas
и элемента загрузки файла находятся в зависимостях; интерфейс VaultMind использует
помощники Obsidian. Недоступность проверки на вредоносный код или проверки сети
на стороне каталога не означает успешного прохождения этих проверок.

Новый рейтинг может подтвердить только повторная проверка Community. Краткий
двуязычный README поддерживается в `OVERVIEW.md`. В редакторе Community нет
отдельного поля Overview: основная вкладка включает отрывок README, а Long
description управляет текстом About. Результат нужно проверять на публичной
странице после обновления данных каталога.

## Earlier source review

Scope: tracked Python CLI, Obsidian plugin source, generated bundle, dependency
locks, release workflow, public documentation, and reachable Git history through
commit `695eeff`. These fixes are included in plugin 0.3.0 and CLI 0.2.1.
This is a source review and automated regression check, not a penetration-test
certificate or a guarantee against every possible leak.

## Findings and changes

| Finding | Change |
| --- | --- |
| CLI could scan dependency/hidden folders or a symlinked Markdown file outside the vault | Prune hidden/dependency folders, skip symlinks, check resolved containment. This is not a defense against a concurrent local filesystem attacker replacing a file while it is being opened. |
| New SQLite index could inherit permissive default file permissions | Create new databases with mode 0600 and new parent directories with mode 0700 on POSIX. Existing database permissions and Windows ACLs are unchanged. |
| Zero/invalid JS chunk size could make splitting loop indefinitely | Require a positive integer; add regression tests. |
| Damaged saved index/vector data was incompletely validated | Check relative note paths, duplicate IDs, vector dimensions and finite values. Recover from unreadable saved data. |
| Search opened results through link parsing | Open an existing vault file directly; skip deleted or invalid result paths. |
| Model loader relied on environment detection | Explicit WASM execution; local-model and filesystem loading disabled for the plugin. |
| Old excerpts remain in saved indexes after note edits/deletions | Add a clear-index command and document snapshot/backup limitations. |
| Comments in fenced code were interpreted as Markdown headings | Track backtick/tilde fences in both chunkers. |
| CLI output parsed note text as Rich markup | Escape note titles, paths and snippets; reject invalid scan limits. |
| Search could reuse an incompatible model index | Require model metadata to match before inference; reject corrupt stored vectors. |
| Repository dependency alerts and private reports were disabled | Enabled GitHub dependency graph, Dependabot alerts, malware alerts and private vulnerability reporting. |

## Network and data flow

The application's note/query path is local: note text goes to an on-device
embedding model; vectors are ranked locally; results are opened as vault files.
No application analytics, hosted inference endpoint, query-upload route, or
note-upload route was found in the reviewed source.

Public files are downloaded from Hugging Face and, for the browser runtime,
jsDelivr. Hugging Face may redirect downloads to its file-delivery hosts. These
services receive request metadata such as IP addresses and the names of model
files. Model downloads are not anonymous network activity. VaultMind does not
put note text or search queries in these requests. Python disables Hugging Face
telemetry and implicit account tokens; remote model code execution is disabled.
The JS bundle selects browser header behavior rather than automatic Node token
headers. The downloaded model and ONNX runtime remain trusted third-party inputs.

The local index stores plaintext excerpts, embeddings and file paths. Obsidian
Sync, other sync tools and backups can copy it if configured to include the
plugin data directory. Clearing an index does not erase backups or model caches.

## Checks performed

- 15 Python unit/CLI tests passed in a separate Python 3.11 environment using
  lightweight test dependencies. This did not install the full PyTorch stack.
- 14 JS tests passed, including indexing/search with a fake local model.
- TypeScript type checking and production build passed.
- The real search modal code was rendered in a local browser fixture with mocked
  Obsidian APIs and a fake model. Long titles, snippets and a 390px viewport
  were checked: cards did not overflow horizontally and the result list scrolled.
  This is a layout check, not a live Obsidian integration test.
- npm audit: 108 lockfile dependency entries, no known vulnerability findings.
- OSV batch query: 72 exported Python package/version entries, no advisory matches.
  These checks are point-in-time database lookups, not proofs of safe packages.
- Both pinned public model revisions resolved successfully on Hugging Face.
- 17 reachable commits / 89 unique historical file versions checked for selected
  token/private-key patterns, personal email addresses and user-home paths.
  No matches were found. Commit author/committer emails use GitHub noreply.
  Pattern scanning cannot find every possible secret or off-repository content.
- GitHub Secret scanning showed zero open and zero closed alerts. Push protection
  was enabled. GitHub feedback subscription was set to Issues, Pull requests and Releases.
- Obsidian account is linked to GitHub; action-required email notifications were
  enabled. Review of 0.2.2 was still Pending when inspected; asset attestations
  passed and the dependency check reported no vulnerable packages.

## Limits and follow-up

No real user notes were used. No packet capture of the live desktop plugin was
performed, and real model inference with these changes was not exercised. The
full Python install, Windows/Linux/mobile behavior and browser cache persistence
were not validated by these tests. A synthetic-vault live test is still needed
before treating 0.2.3 as validated in Obsidian. The review does not certify
third-party executable runtime files or all upstream dependency behavior.

The local environment initially contained Python 3.9 despite the project's
Python 3.11 requirement. Tests for the patched CLI were therefore run in an
isolated temporary Python 3.11 environment; the user's existing environment
was not replaced.

## Русский

Проверены исходники CLI и плагина, сборка, зависимости, выпуск и доступная история
Git. Исправлены выход сканера через символьные ссылки, захват служебных папок,
зависание при неверном размере фрагмента, неполная проверка индекса и векторов,
неправильный разбор заголовков внутри кода и обработка текста заметок как разметки
терминала. Добавлена очистка индекса. Точные изменения и ограничения — в таблице
выше.

В исходниках не найден маршрут отправки заметок или вопросов на сервер. Поиск
выполняется локально. При этом скачивание файлов модели и ONNX использует сеть:
провайдеры видят IP-адрес и сведения о скачиваемых файлах. Сторонние библиотеки,
скачанные модель и исполняемые компоненты остаются частью доверенной цепочки.

Индекс не зашифрован и содержит фрагменты заметок. Синхронизация и резервные копии
могут его копировать; очистка индекса не удаляет такие копии. Удалённый текст
может оставаться в старом индексе до его очистки или пересоздания.

Успешно прошли 15 Python-тестов на Python 3.11, 14 JS-тестов, проверка типов и
сборка. npm audit и OSV не нашли известных уязвимостей в проверенных версиях.
Шаблоны секретов и личных данных в доступной истории Git не найдены; это не
доказательство отсутствия всех возможных секретов.

В GitHub включены приватные обращения об уязвимостях и оповещения о зависимостях.
Уведомления Obsidian о необходимых действиях включены. Подписка на Issues,
Pull requests и Releases включена с согласия владельца.

Проверка 0.2.2 в Obsidian ещё выполнялась: подтверждения файлов прошли, известных
уязвимых зависимостей не найдено. Итоговый вердикт пока отсутствовал. Правки 0.2.3
на момент отчёта подготовлены локально и ещё не опубликованы.

Полная установка Python с PyTorch, реальное выполнение модели в Obsidian,
перехват сетевого трафика и проверка на всех ОС не проводились. Положительные
результаты этих тестов не означают, что безопасность можно гарантировать.
