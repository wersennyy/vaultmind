# Platform validation / Проверка платформ

This page records the 0.3.1 platform pass. For subsequent 0.4.0 source changes,
see [the feature review](REVIEW-0.4.0.md).

Review date: 2026-12-26. Plugin assets: **0.3.1**. Python CLI: **0.2.3**.

## Evidence and scope

| Target | Evidence in this review | Limit |
| --- | --- | --- |
| macOS | 35 plugin tests, official lint, TypeScript and production build pass locally. All 35 tests also pass from a copied checkout with spaces and Cyrillic. 21 Python core tests pass. | Node/host fixtures, not a new live Obsidian session. |
| Windows | Plugin checks (35 tests, lint, types, build and committed assets) and Python core CI succeeded for `3bba163`. | Automated checks, not a live Obsidian session or full Python ML-stack validation. |
| Linux | Plugin checks (35 tests, lint, types, build and committed assets) and Python core CI succeeded for `3bba163`. | Automated checks, not a live Obsidian session or full Python ML-stack validation. |
| Android | Committed bundle evaluates without Node globals or native imports in a VM. Shared vault-path, settings and index tests pass. | No Android device/WebView execution, touch/keyboard layout, downloads, inference memory or suspension/resume test. |
| iOS/iPadOS | Same browser-only bundle evaluation and shared logic checks. | No Safari/WKWebView execution or device inference. Older JavaScript engines are not certified. |

The only Obsidian API used by the bundle evaluation test is a minimal class shim.
It loads the real committed `main.js`, including Transformers.js dependencies,
and rejects native imports and eager fetch calls. It does **not** call plugin
lifecycle methods or perform inference. Other host tests use a fake local model.
These are different checks; neither is a complete mobile test.

CI for source commit `3bba16363d3e49e59c12e721b88d351a19fcf55a`:
[run 51974823304](https://github.com/wersennyy/vaultmind/actions/runs/51974823304).
Windows and Ubuntu plugin/core jobs succeeded. macOS jobs are still queued;
local macOS checks succeeded. Merely configuring a matrix is not a passed result.

## Reproduced issue and fixes

Both indexer and plugin host tests passed `new URL(...).pathname` to esbuild.
In a checkout with spaces/Cyrillic, all six indexer tests failed because the
pathname retained percent escapes. On Windows this also yields a URL-style
drive path instead of a native filesystem path. Both fixtures now use
`fileURLToPath`. The same copied-checkout test passes after the fix.

The test command now enumerates `.test.ts` files and invokes the current Node
executable with an argument array, without relying on shell glob expansion.
CI deliberately checks out the plugin into a directory containing spaces and
Cyrillic on every desktop OS. New coverage checks the shipped bundle in both
browser-only and desktop-like contexts, plus CRLF headings and source line
numbers with a Unicode/space/percent/emoji vault path. Existing validation tests
also cover Windows drive paths and UNC paths, and exclusions use CRLF input.

These changes affect tests, development tooling and documentation. No plugin
runtime source, version, manifest or release asset is changed by this review.

Python privacy fixtures now explicitly close SQLite connections after committing
their changes. The SQLite transaction context alone does not close a connection;
leaving it open can prevent temporary database deletion on Windows.

## Paths and storage

The plugin consumes vault-relative paths from the Obsidian API, with `/` as the
separator. A path such as `C:\\Vault\\Note.md` is not a valid plugin vault path;
the CLI separately accepts native OS paths via Python `pathlib`. The plugin does
not access vault files through Node `fs` or Electron APIs. Index persistence uses
the Obsidian plugin data API.

Note paths preserve case and Unicode. Folder exclusions match exact paths and
`folder/` boundaries; they are case-sensitive and do not perform Unicode
normalization. Use the spelling reported by Obsidian. Case-only filename changes
or names unsupported by a destination filesystem may cause vault-sync conflicts;
these tests do not promise to repair those conflicts. Hidden paths, traversal,
backslashes, `:`, `#`, `?` and control characters are intentionally rejected by
the existing note-path validator, even when a particular filesystem permits them.

Python creates new index files with mode `0600` on POSIX. Windows protection
depends on filesystem ACLs; `0600` is not an equivalent verified Windows ACL
guarantee. The Windows suite skips the POSIX mode assertion by design. Symlink
protection tests require permission to create symlinks. The Python matrix checks
parsing, SQLite, terminal output and supplied synthetic vectors; full dependency
installation and actual PyTorch/Sentence Transformers inference are outside it.
Python CLI is not an Android/iOS application.

## Mobile requirements and limitations

Obsidian's mobile host does not provide Node.js or Electron APIs. Application
source uses the Obsidian API and browser WASM; eager dependency loading passes
the browser-only VM check. This removes one class of startup incompatibility,
not all possible dependency or WebView problems.

The build targets ES2022. The configured ONNX runtime uses SIMD WASM with
`numThreads = 1`, which disables multithreaded inference. This avoids requiring
cross-origin isolation for WASM threading; it does not prove that a device can
load and execute the selected WASM build. Runtime JavaScript and WASM must come
from the same build. The current model/runtime pins were not changed.

First indexing requires roughly 118 MB of model data plus supporting/runtime
files. Download size is not peak RAM: model weights, WASM memory, tokenization,
embeddings and saved excerpts consume additional memory. Batch size is 16.
Inference runs on the main thread; yielding between batches does not make an
individual WASM call non-blocking. Low-memory devices may stall or terminate the
WebView. Reliable background indexing, cache persistence after OS eviction,
performance and model-download recovery are not certified on phones.

The manifest retains `isDesktopOnly: false`, which allows mobile installation;
it is not a mobile-support certification. The guide already discloses that mobile
behavior is unverified. No minimum iOS/Android version or universal RAM limit is
claimed without real-device evidence. Live Obsidian and packet-capture work were
removed from this pass at the user's request; no personal vault was opened.

## References

- [Obsidian mobile development](https://docs.obsidian.md/plugins/mobile): unavailable Node/Electron APIs and real-device testing.
- [Node file URL conversion](https://nodejs.org/api/url.html#urlfileurltopathurl-options): native drive paths and percent-decoding.
- [ONNX Runtime Web flags](https://onnxruntime.ai/docs/tutorials/web/env-flags-and-session-options.html): single-thread mode and matching WASM/runtime versions.
- [pnpm setup](https://github.com/pnpm/setup): runner support and project working directory. Pnpm 11 has no Intel macOS binary; the matrix uses `macos-latest`, not an Intel-specific runner. Intel macOS tooling was not validated.

## Русский

Локально прошли **35 тестов плагина**, линтер, типы и сборка, а также **21 тест
ядра Python CLI**. Ошибка путей в тестах воспроизведена в каталоге с пробелами и
кириллицей и исправлена. Матрица CI для Windows и Linux прошла успешно для плагина и ядра CLI.
Задания macOS пока стоят в очереди GitHub; локальные проверки Mac успешны.

На мобильных устройствах подтверждена только возможность загрузить готовую
сборку в VM без Node/Electron и без начала скачиваний. Android/iOS WebView,
память, скорость, экранная клавиатура и фоновые переходы не проверены.
Мобильную совместимость нельзя считать подтверждённой. Исходники и файлы
выпущенного плагина 0.3.1 не изменены; новый релиз для этих правок не требуется.
