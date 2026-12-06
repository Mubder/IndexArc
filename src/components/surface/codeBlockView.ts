import { mergeAttributes, Node } from "@tiptap/core";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";

/** Fenced code inside a rich note uses the same CodeMirror 6 editor as source files. */
export const CodeBlockView = Node.create({
  name: "codeBlock",
  group: "block",
  content: "text*",
  marks: "",
  code: true,
  defining: true,
  isolating: true,

  addAttributes() {
    return {
      language: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-language") || "",
        renderHTML: (attributes) => (attributes.language ? { "data-language": attributes.language } : {}),
      },
    };
  },

  parseHTML() {
    return [{ tag: "pre", preserveWhitespace: "full" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["pre", mergeAttributes(HTMLAttributes), ["code", 0]];
  },

  addNodeView() {
    return ({ node, editor, getPos }) => {
      const dom = document.createElement("div");
      dom.className = "vault-code-block";
      let syncing = false;
      const view = new EditorView({
        parent: dom,
        state: EditorState.create({ doc: node.textContent }),
        dispatch: (transaction) => {
          view.update([transaction]);
          if (!transaction.docChanged || syncing) return;
          const pos = getPos();
          if (typeof pos !== "number") return;
          const text = transaction.newDoc.toString();
          editor.commands.command(({ tr }) => {
            const current = tr.doc.nodeAt(pos);
            if (!current || current.type.name !== "codeBlock") return false;
            syncing = true;
            tr.replaceWith(pos + 1, pos + 1 + current.content.size, editor.schema.text(text));
            syncing = false;
            return true;
          });
        },
      });
      return {
        dom,
        update(updated) {
          if (updated.type.name !== "codeBlock") return false;
          const next = updated.textContent;
          if (next !== view.state.doc.toString()) {
            syncing = true;
            view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: next } });
            syncing = false;
          }
          return true;
        },
        destroy() {
          view.destroy();
        },
      };
    };
  },
});
