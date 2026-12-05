// A copy button sitting on each rendered blockquote / code block itself:
// hover a quoted block and its button appears at the block's top-right, so
// copying one prompt never means selecting it by hand (or opening a menu).
//
// The buttons are an overlay layered over the rendered content — never inside
// it — so ProseMirror editors (Milkdown rich view, Tiptap scratchpad) never
// see them as document content. Two placement modes:
//   "scroll" — the layer lives inside the scroll container and buttons use
//              content coordinates, so they ride along with scrolling.
//   "fixed"  — the layer is a sibling over a container that scrolls internally
//              (the Tiptap editor); buttons use viewport coordinates and are
//              re-measured on scroll.
import { useEffect, useRef, useState, type RefObject } from "react";
import { Check, Copy, X } from "lucide-react";
import { copyTextToClipboard } from "../lib/clipboard";
import { plainToSimpleHtml } from "../lib/clipboardText";
import {
  copyTextForDomBlock,
  isTopLevelDomBlock,
  type CopyBlock,
  type CopyBlockKind,
} from "../lib/copyBlocks";
import type { TranslationDict } from "../utils/i18n";

interface PlacedBlock {
  kind: CopyBlockKind;
  text: string;
  preview: string;
  top: number;
  right: number;
  el: Element;
}

export function BlockCopyButtons({
  contentRef,
  innerSelector,
  mode,
  t,
  onResult,
}: {
  /** Element holding the rendered blocks (or a wrapper when innerSelector is set). */
  contentRef: RefObject<HTMLElement | null>;
  /** e.g. ".ProseMirror" when contentRef is a wrapper around the editor. */
  innerSelector?: string;
  mode: "scroll" | "fixed";
  t: (key: keyof TranslationDict) => string;
  onResult?: (ok: boolean, block: CopyBlock, index: number) => void;
}) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [items, setItems] = useState<PlacedBlock[]>([]);
  const itemsRef = useRef<PlacedBlock[]>([]);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);
  const copiedTimer = useRef<number | null>(null);
  const [failedIdx, setFailedIdx] = useState<number | null>(null);
  const failedTimer = useRef<number | null>(null);

  useEffect(() => {
    const layer = layerRef.current;
    const host = contentRef.current;
    if (!layer || !host) return;
    const parent = layer.parentElement;
    if (!parent) return;

    let raf = 0;
    const rootEl = (): HTMLElement | null => {
      const c = contentRef.current;
      if (!c) return null;
      return (innerSelector ? c.querySelector(innerSelector) : c) as HTMLElement | null;
    };

    const measure = () => {
      raf = 0;
      const root = rootEl();
      if (!root) return;
      const pRect = parent.getBoundingClientRect();
      const placed: PlacedBlock[] = [];
      root.querySelectorAll("blockquote, pre").forEach((el) => {
        if (!isTopLevelDomBlock(el)) return;
        const text = copyTextForDomBlock(el);
        if (!text.trim()) return;
        const r = el.getBoundingClientRect();
        if (mode === "fixed" && (r.bottom < pRect.top || r.top > pRect.bottom)) return;
        const inScroll = mode === "scroll";
        placed.push({
          kind: el.tagName.toLowerCase() === "pre" ? "code" : "quote",
          text,
          preview: text.split("\n").find((l) => l.trim())?.replace(/\s+/g, " ").trim().slice(0, 80) || "",
          top: r.top - pRect.top + (inScroll ? parent.scrollTop : 0) + 4,
          right: inScroll
            ? parent.scrollWidth - (r.right - pRect.left + parent.scrollLeft) + 8
            : pRect.right - r.right + 8,
          el,
        });
      });
      itemsRef.current = placed;
      setItems(placed);
      if (mode === "scroll") layer.style.height = `${parent.scrollHeight}px`;
    };
    const schedule = () => {
      if (!raf) raf = window.requestAnimationFrame(measure);
    };

    const mo = new MutationObserver(schedule);
    mo.observe(host, { childList: true, subtree: true, characterData: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    ro?.observe(host);
    // Capture phase catches scrolls of nested scrollers (the Tiptap editor).
    window.addEventListener("scroll", schedule, true);
    window.addEventListener("resize", schedule);

    const onMove = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest?.("[data-block-copy-idx]");
      if (btn) {
        setActiveIdx(Number(btn.getAttribute("data-block-copy-idx")));
        return;
      }
      const blk = target?.closest?.("blockquote, pre");
      if (!blk) {
        setActiveIdx(null);
        return;
      }
      const idx = itemsRef.current.findIndex((it) => it.el === blk);
      setActiveIdx(idx >= 0 ? idx : null);
    };
    const onLeave = () => setActiveIdx(null);
    parent.addEventListener("mousemove", onMove);
    parent.addEventListener("mouseleave", onLeave);

    schedule();
    return () => {
      mo.disconnect();
      ro?.disconnect();
      window.removeEventListener("scroll", schedule, true);
      window.removeEventListener("resize", schedule);
      parent.removeEventListener("mousemove", onMove);
      parent.removeEventListener("mouseleave", onLeave);
      if (raf) window.cancelAnimationFrame(raf);
    };
    // contentRef objects are stable per host; re-subscribing is unnecessary.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, innerSelector]);

  useEffect(() => () => {
    if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    if (failedTimer.current) window.clearTimeout(failedTimer.current);
  }, []);

  if (items.length === 0) return <div ref={layerRef} className="block-copy-layer" aria-hidden="true" />;

  const copy = async (item: PlacedBlock, index: number) => {
    const ok = await copyTextToClipboard(item.text, { html: plainToSimpleHtml(item.text) });
    onResult?.(ok, { kind: item.kind, text: item.text, preview: item.preview, lines: item.text.split("\n").length, start: -1, end: -1 }, index);
    if (copiedTimer.current) window.clearTimeout(copiedTimer.current);
    setCopiedIdx(ok ? index : null);
    if (ok) copiedTimer.current = window.setTimeout(() => setCopiedIdx(null), 1800);
    if (failedTimer.current) window.clearTimeout(failedTimer.current);
    setFailedIdx(ok ? null : index);
    if (!ok) failedTimer.current = window.setTimeout(() => setFailedIdx(null), 1800);
  };

  return (
    <div
      ref={layerRef}
      className="block-copy-layer"
      style={mode === "scroll" ? { top: 0, left: 0, right: 0 } : { inset: 0 }}
    >
      {items.map((item, i) => {
        const shown = activeIdx === i || copiedIdx === i || failedIdx === i;
        return (
          <button
            key={i}
            type="button"
            data-block-copy-idx={i}
            className="block-copy-btn"
            style={{
              top: item.top,
              right: item.right,
              opacity: shown ? 1 : 0,
              pointerEvents: shown ? "auto" : "none",
            }}
            aria-label={`${t("copy_block")} ${i + 1}: ${item.preview}`}
            title={t("copy_block")}
            onFocus={() => setActiveIdx(i)}
            onClick={() => void copy(item, i)}
          >
            {copiedIdx === i ? (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            ) : failedIdx === i ? (
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            {copiedIdx === i ? t("copy_block_copied") : t("docs_copy")}
          </button>
        );
      })}
    </div>
  );
}
