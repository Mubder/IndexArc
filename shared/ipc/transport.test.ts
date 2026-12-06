import { describe, expect, it } from "vitest";
import { createTransport } from "./transport";

describe("in-process IPC transport", () => {
  it("validates input and output and rejects an unknown shape", async () => {
    const transport = createTransport({
      "health.verify": async () => ({ ok: true, reason: "copied" }),
      "notes.migrate": async (input) => ({ changed: (input as { notes: unknown[] }).notes.length }),
      "vault.capture": async () => ({ ok: false }),
    });
    await expect(transport.call("health.verify", {})).resolves.toEqual({ ok: true, reason: "copied" });
    await expect(transport.call("notes.migrate", { notes: [{ id: "a", title: "A", content: "x" }] })).resolves.toEqual({ changed: 1 });
    await expect(transport.call("health.verify", { extra: true })).rejects.toThrow();
  });
});
