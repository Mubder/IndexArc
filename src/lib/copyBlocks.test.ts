// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { extractCopyBlocks, extractCopyBlocksFromHtml } from "./copyBlocks";

describe("extractCopyBlocks (text)", () => {
  it("splits three quoted prompts separated by blank lines", () => {
    const src = "> Prompt one\n> second line\n\n> Prompt two\n\n> Prompt three\n";
    const blocks = extractCopyBlocks(src);
    expect(blocks.map((b) => b.text)).toEqual(["Prompt one\nsecond line", "Prompt two", "Prompt three"]);
    expect(blocks.every((b) => b.kind === "quote")).toBe(true);
    expect(blocks[0].preview).toBe("Prompt one");
    expect(blocks[0].lines).toBe(2);
  });

  it("keeps a paragraph break inside one quoted block (bare `>` line)", () => {
    const blocks = extractCopyBlocks("> first para\n>\n> second para\n");
    expect(blocks).toHaveLength(1);
    expect(blocks[0].text).toBe("first para\n\nsecond para");
  });

  it("strips nested quote markers and the space after `>`", () => {
    const blocks = extractCopyBlocks(">> deep\n> > also deep\n>shallow\n");
    expect(blocks).toHaveLength(1);
    expect(blocks[0].text).toBe("deep\nalso deep\nshallow");
  });

  it("extracts fenced blocks with and without a language tag, fences stripped", () => {
    const src = "```text\nprompt code\nline 2\n```\n\n~~~\ntilde block\n~~~\n";
    const blocks = extractCopyBlocks(src);
    expect(blocks.map((b) => b.text)).toEqual(["prompt code\nline 2", "tilde block"]);
    expect(blocks.every((b) => b.kind === "code")).toBe(true);
  });

  it("requires the closing fence to be at least as long as the opening one", () => {
    const src = "````\n```\ninner\n````\n";
    const blocks = extractCopyBlocks(src);
    expect(blocks).toHaveLength(1);
    expect(blocks[0].text).toBe("```\ninner");
  });

  it("takes an unterminated fence to the end of the file", () => {
    const blocks = extractCopyBlocks("```\nno close\nstill in\n");
    expect(blocks).toHaveLength(1);
    expect(blocks[0].text).toBe("no close\nstill in");
  });

  it("extracts triple-quoted spans, inline and multi-line", () => {
    const src = '"""one-liner"""\n\n"""\nmulti\nline\n"""\nafter\n';
    const blocks = extractCopyBlocks(src);
    expect(blocks.map((b) => b.text)).toEqual(["one-liner", "multi\nline"]);
  });

  it("mixes quote and code blocks in document order", () => {
    const src = "# Title\n\n> a prompt\n\n```\ncode prompt\n```\n\nplain tail\n";
    const blocks = extractCopyBlocks(src);
    expect(blocks.map((b) => [b.kind, b.text])).toEqual([
      ["quote", "a prompt"],
      ["code", "code prompt"],
    ]);
  });

  it("reports offsets that slice the original source (CRLF included)", () => {
    const src = "intro\r\n> quoted\r\n> block\r\noutro";
    const blocks = extractCopyBlocks(src);
    expect(blocks).toHaveLength(1);
    expect(src.slice(blocks[0].start, blocks[0].end)).toBe("> quoted\r\n> block");
    expect(blocks[0].text).toBe("quoted\nblock");
  });

  it("skips empty blocks and returns nothing for plain prose", () => {
    expect(extractCopyBlocks("")).toEqual([]);
    expect(extractCopyBlocks("just\nsome\nprose\n")).toEqual([]);
    expect(extractCopyBlocks(">\n>\n\n```\n\n```\n")).toEqual([]);
  });

  it("does not treat a `>` mid-sentence as a quote start", () => {
    expect(extractCopyBlocks("a > b is math\nx > y\n")).toEqual([]);
  });
});

describe("extractCopyBlocksFromHtml", () => {
  it("extracts blockquotes and pre blocks as clean text", () => {
    const html = "<p>intro</p><blockquote><p>Prompt one</p><p>line two</p></blockquote><pre>code\nblock</pre>";
    const blocks = extractCopyBlocksFromHtml(html);
    expect(blocks.map((b) => [b.kind, b.text])).toEqual([
      ["quote", "Prompt one\nline two"],
      ["code", "code\nblock"],
    ]);
    expect(blocks[0].start).toBe(-1);
  });

  it("lets the outer blockquote win over a nested pre", () => {
    const blocks = extractCopyBlocksFromHtml("<blockquote><p>quoted</p><pre>inner code</pre></blockquote>");
    expect(blocks).toHaveLength(1);
    expect(blocks[0].kind).toBe("quote");
    expect(blocks[0].text).toBe("quoted\ninner code");
  });

  it("turns <br> and links inside a quote into plain lines", () => {
    const blocks = extractCopyBlocksFromHtml('<blockquote>line<br><a href="https://x.test">link</a> tail</blockquote>');
    expect(blocks[0].text).toBe("line\nlink tail");
  });

  it("returns nothing without blockquote/pre markup", () => {
    expect(extractCopyBlocksFromHtml("<p>hello</p><p>world</p>")).toEqual([]);
    expect(extractCopyBlocksFromHtml("")).toEqual([]);
  });
});
