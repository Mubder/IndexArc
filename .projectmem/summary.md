# projectmem - IndexArc

_Last updated: 2026-12-07_

## Project purpose
Portable personal vault — paste secrets, multi-extract, name, ask in AR/EN

## Recent issues
- [DONE] #legacy_ccfa Legacy issue: fix(scratchpad): no false "changed in another window" conflict while typing (fixed)
- [DONE] #legacy_7b6f Legacy issue: fix(files): visible find highlights, rich replace, JSONL/DOCX/XLSX support and rendered PDFs (fixed)

## Decisions
- No decisions logged yet.

## Notes
- feat(phase-1): move the editor surface into Zustand
- feat(phase-1): show vault trust and verify a snapshot copy
- feat(phase-2): convert legacy note HTML to markdown
- feat(phase-2): share the document surface and sandbox parsers
- feat(phase-3): add local ghost text, lexicon, and embeddings
- feat(phase-4): add plurals, omnibar ranking, and capture
- feat(phase-5,6): add vault-core crypto and a command pipe
- docs(phase-7): record what the upgrade verified
- feat: serve Electron without a TCP listener and compile the Rust record store
- feat: load vault-core through Node-API in the utility process

## Key files
- `docs/REFACTOR_PROGRESS.md`
- `electron-main.cjs`
- `src/components/scratchpad/EditorPanel.tsx`
- `src/documents/DocumentApp.tsx`
- `package.json`
- `src/utils/i18n.ts`
- `src/components/ScratchpadTab.tsx`
- `src/documents/MarkdownEditor.tsx`
- `package-lock.json`
- `src/global.d.ts`
- `src/index.css`
- `preload.cjs`
- `src/App.tsx`
- `src/components/settings/PrivacySection.tsx`
- `e2e/files-window.spec.ts`
- `src/documents/SourceEditor.tsx`
- `docs/ADR-autonomous-decisions.md`
- `shared/doc-files.cjs`
- `src/types.ts`
- `src/components/scratchpad/NoteToolbar.tsx`

## Open questions
- None logged yet.
