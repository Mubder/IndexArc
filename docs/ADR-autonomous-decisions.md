# Autonomous decisions

Decisions made while executing `docs/INDEXARC_MASTER_PLAN.md` without stopping for a preference question. Fallback entries appear only after three distinct attempts fail.

## 2026-12-06 — Phase 0 toolchain snapshot

- Branch `feat/billion-dollar-upgrade` was created from `main` at `3bd4aea`. The tracked tree was clean, so no pre-upgrade snapshot commit was required.
- Vault JSON copies (not SQLite) were stored under `tmp/pre-upgrade-vault-backup/20261206-024115/`. `tmp/` stays gitignored.
- Node `v26.13.1`, npm `11.20.0`. `rustc`, `cargo`, `cl`, `clang`, and `cc` are not on PATH.
- Ollama answers on `127.0.0.1:11434`. Installed models: `gemma3:4b`, `qwen3:4b`, `qwen3.5:4b`, `nexuz/qwen3.5-agent:4b`, `SparkLLM/Spark-X2.6-4B:latest`, `llama3.2:latest`, `bge-m3:latest`, `qwen2.5:7b`. The plan's small coder, prose, and embedding tags are not installed. Phase 3 will prefer those tags and fall back to an installed local model when a tag is missing. No model pull during Phase 0.
- `npm run lint` (`tsc --noEmit` and `tsc -p tsconfig.electron.json`) exited 0.
- Baseline `npx vitest run`: 67 files, 461 tests, all passed.
