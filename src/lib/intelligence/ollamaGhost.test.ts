import { createServer, type Server } from "node:http";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createGhostDebounce, embedTexts, generateGhost, pickLocalModel, topSnippets } from "./ollamaGhost";

let server: Server | null = null;

async function mockOllama(handler: (url: string, body: Record<string, unknown>) => unknown): Promise<string> {
  const http = createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(chunk));
    req.on("end", () => {
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}") as Record<string, unknown>;
      const payload = handler(req.url || "", body);
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(payload));
    });
  });
  server = http;
  await new Promise<void>((resolve) => http.listen(0, "127.0.0.1", resolve));
  const address = http.address();
  const port = typeof address === "object" && address ? address.port : 0;
  return `http://127.0.0.1:${port}`;
}

afterEach(async () => {
  if (!server) return;
  const closing = server;
  server = null;
  await new Promise<void>((resolve) => closing.close(() => resolve()));
});

describe("ollama ghost text and embeddings", () => {
  it("sends FIM suffix for code and think:false for prose, and aborts on a new signal", async () => {
    const seen: Record<string, unknown>[] = [];
    const baseUrl = await mockOllama((_url, body) => {
      seen.push(body);
      return { response: body.suffix ? "return x" : "next" };
    });
    const code = await generateGhost({ baseUrl, model: "qwen2.5-coder:1.5b", prompt: "function", suffix: "\n}", think: false });
    const prose = await generateGhost({ baseUrl, model: "qwen3.5:0.8b", prompt: "Hello", think: false });
    expect(code).toBe("return x");
    expect(prose).toBe("next");
    expect(seen[0]).toMatchObject({ suffix: "\n}", think: false, stream: false });
    expect(seen[1]).toMatchObject({ think: false });
    expect(await generateGhost({ baseUrl, model: "qwen3.5:0.8b", prompt: "Hello", think: false })).toBe("next");
    expect(seen).toHaveLength(2);

    const controller = new AbortController();
    const pending = generateGhost({ baseUrl, model: "slow", prompt: "x", signal: controller.signal });
    controller.abort();
    await expect(pending).rejects.toBeTruthy();
  });

  it("embeds on loopback without consent, refuses a cloud host, and ranks snippets", async () => {
    const baseUrl = await mockOllama(() => ({ embeddings: [[1, 0], [0, 1]] }));
    expect(await embedTexts({ baseUrl, model: "qwen3-embedding:0.6b", input: ["a", "b"], cloudConsent: false })).toEqual([[1, 0], [0, 1]]);
    expect(await embedTexts({ baseUrl: "https://api.example.com", model: "cloud", input: ["a"], cloudConsent: false })).toBeNull();
    expect(topSnippets([1, 0], [
      { text: "far", vector: [0, 1] },
      { text: "near", vector: [1, 0] },
      { text: "mid", vector: [0.2, 0.8] },
    ], 2)).toEqual(["near", "mid"]);
    expect(pickLocalModel("qwen3.5:0.8b", ["qwen3.5:4b", "bge-m3:latest"])).toBe("qwen3.5:4b");
  });

  it("debounces 150ms and cancels the previous signal", () => {
    vi.useFakeTimers();
    const signals: AbortSignal[] = [];
    const run = vi.fn((signal: AbortSignal) => signals.push(signal));
    const ghost = createGhostDebounce(150, run);
    ghost.push();
    ghost.push();
    expect(run).not.toHaveBeenCalled();
    vi.advanceTimersByTime(149);
    expect(run).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(run).toHaveBeenCalledOnce();
    expect(signals[0].aborted).toBe(false);
    ghost.cancel();
    expect(signals[0].aborted).toBe(true);
    vi.useRealTimers();
  });
});
