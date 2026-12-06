# Release verification — feat/billion-dollar-upgrade

Recorded 2026-12-06 on branch `feat/billion-dollar-upgrade`. Electron no longer binds a TCP port. Playwright passed. The Rust record store compiles with MinGW.

## Commands

| Command | Result |
|---|---|
| `npm run lint` | Exit 0. `tsc --noEmit` and `tsc -p tsconfig.electron.json`. |
| `npx vitest run` | Exit 0. 86 files, 497 tests. |
| `cargo test --manifest-path crates/vault-core/Cargo.toml` | Exit 0. 5 tests. rustc 1.100.1. |
| `npm run build` | Exit 0. Vite production bundle, `dist/server.cjs`, `dist/parse-worker.cjs`, `dist/pdf.worker.mjs`. |
| Search for `.skip(` and `.only(` in tests | No matches. |
| `npx playwright test` | Exit 0. 6 passed (vault lifecycle and Files window). |
| `cargo test --target x86_64-pc-windows-gnu` | Exit 0. 6 tests, including the encrypted SQLite record store. |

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

## Still open

- A Node-API `.node` addon is not loaded. The Rust host triple is MSVC and the working C compiler is MinGW, so `vault-core` is built and tested for `x86_64-pc-windows-gnu`. The vault server stays in the Electron utility process.
- The live vault file is still written by the TypeScript store. The Rust record store is tested and has not been cut over onto existing databases.
- Express still implements the routes in memory. The Electron process does not bind a TCP port. Vitest route tests still do.
