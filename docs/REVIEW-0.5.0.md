# 0.5.0 filters: security and validation

Published 2026-12-27: [VaultMind Local Search 0.5.0](https://github.com/wersennyy/vaultmind/releases/tag/0.5.0).
Baseline: 0.4.1. Minimum Obsidian: 1.8.0. Python CLI: 0.2.3. No new dependencies,
model revisions, runtime downloads or index schema changes.

## Review before implementation

The design was checked before adding the feature. Main risks were filtering only
after top-N ranking, reading metadata from excluded files, interpreting labels as
HTML or regex, broadening a damaged/unknown tag scope, and showing stale results
after changes to filters, metadata, privacy settings or the index.

Implementation constraints: use existing eligible indexed paths, keep query and
scope in the modal only, filter before inference/ranking, use text-only controls,
and invalidate the current search revision before accepting another scope.

## Implementation and security results

| Concern | Behavior and verification |
| --- | --- |
| Excluded paths | Eligibility and existence are checked before metadata access. Tests observe no metadata read or suggestion for an excluded, hidden, external or missing path. |
| Folder boundaries | Literal relative path prefixes with `/` boundaries; separate root sentinel. Case is preserved. `Work` does not match `Work-other` or `work`. |
| Tags | Inline/YAML tags come from `getAllTags(getFileCache(file))`. Comparisons ignore case and match nested boundaries, not prefixes such as `#projected`. No note body is read to populate controls. |
| Missing or malformed cache | Unknown state remains distinct from an empty valid tag list. Invalid types, controls, tags over 256 code units or lists over 1,024 entries are treated as unknown, never as positive matches. The UI discloses unavailable metadata. Ordinary unfiltered search still works. |
| Untrusted labels | Folder/tag values are inserted with text helpers. Suggestion filtering uses bounded literal `includes`, never a user-created regex. Up to 50 suggestions are rendered, with searchable full values and shortened display labels. |
| Ranking | Candidate chunks are filtered before ranking and note deduplication. Empty scope never invokes the model. The saved index is not mutated. |
| Races and lifetime | A modal revision plus final catalog signature rejects stale inference. Index, exclusion, file and metadata changes clear old cards. Closing removes subscriptions and closes pickers; late form/picker events cannot read metadata or start inference. |
| Opening a note | Recheck current scope before and after the asynchronous note read. A changed tag or closed modal cannot open a stale card into another scope. |
| Persistence | Query, tag and folder selections remain in local modal closures. No extra fields are saved to settings or the schema-1 index. Existing valid indexes are retained. |

The privacy-change notification also clears cards that were already visible
when exclusions or the saved index change. This strengthens local UI privacy;
no remote note-upload route was demonstrated or added.

## Validation and practical limits

- **73 plugin tests** passed, including 16 added scope, adversarial-input and race/lifetime tests.
- Official Obsidian lint, TypeScript and production build passed. Existing bundle checks reject native module imports and eager fetch calls in browser-only/desktop-like VM evaluation.
- **21 Python core tests** passed; Python source was unchanged.
- Fresh npm audit: **zero known advisories in 349 entries**. OSV: **no matches for 72 locked Python packages**. This does not prove that all vulnerabilities are absent.
- Existing index, failure/cancellation, keyboard, old 1.8.0-host fixture and literal-HTML regressions still pass.
- CSS uses the existing theme and basic flex layout; the previously flagged `box-decoration-break` declarations remain absent. JavaScript lint is not a full CSS/WebView compatibility scan.

The user approved the illustrative filter mockup. Tests use fictional notes and
an Obsidian host fixture; no personal vault or user's Obsidian session was opened.
No live Obsidian UI, native picker-layout or real-device mobile test is claimed
for this session. The model still runs on the main thread with existing memory
and cancellation limits. Third-party downloads and plaintext-index sync/backups
remain disclosed limitations.

## Interface and compatibility

The two filter buttons open searchable native Obsidian suggestion dialogs rather
than an unbounded HTML select. This preserves the compact two-field design and
supports long lists. Reset changes only the search scope. Choosing a scope does
not start the model; the user submits the query again. Result-card title, path,
ranking labels, highlighting and excerpts are retained.

Filters limit search, not indexing. Index exclusions remain the privacy control.
There is no claim of an independently completed Community review until the
public listing or authenticated report confirms this version.

## Publication verification

Release commit: `9fa587dbf3a9ed53179e3c370a279c1b018913b7`.
[Release workflow 52088496189](https://github.com/wersennyy/vaultmind/actions/runs/52088496189)
completed successfully. Draft title, notes, tag target and asset digests were
checked before publication; published files were downloaded without credentials
and matched the local build byte-for-byte. The release is stable and marked Latest.

| Asset | SHA-256 |
| --- | --- |
| `main.js` | `c575fc8aea599e90fc6b6395cc338936ef4597ef3660c552cc03b2bb50d0b8de` |
| `manifest.json` | `a4353a1a4ce307c9391e2c93fabb3cefd39a927386ec8f1f4fec24a841163b6c` |
| `styles.css` | `3603da90a6763de9d5aae17672ac98cc8d58e0bcabcaa06765a869bac8e41beb` |

[Platform run 52088470265](https://github.com/wersennyy/vaultmind/actions/runs/52088470265)
passed the Windows/Ubuntu plugin and Python-core jobs; macOS jobs were still
queued at release verification. Local Mac checks above passed. This is not a
claim that the entire remote matrix completed successfully.

The public Community listing was fetched after GitHub publication and still
reported **Current version 0.4.1 / Review Passed**. That is the previous release,
not approval of 0.5.0. No authenticated Community owner-dashboard/browser tool
was available in this session, so catalog detection and a new 0.5.0 review are
not confirmed. The existing published release and its rating were not changed.

## Русский

Проверка безопасности дизайна проведена до реализации. Исключения имеют
приоритет, фильтры применяются до ранжирования, неизвестные теги не считаются
совпадением. Названия выводятся как текст; история запросов и фильтров не
сохраняется. Устаревшие результаты сбрасываются, подписки удаляются при закрытии.

Локально прошли 73 теста плагина, 21 Python-тест, линтер, типы и сборка. Аудиты
зависимостей не нашли известных уязвимостей в проверенных версиях. Это не
гарантия абсолютной безопасности. Проверка личного Obsidian и мобильных устройств
не проводилась. Версия 0.5.0 опубликована на GitHub, три файла проверены по SHA-256.
Windows/Linux CI успешен; macOS в CI пока в очереди. Публичный каталог ещё
показывает 0.4.1, поэтому новый Review для 0.5.0 не заявляется.
