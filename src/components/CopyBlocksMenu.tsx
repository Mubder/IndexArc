// "Copy block" button + menu: one row per quoted/fenced block in the current
// file or note, so a single prompt copies without selecting it by hand. The
// panel is portalled through CursorMenu (measured, viewport-clamped) because
// several hosts scroll or clip their own overflow.
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Check, Code2, Copy, Quote, X } from "lucide-react";
import { copyTextToClipboard } from "../lib/clipboard";
import { plainToSimpleHtml } from "../lib/clipboardText";
import type { CopyBlock } from "../lib/copyBlocks";
import type { TranslationDict } from "../utils/i18n";
import { fill } from "./home/DashboardCards";
import { CursorMenu } from "./scratchpad/CursorMenu";

const panelStyle: CSSProperties = {
  background: "var(--bg-surface)",
  border: "1px solid var(--border-hover)",
  boxShadow: "var(--shadow-card)",
};

export function CopyBlocksMenu({
  blocks,
  t,
  onResult,
  buttonClassName = "px-3 py-1 rounded-full inline-flex items-center gap-1.5",
  buttonStyle = { border: "1px solid var(--border)" },
}: {
  blocks: CopyBlock[];
  t: (key: keyof TranslationDict) => string;
  /** Hosts surface the outcome their own way (status line, toast, …). */
  onResult?: (ok: boolean, block: CopyBlock, index: number) => void;
  buttonClassName?: string;
  buttonStyle?: CSSProperties;
}) {
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const copiedTimer = useRef<number | null>(null);
  const [failedIdx, setFailedIdx] = useState<number | null>(null);
  const failedTimer = useRef<number | null>(null);
  useEffect(() => () => {
    if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    if (failedTimer.current) window.clearTimeout(failedTimer.current);
  }, []);

  // Show nothing when there is nothing quoted/fenced to copy.
  if (blocks.length === 0) return null;

  const close = () => setAnchor(null);

  const copy = async (block: CopyBlock, index: number) => {
    const ok = await copyTextToClipboard(block.text, { html: plainToSimpleHtml(block.text) });
    onResult?.(ok, block, index);
    if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    setCopiedIdx(ok ? index : null);
    if (ok) copiedTimer.current = window.setTimeout(() => setCopiedIdx(null), 1800);
    if (failedTimer.current) window.clearTimeout(failedTimer.current);
    setFailedIdx(ok ? null : index);
    if (!ok) failedTimer.current = window.setTimeout(() => setFailedIdx(null), 1800);
  };

  return (
    <>
      <button
        type="button"
        className={buttonClassName}
        style={buttonStyle}
        aria-haspopup="dialog"
        aria-expanded={!!anchor}
        title={t("copy_blocks_title")}
        onClick={(e) => {
          e.stopPropagation();
          if (anchor) return close();
          const r = e.currentTarget.getBoundingClientRect();
          setAnchor({ x: r.left, y: r.bottom + 4 });
        }}
      >
        <Quote className="w-3.5 h-3.5" aria-hidden="true" />
        {t("copy_block")} ({blocks.length})
      </button>
      {anchor && (
        <CopyBlocksPanel
          anchor={anchor}
          blocks={blocks}
          t={t}
          copiedIdx={copiedIdx}
          failedIdx={failedIdx}
          onClose={close}
          onCopy={(block, index) => void copy(block, index)}
        />
      )}
    </>
  );
}

function CopyBlocksPanel({
  anchor,
  blocks,
  t,
  copiedIdx,
  failedIdx,
  onClose,
  onCopy,
}: {
  anchor: { x: number; y: number };
  blocks: CopyBlock[];
  t: (key: keyof TranslationDict) => string;
  copiedIdx: number | null;
  failedIdx: number | null;
  onClose: () => void;
  onCopy: (block: CopyBlock, index: number) => void;
}) {
  useEffect(() => {
    const close = () => onClose();
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("click", close);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("click", close);
      window.removeEventListener("keydown", key);
    };
  }, [onClose]);

  return (
    <CursorMenu
      x={anchor.x}
      y={anchor.y}
      className="z-50 w-[340px] max-w-[calc(100vw-16px)] rounded-xl text-xs"
      style={panelStyle}
    >
      <div role="dialog" aria-label={t("copy_blocks_title")} onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-2 px-3 py-2" style={{ borderBottom: "1px solid var(--border)" }}>
          <span className="font-semibold flex-1">{t("copy_blocks_title")}</span>
          <span className="px-1.5 py-0.5 rounded-full font-mono text-[10px]" style={{ background: "var(--accent-bg)", color: "var(--accent-bright)" }}>
            {blocks.length}
          </span>
          <button type="button" onClick={onClose} aria-label={t("close_btn")} className="opacity-60 hover:opacity-100 px-1">
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
        <div className="max-h-[min(50vh,360px)] overflow-y-auto p-1.5">
          {blocks.map((block, i) => (
            <div
              key={`${block.start}:${i}`}
              className="flex items-start gap-2 px-2 py-1.5 rounded-lg hover:bg-[var(--bg-hover)]"
            >
              {block.kind === "code" ? (
                <Code2 className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "var(--text-muted)" }} aria-hidden="true" />
              ) : (
                <Quote className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: "var(--text-muted)" }} aria-hidden="true" />
              )}
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 break-words leading-snug" dir="auto" title={block.preview}>
                  {block.preview}
                </p>
                <p className="mt-0.5 text-[10px]" style={{ color: "var(--text-muted)" }}>
                  #{i + 1} · {fill(t("copy_block_meta"), { lines: block.lines, chars: block.text.length })}
                </p>
              </div>
              <button
                type="button"
                className="shrink-0 p-1.5 rounded-lg"
                style={{
                  border: "1px solid var(--border)",
                  color: copiedIdx === i ? "var(--emerald)" : failedIdx === i ? "var(--danger)" : "var(--text)",
                  background: copiedIdx === i ? "var(--accent-bg)" : "transparent",
                }}
                aria-label={`${t("copy_block")} ${i + 1}: ${block.preview}`}
                title={t("copy_block")}
                onClick={() => onCopy(block, i)}
              >
                {copiedIdx === i ? (
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                ) : failedIdx === i ? (
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                ) : (
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </CursorMenu>
  );
}
