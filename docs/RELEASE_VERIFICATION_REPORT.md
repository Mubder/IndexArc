# Release verification — feat/billion-dollar-upgrade

Recorded 2026-12-06 on branch `feat/billion-dollar-upgrade`. Electron no longer binds a TCP port. Playwright passed. The Rust record store compiles with MinGW.

## Commands

| Command | Result |
|---|---|
| `npm run lint` | Exit 0. `tsc --noEmit` and `tsc -p tsconfig.electron.json`. |
| `npx vitest run` | Exit 0. 88 files, 502 tests. |
| `cargo test --manifest-path crates/vault-core/Cargo.toml --lib` | Exit 0. 6 tests. rustc 1.100.1. MSVC 14.52. The Node-API module is compiled into the cdylib only. |
| `npm run build` | Exit 0. Vite production bundle, `dist/server.cjs`, `dist/parse-worker.cjs`, `dist/pdf.worker.mjs`, `dist/vault-core.node`. Manifest hashed 225 files. |
| Search for `.skip(` and `.only(` in tests | No matches. |
| `npx playwright test` | Exit 0. 6 passed (vault lifecycle and Files window). |
| `cargo test --target x86_64-pc-windows-gnu` | Exit 0. 6 tests, including the encrypted SQLite record store. |
| Electron utility process | `[backend] vault-core napi 0.1.0 ready`, then ready with no TCP listener. |

## What landed

- Kazma token scale, Lucide chrome, shared toasts, and Radix confirm, protect, and overflow menus.
- Editor surface state in three Zustand stores. `EditorPanel` reads the stores instead of a long prop list.
- Home Vault Trust card. Verify copies the newest emergency snapshot to a temp file and checks the envelope. It does not restore the live vault.
- Idempotent HTML-to-Markdown migration with a pre-migration snapshot. Underline and text color keep their words and are counted as loss.
- Shared document header. External text files stay read-only until "Enable disk editing".
- CodeMirror 6 node view for fenced blocks, wikilink backlinks, and a parser message check that drops tags. PDF.js is opened with `isEvalSupported: false`.
- Ghost-text keyboard handling, a vault lexicon that clears on lock, and an Ollama client covered by a local mock (FIM suffix, `think: false`, abort, batched embed, cloud consent).
- Arabic six-form plurals, omnibar ranking, `indexarc capture`, a global capture shortcut, and secret expiry states.
- Typed in-process commands and a newline-framed local pipe.
- `crates/vault-core`: Argon2id, XChaCha20-Poly1305, AES-256-GCM v2 open, zeroize, mock biometric unwrap, SHA-256 checksum.
- `native/vault-core.node` loads in the utility process. Startup seals and opens one string, and the shell logs the result. A wrong AAD throws. The live vault file is still the TypeScript store.

## Still open

- The live vault file is still written by the TypeScript store. The Rust record store and the Node-API addon are tested. The addon is loaded by the utility process. The on-disk database has not been cut over.
- Express still implements the routes in memory. The Electron process does not bind a TCP port. Vitest route tests still do.
