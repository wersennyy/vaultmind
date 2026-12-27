# 0.4.0 feature and security review

## Latest follow-up — 2026-12-27

The public listing now displays **Current version 0.4.1**, **Review Passed** and
**Health Excellent**. All three plugin platform CI jobs succeeded. The Python
macOS job was cancelled because GitHub could not allocate a hosted runner;
21 core Python tests passed again locally on Mac. The user's Obsidian UI feedback
is still pending. See [the full follow-up](FOLLOWUP-2026-12-27.md).
The publication-time Pending/queued records below are historical.

Released 2026-12-26: [VaultMind Local Search 0.4.0](https://github.com/wersennyy/vaultmind/releases/tag/0.4.0).
Published 0.3.1 assets remain attached to their original tag. Minimum Obsidian
version: 1.8.0. Python CLI remains 0.2.3. No dependencies or model/runtime pins changed.

## Corrected release 0.4.1

[0.4.1](https://github.com/wersennyy/vaultmind/releases/tag/0.4.1) is the current
stable Latest release, from commit `69af1a29b441c27acb701476b24cd4e58e3e8a0c`.
[Release workflow 51978972944](https://github.com/wersennyy/vaultmind/actions/runs/51978972944)
completed successfully and created
[attestation 87154804](https://github.com/wersennyy/vaultmind/attestations/87154804).
All 57 plugin tests, official lint, types and build passed again locally.
The patch removes the two optional CSS declarations described below; JavaScript,
model behavior, search-card layout and index schema remain unchanged.

All three publicly downloaded patch assets matched the local build:

| Asset | SHA-256 |
| --- | --- |
| `main.js` | `4798216b49700ddbe061798fbf57225e3fc90e6469e0e35dcb2312cad0566cfe` |
| `manifest.json` | `8e89b538a2c6c45b9feb6dbc80e87790c57a3ea7931ae7a75db4267d7ad93237` |
| `styles.css` | `469926812827b1477d8e9b6c8edf2ecf9a6802f471dbf1ce98e174a1fb07de03` |

After the refresh cooldown, Community detected 0.4.1 and queued a scan for
commit `69af1a2`. The public listing now shows **Current version 0.4.1** and
the owner dashboard says the entry is live with automated review in progress.
Review status at final verification: **Pending**, not a completed Passed score.
Windows/Ubuntu plugin and Python-core CI jobs passed for this patch; the macOS
jobs were still queued. The following 0.4.0 publication record is historical.

## CSS compatibility follow-up

The preliminary 0.4.0 Community review reported one CSS warning for optional
`box-decoration-break` and `-webkit-box-decoration-break` declarations. JavaScript
lint did not cover this CSS compatibility check. Both declarations are removed
in 0.4.1; the 0.4.0 tag/assets are retained. The corrected patch needs its own
completed review; the earlier Pending snapshot below predates this finding.

## Publication verification

Release commit: `f23e08828675299cc94418b8ae1cf5f03c72ed2c`. The
[release workflow](https://github.com/wersennyy/vaultmind/actions/runs/51978268659)
completed successfully and created
[artifact attestation 87153311](https://github.com/wersennyy/vaultmind/attestations/87153311).
The release is public, stable and marked Latest. All three published assets were
downloaded after publication and matched the local build byte-for-byte via SHA-256:

| Asset | SHA-256 |
| --- | --- |
| `main.js` | `4798216b49700ddbe061798fbf57225e3fc90e6469e0e35dcb2312cad0566cfe` |
| `manifest.json` | `214a1e4a9f7649fd0244c75cdb2c2544e485bb3c64e271ebea6de6a1bcbc417b` |
| `styles.css` | `a2fad4c49cb2122fe4c2340edb20fe2bfc0f13f29bcb97e57dd50294beccef22` |

The English/Russian Overview and the English About text were updated and verified
on the public Community listing. Community detected manifest version 0.4.0 and
queued review of commit `f23e088`; status at publication verification: **Pending**.
The public Current version field still showed 0.3.1. Its existing Passed score
must not be described as the completed 0.4.0 result.

The release commit's desktop CI passed Windows/Ubuntu plugin checks and all three
Python-core jobs. The macOS plugin job was still queued due to GitHub arm64 runner
capacity; local macOS checks passed. The older source-preparation evidence below
is retained with its original commit and scope.

## Changes and behavior

Manual entry points in commands, settings and the empty-search view open the
same indexing preview. It enumerates metadata, not contents, and shows eligible
file count, known source bytes, unknown-size count, excluded note count and
configured excluded folders. The preview and indexer share the same eligibility
predicate. Large-scope hints trigger at 1,000 eligible files or 20 MiB of known
source data. These are advisory thresholds, not memory caps or time estimates.

Start recomputes the plan, including file paths, sizes, modification times,
exclusions and the plugin's change generation. A different snapshot requires a
refreshed review and another click. Cancel, privacy recovery and unload cannot
start work from a stale button. No eligible notes is a valid explicit operation:
the UI warns that the saved index will become empty. Background indexing retains
the existing opt-in behavior and has no new recurring confirmation dialog.

Search cards retain the original score ordering, with deterministic lowercase
word matching, and add exact-word evidence, a vault-relative path and contextual
plain-text snippets. The two labels explain presence/absence of keyword evidence;
they do not certify semantic relevance or report confidence. Generated chunk
metadata is omitted from body evidence. Transient match evidence is not added to
the stored schema-1 index and queries are not persisted by these features.

## Security checks

| Concern | Implementation and evidence |
| --- | --- |
| Reading or downloading before manual confirmation | Preview accepts metadata only. Host tests observe zero note reads, model calls and saves before confirmation and after cancellation. Existing opt-in background work is separate. |
| Changed exclusions or replaced files | Start rechecks the signature; indexer still filters before reading. Tests cover equal-count file replacements, edits, exclusions and privacy recovery. Existing generation/cancellation guards remain. |
| Executing note HTML, links or images | All pieces use Obsidian text helpers and `mark` text nodes. No HTML parser, Markdown renderer, `innerHTML`, link target or image URL is created from note text. Literal `<img ... onerror=...>` tests create no image/script/link nodes. |
| Regex injection or excessive highlighting | Query strings are never compiled as regexes. Matching uses a fixed Unicode-word regex. UI and search API reject queries above 1,000 UTF-16 code units before inference. Snippet input is bounded to 8,000 characters after metadata removal, displayed text to 360, and title/heading display to 512. |
| Misleading snippet or confidence display | Highlighting uses complete case-insensitive query words, preserving punctuation and Unicode. Tests cover Cyrillic, emoji boundaries, repeated terms, generated metadata and context beyond the start of an excerpt. No confidence percentage is displayed. |
| Exclusion-name rendering | Folder entries are text, limited to ten visible entries and 200 characters each, with an omitted-count summary. Literal markup and list bounds are tested. |
| Failure or stale UI | Tests cover metadata errors, unloaded plugins, missing/cleared indexes, empty-scope confirmation and privacy changes during search. Existing cancellation, failed-save and closed-search regressions remain. |

Fresh dependency checks found **zero known npm advisories across 349 entries**
and **no OSV matches for 72 locked Python packages**. This is a known-advisory
check, not proof that dependencies or the application have no vulnerabilities.
The production build still rejects generated `eval`/`new Function` code and
requires the browser WASM runtime branch.

## Validation

- **57 plugin tests**, official Obsidian lint (zero warnings), TypeScript and production build pass locally.
- **21 Python core tests** pass locally; Python application source was not changed.
- The newly built committed bundle passes browser-only and desktop-like VM loading without native module imports or eager network requests.
- A browser layout harness generated from the real modal host fixture was checked in dark/light themes and at 390 px width: no page horizontal overflow; summary cards stack, paths truncate and controls wrap. The harness uses synthetic data and approximate host theme variables; it is not Obsidian or an Android/iOS device test.
- For source commit `59ebfb1a55263eac74df596a68e7e4d294901e17`, [CI run 51977128258](https://github.com/wersennyy/vaultmind/actions/runs/51977128258) passed all four Windows/Ubuntu plugin and Python-core jobs. Both macOS jobs were still queued at reporting time; local macOS checks above passed. The entire workflow is not marked completed while those jobs wait.

No personal vault or user's Obsidian instance was opened. Live-app and packet
capture work were excluded at the user's request. Real-device mobile behavior,
third-party theme variations, model peak RAM, uninterruptible individual WASM
calls and third-party runtime/download trust remain limitations. The existing
plaintext index may still be copied by sync/backups. This review does not promise
absolute safety or erase the limitations of earlier reviews.

## Русский

Реализованы предпросмотр ручной индексации и понятные карточки поиска.
Предпросмотр не читает заметки и не загружает модель; начало обработки требует
подтверждения актуального объёма. Подсветка вставляет обычный текст, не исполняет
HTML и не загружает изображения заметок. Проверены отмена, изменение исключений,
устаревшие результаты, пустое хранилище, длинные запросы и вредоносная разметка.

Локально прошли 57 тестов плагина, 21 Python-тест, официальный линтер, типы и
сборка. CI на Windows и Linux успешно проверил плагин и ядро Python CLI;
два задания macOS пока ожидают runner GitHub. Аудиты npm и OSV не нашли известных уязвимостей в проверенных зависимостях.
Макет проверен в светлой/тёмной темах и на узкой ширине; это не подтверждает
совместимость с реальным мобильным WebView. Версия 0.4.0 опубликована на GitHub; три файла сверены по SHA-256.
Обновлены Overview и About каталога. Review 0.4.0 пока Pending; прежний рейтинг
Passed относится к 0.3.1, а не к новому завершённому сканированию.
