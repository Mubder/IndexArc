// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { Editor } from "@tiptap/core";
import StarterKit from "@tiptap/starter-kit";
import { CodeBlockView } from "./codeBlockView";

describe("CodeMirror code block", () => {
  it("mounts a CodeMirror view for a fenced block", () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const editor = new Editor({
      element: host,
      extensions: [StarterKit.configure({ codeBlock: false }), CodeBlockView],
      content: "<pre data-language=\"ts\"><code>const n = 1</code></pre>",
    });
    const block = host.querySelector(".vault-code-block");
    expect(block).toBeTruthy();
    expect(block?.querySelector(".cm-editor")).toBeTruthy();
    expect(block?.textContent).toContain("const n = 1");
    editor.destroy();
    host.remove();
  });
});
