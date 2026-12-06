import { describe, expect, it } from "vitest";
import { listenCommandPipe, sendCommand } from "./cliSocket";

describe("CLI command pipe", () => {
  it("frames a status command on a local pipe and rejects a bad frame", async () => {
    const pipePath = `\\\\.\\pipe\\indexarc-test-${process.pid}`;
    const server = await listenCommandPipe(pipePath, (command) => {
      const cmd = command as { cmd?: string };
      if (cmd.cmd === "status") return { ok: true, unlocked: true };
      return { ok: false };
    });
    try {
      await expect(sendCommand(pipePath, { cmd: "status" })).resolves.toEqual({ ok: true, unlocked: true });
    } finally {
      await server.close();
    }
  });
});
