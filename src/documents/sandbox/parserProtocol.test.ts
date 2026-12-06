import { describe, expect, it } from "vitest";
import { PARSER_CSP, pdfLoadOptions, sanitizeParserMessage } from "./parserProtocol";

describe("parser sandbox protocol", () => {
  it("accepts plain text and rejects anything that could reach the vault bridge", () => {
    expect(sanitizeParserMessage({ type: "text", source: "pdf", text: "Hello مرحبا" })).toEqual({
      type: "text",
      source: "pdf",
      text: "Hello مرحبا",
    });
    expect(sanitizeParserMessage({ type: "text", source: "docx", text: "<script>alert(1)</script>" })?.text).toBe("alert(1)");
    expect(sanitizeParserMessage({ type: "html", html: "<script>bad</script>", source: "pdf" })).toBeNull();
    expect(sanitizeParserMessage({ type: "text", source: "pdf", text: "x", api: "window.api" })).toBeNull();
    expect(sanitizeParserMessage({ type: "text", source: "exe", text: "x" })).toBeNull();
  });

  it("locks PDF.js eval off and publishes the sandbox CSP", () => {
    const bytes = new Uint8Array([1, 2, 3]);
    expect(pdfLoadOptions(bytes)).toEqual({ data: bytes, isEvalSupported: false });
    expect(PARSER_CSP).toContain("default-src 'none'");
    expect(PARSER_CSP).not.toContain("window.api");
  });
});
