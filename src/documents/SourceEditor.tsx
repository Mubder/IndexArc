import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { autocompletion, closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { defaultKeymap, history, historyKeymap, indentWithTab, redo, undo } from "@codemirror/commands";
import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { markdown } from "@codemirror/lang-markdown";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import { yaml } from "@codemirror/lang-yaml";
import { bracketMatching, defaultHighlightStyle, indentOnInput, syntaxHighlighting } from "@codemirror/language";
import { highlightSelectionMatches } from "@codemirror/search";
import { Compartment, EditorState, type Extension } from "@codemirror/state";
import { EditorView, drawSelection, highlightActiveLine, highlightActiveLineGutter, keymap, lineNumbers } from "@codemirror/view";
import { normalizePastedPlain, plainToSimpleHtml } from "../lib/clipboardText";
import { copyTextToClipboard } from "../lib/clipboard";
import { extractCopyBlocks, type CopyBlock } from "../lib/copyBlocks";
import { highlightDomRange, showFindHighlight } from "./findHighlight";

export interface CaretInfo {
  line: number;
  col: number;
  count: number;
}

export interface SourceEditorHandle {
  focus: () => void;
  getValue: () => string;
  /** Replace the whole document; records in CodeMirror's undo history. */
  setValue: (text: string) => void;
  selectRange: (from: number, to: number) => void;
  getSelection: () => { from: number; to: number };
  scrollToSelection: () => void;
  highlightMatch: (from: number, to: number) => void;
  clearHighlight: () => void;
  undo: () => void;
  redo: () => void;
}

function languageFor(ext: string): Extension[] {
  switch (ext) {
    case ".md":
    case ".markdown": return [markdown()];
    case ".json":
    case ".jsonc": return [json()];
    case ".js":
    case ".mjs":
    case ".cjs": return [javascript()];
    case ".jsx": return [javascript({ jsx: true })];
    case ".ts": return [javascript({ typescript: true })];
    case ".tsx": return [javascript({ typescript: true, jsx: true })];
    case ".html":
    case ".htm":
    case ".xml":
    case ".svg": return [html()];
    case ".css": return [css()];
    case ".yaml":
    case ".yml": return [yaml()];
    case ".py": return [python()];
    case ".sql": return [sql()];
    default: return [];
  }
}

const editorTheme = EditorView.theme({
  "&": { height: "100%", backgroundColor: "transparent", color: "var(--text)", fontSize: "13px" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.65", overflow: "auto" },
  ".cm-content": { padding: "28px 40px 64px", caretColor: "var(--accent-bright)" },
  ".cm-gutters": { backgroundColor: "transparent", color: "var(--text-muted)", border: "none", paddingLeft: "8px" },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 12px 0 8px", minWidth: "32px" },
  ".cm-activeLine": { backgroundColor: "var(--bg-hover)" },
  ".cm-activeLineGutter": { backgroundColor: "transparent", color: "var(--text)" },
  ".cm-selectionBackground, &.cm-focused .cm-selectionBackground": { backgroundColor: "var(--accent-bg) !important" },
  ".cm-cursor": { borderLeftColor: "var(--accent-bright)" },
}, { dark: true });

export const SourceEditor = forwardRef<SourceEditorHandle, {
  value: string;
  ext: string;
  normalizePaste: boolean;
  readOnly?: boolean;
  onChange: (text: string) => void;
  onCaret: (info: CaretInfo) => void;
  /** When set, each quoted/fenced block gets its own hover copy button. */
  copyBlockLabel?: string;
  copyBlockCopiedLabel?: string;
  onCopyBlockResult?: (ok: boolean, block: CopyBlock, index: number) => void;
}>(function SourceEditor({ value, ext, normalizePaste, readOnly, onChange, onCaret, copyBlockLabel, copyBlockCopiedLabel, onCopyBlockResult }, ref) {
  const host = useRef<HTMLDivElement>(null);
  const editableSlot = useRef(new Compartment());
  const viewRef = useRef<EditorView | null>(null);
  const onChangeRef = useRef(onChange);
  const onCaretRef = useRef(onCaret);
  const copyLabelRef = useRef(copyBlockLabel);
  const copiedLabelRef = useRef(copyBlockCopiedLabel);
  const onCopyResultRef = useRef(onCopyBlockResult);
  onChangeRef.current = onChange;
  onCaretRef.current = onCaret;
  copyLabelRef.current = copyBlockLabel;
  copiedLabelRef.current = copyBlockCopiedLabel;
  onCopyResultRef.current = onCopyBlockResult;

  useImperativeHandle(ref, () => ({
    focus() { viewRef.current?.focus(); },
    getValue() { return viewRef.current?.state.doc.toString() ?? ""; },
    setValue(text) {
      const view = viewRef.current;
      if (!view) return;
      const current = view.state.doc.toString();
      if (current === text) return;
      view.dispatch({ changes: { from: 0, to: current.length, insert: text } });
    },
    selectRange(from, to) {
      const view = viewRef.current;
      if (!view) return;
      const size = view.state.doc.length;
      const a = Math.max(0, Math.min(from, size));
      const b = Math.max(a, Math.min(to, size));
      view.dispatch({ selection: { anchor: a, head: b } });
      view.focus();
    },
    getSelection() {
      const view = viewRef.current;
      if (!view) return { from: 0, to: 0 };
      const { from, to } = view.state.selection.main;
      return { from, to };
    },
    scrollToSelection() {
      const view = viewRef.current;
      if (!view) return;
      view.dispatch({ effects: EditorView.scrollIntoView(view.state.selection.main.from, { y: "center" }) });
    },
    highlightMatch(from, to) {
      const view = viewRef.current;
      if (!view) return;
      highlightDomRange((pos) => view.domAtPos(pos), from, to);
    },
    clearHighlight() { showFindHighlight(null); },
    undo() { const view = viewRef.current; if (view) undo(view); },
    redo() { const view = viewRef.current; if (view) redo(view); },
  }), []);

  useEffect(() => {
    const root = host.current;
    if (!root) return;
    const caretOf = (state: EditorState): CaretInfo => {
      const pos = state.selection.main.from;
      const line = state.doc.lineAt(pos);
      return { line: line.number, col: pos - line.from + 1, count: state.doc.length };
    };
    const measureBlocksRef: { current: (() => void) | null } = { current: null };
    const extensions: Extension[] = [
      lineNumbers(),
      highlightActiveLineGutter(),
      highlightActiveLine(),
      drawSelection(),
      history(),
      indentOnInput(),
      bracketMatching(),
      closeBrackets(),
      autocompletion(),
      highlightSelectionMatches(),
      keymap.of([...closeBracketsKeymap, ...defaultKeymap, ...historyKeymap, indentWithTab]),
      EditorView.lineWrapping,
      editableSlot.current.of(EditorView.editable.of(!readOnly)),
      syntaxHighlighting(defaultHighlightStyle, { fallback: true }),
      editorTheme,
      ...languageFor(ext),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          onChangeRef.current(update.state.doc.toString());
          showFindHighlight(null); // the range is stale after an edit
        }
        if (update.docChanged || update.selectionSet) onCaretRef.current(caretOf(update.state));
        if (update.docChanged || update.viewportChanged || update.geometryChanged || update.selectionSet || update.focusChanged) {
          measureBlocksRef.current?.();
        }
      }),
    ];
    if (normalizePaste) {
      extensions.push(EditorView.domEventHandlers({
        paste(event, view) {
          const incoming = event.clipboardData?.getData("text/plain");
          if (!incoming) return false;
          event.preventDefault();
          const norm = normalizePastedPlain(incoming);
          const { from, to } = view.state.selection.main;
          view.dispatch({ changes: { from, to, insert: norm }, selection: { anchor: from + norm.length } });
          return true;
        },
      }));
    }
    const view = new EditorView({ state: EditorState.create({ doc: value, extensions }), parent: root });
    viewRef.current = view;
    onCaretRef.current(caretOf(view.state));

    // Per-block copy buttons, layered inside the scroller (outside the
    // document model): hover a quoted/fenced block — or park the caret in
    // it — and its button appears at the block's top-right corner.
    let overlay: HTMLDivElement | null = null;
    let btnEls: HTMLButtonElement[] = [];
    let blocks: CopyBlock[] = [];
    let blocksSig = "";
    let hoverIdx: number | null = null;
    let copiedIdx: number | null = null;
    let copiedTimer: number | null = null;

    const applyActive = () => {
      const caretPos = view.state.selection.main.head;
      const caretIdx = blocks.findIndex((b) => caretPos >= b.start && caretPos <= b.end);
      btnEls.forEach((btn, i) => {
        const on = i === hoverIdx || i === caretIdx || i === copiedIdx;
        btn.style.opacity = on ? "1" : "0";
        btn.style.pointerEvents = on ? "auto" : "none";
      });
    };

    const measureBlocks = () => {
      const label = copyLabelRef.current;
      if (!label) return;
      if (!overlay) {
        overlay = document.createElement("div");
        overlay.style.cssText = "position:absolute;top:0;left:0;right:0;pointer-events:none;";
        view.scrollDOM.style.position = "relative";
        view.scrollDOM.appendChild(overlay);
      }
      blocks = extractCopyBlocks(view.state.doc.toString());
      const sig = blocks.map((b) => `${b.start}:${b.end}:${b.text.length}`).join("|");
      if (sig !== blocksSig) {
        blocksSig = sig;
        overlay.replaceChildren();
        btnEls = blocks.map((block, i) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "cm-copy-block-btn";
          btn.textContent = label;
          btn.title = label;
          btn.setAttribute("aria-label", `${label} ${i + 1}: ${block.preview}`);
          btn.addEventListener("mousedown", (e) => {
            e.preventDefault();
            e.stopPropagation();
          });
          btn.addEventListener("click", async (e) => {
            e.stopPropagation();
            const ok = await copyTextToClipboard(block.text, { html: plainToSimpleHtml(block.text) });
            onCopyResultRef.current?.(ok, block, i);
            if (!ok) return;
            copiedIdx = i;
            btn.textContent = copiedLabelRef.current || btn.textContent;
            if (copiedTimer) window.clearTimeout(copiedTimer);
            copiedTimer = window.setTimeout(() => {
              copiedIdx = null;
              btn.textContent = copyLabelRef.current || btn.textContent;
              applyActive();
            }, 1800);
            applyActive();
          });
          overlay!.appendChild(btn);
          return btn;
        });
      }
      const scroller = view.scrollDOM;
      overlay.style.height = `${scroller.scrollHeight}px`;
      const sRect = scroller.getBoundingClientRect();
      blocks.forEach((block, i) => {
        const btn = btnEls[i];
        if (!btn) return;
        const coords = view.coordsAtPos(block.start);
        if (!coords) {
          btn.style.display = "none";
          return;
        }
        btn.style.display = "";
        btn.style.top = `${coords.top - sRect.top + scroller.scrollTop + 2}px`;
      });
      applyActive();
    };
    measureBlocksRef.current = measureBlocks;
    const onMouseMove = (e: MouseEvent) => {
      if (!copyLabelRef.current) return;
      const pos = view.posAtCoords({ x: e.clientX, y: e.clientY });
      hoverIdx = pos == null ? null : blocks.findIndex((b) => pos >= b.start && pos <= b.end);
      if (hoverIdx === -1) hoverIdx = null;
      applyActive();
    };
    const onMouseLeave = () => {
      hoverIdx = null;
      applyActive();
    };
    view.scrollDOM.addEventListener("mousemove", onMouseMove);
    view.scrollDOM.addEventListener("mouseleave", onMouseLeave);
    if (copyLabelRef.current) measureBlocks();
    requestAnimationFrame(() => measureBlocks());

    return () => {
      view.scrollDOM.removeEventListener("mousemove", onMouseMove);
      view.scrollDOM.removeEventListener("mouseleave", onMouseLeave);
      if (copiedTimer) window.clearTimeout(copiedTimer);
      measureBlocksRef.current = null;
      overlay?.remove();
      viewRef.current = null;
      view.destroy();
    };
    // Mount once per file extension / reload. `value` is the initial document.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    viewRef.current?.dispatch({
      effects: editableSlot.current.reconfigure(EditorView.editable.of(!readOnly)),
    });
  }, [readOnly]);

  return <div ref={host} className="w-full h-full min-h-0 overflow-hidden" dir="auto" />;
});
