# Autonomous decisions

Decisions made while executing `docs/INDEXARC_MASTER_PLAN.md` without stopping for a preference question. Fallback entries appear only after three distinct attempts fail.

## 2026-12-06 — Phase 0 toolchain snapshot

- Branch `feat/billion-dollar-upgrade` was created from `main` at `3bd4aea`. The tracked tree was clean, so no pre-upgrade snapshot commit was required.
- Vault JSON copies (not SQLite) were stored under `tmp/pre-upgrade-vault-backup/20261206-024115/`. `tmp/` stays gitignored.
- Node `v26.13.1`, npm `11.20.0`. `rustc`, `cargo`, `cl`, `clang`, and `cc` are not on PATH.
- Ollama answers on `127.0.0.1:11434`. Installed models: `gemma3:4b`, `qwen3:4b`, `qwen3.5:4b`, `nexuz/qwen3.5-agent:4b`, `SparkLLM/Spark-X2.6-4B:latest`, `llama3.2:latest`, `bge-m3:latest`, `qwen2.5:7b`. The plan's small coder, prose, and embedding tags are not installed. Phase 3 will prefer those tags and fall back to an installed local model when a tag is missing. No model pull during Phase 0.
- `npm run lint` (`tsc --noEmit` and `tsc -p tsconfig.electron.json`) exited 0.
- Baseline `npx vitest run`: 67 files, 461 tests, all passed.

## 2026-12-06 — SQLCipher and Express

- `rustc` 1.100.1 was installed with `rustup-init -y`. `cl`, `clang`, and `cc` are still absent, so vendored SQLCipher and `rusqlite` with the `bundled` feature cannot be compiled. `crates/vault-core` therefore implements Argon2id, XChaCha20-Poly1305, a legacy AES-256-GCM reader, `zeroize`, a mock biometric unwrap, and SHA-256 checksums. `cargo test` passed 5 tests. A C compiler is required before the encrypted SQLite file replaces the TypeScript store.
- The Electron utility process no longer calls `listen`. `INDEXARC_NO_LISTEN=1` makes `server.ts` answer the shell over `parentPort`, and the window is `indexarc://app/`. Express still implements the routes in memory so the existing handlers stay. Vitest servers still bind a port. The CLI prefers `runtime.json` `pipe` and falls back to HTTP.
- Bundled SQLite compiled with MinGW gcc 15.2.0 for the `x86_64-pc-windows-gnu` target. SQLCipher was not used: it needs OpenSSL, Perl, and NASM. The production vault file was not switched to that store.
- The Node-API addon is `native/vault-core.node`, linked with MSVC 14.52 from Visual Studio 2026 Build Tools. Node 26 and Electron both load it. The utility process calls `vaultCoreReady()` at startup and posts the result to the shell, which logs `vault-core napi 0.1.0 ready`. `cargo test --lib` leaves that module out of the test binary so N-API is not loaded outside Node. The dist manifest requires `vault-core.node`.
