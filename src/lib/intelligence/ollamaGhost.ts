export class LruCache<T> {
  private readonly map = new Map<string, T>();
  constructor(private readonly max = 64) {}

  get(key: string): T | undefined {
    const value = this.map.get(key);
    if (value === undefined) return undefined;
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }

  set(key: string, value: T): void {
    this.map.delete(key);
    this.map.set(key, value);
    while (this.map.size > this.max) {
      const oldest = this.map.keys().next().value;
      if (oldest === undefined) break;
      this.map.delete(oldest);
    }
  }
}

export function isLoopback(baseUrl: string): boolean {
  try {
    const host = new URL(baseUrl).hostname;
    return host === "127.0.0.1" || host === "localhost" || host === "::1";
  } catch {
    return false;
  }
}

export function pickLocalModel(preferred: string, installed: string[]): string {
  if (installed.includes(preferred)) return preferred;
  return installed[0] || preferred;
}

const cache = new LruCache<string>(64);

export interface GenerateOptions {
  baseUrl: string;
  model: string;
  prompt: string;
  suffix?: string;
  think?: boolean;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

export async function generateGhost(options: GenerateOptions): Promise<string> {
  const key = JSON.stringify([options.model, options.prompt, options.suffix || "", options.think === false]);
  const cached = cache.get(key);
  if (cached !== undefined) return cached;
  const response = await (options.fetchImpl || fetch)(new URL("/api/generate", options.baseUrl), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: options.model,
      prompt: options.prompt,
      suffix: options.suffix,
      think: options.think,
      stream: false,
      keep_alive: "30m",
      options: { temperature: 0.2, stop: ["\n\n"] },
    }),
    signal: options.signal,
  });
  if (!response.ok) return "";
  const payload = await response.json() as { response?: string };
  const text = typeof payload.response === "string" ? payload.response : "";
  cache.set(key, text);
  return text;
}

export interface EmbedOptions {
  baseUrl: string;
  model: string;
  input: string[];
  cloudConsent: boolean;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

export async function embedTexts(options: EmbedOptions): Promise<number[][] | null> {
  if (!isLoopback(options.baseUrl) && !options.cloudConsent) return null;
  try {
    const response = await (options.fetchImpl || fetch)(new URL("/api/embed", options.baseUrl), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model: options.model, input: options.input }),
      signal: options.signal,
    });
    if (!response.ok) return null;
    const payload = await response.json() as { embeddings?: number[][] };
    return Array.isArray(payload.embeddings) ? payload.embeddings : null;
  } catch {
    return null;
  }
}

export function topSnippets(query: number[], chunks: { text: string; vector: number[] }[], limit = 3): string[] {
  const score = (vector: number[]) => {
    let dot = 0;
    let left = 0;
    let right = 0;
    const size = Math.min(query.length, vector.length);
    for (let i = 0; i < size; i++) {
      dot += query[i] * vector[i];
      left += query[i] * query[i];
      right += vector[i] * vector[i];
    }
    const denom = Math.sqrt(left) * Math.sqrt(right);
    return denom ? dot / denom : 0;
  };
  return [...chunks].sort((a, b) => score(b.vector) - score(a.vector)).slice(0, limit).map((chunk) => chunk.text);
}

export function createGhostDebounce(waitMs: number, run: (signal: AbortSignal) => void): { push: () => void; cancel: () => void } {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let controller = new AbortController();
  return {
    push() {
      controller.abort();
      controller = new AbortController();
      if (timer) clearTimeout(timer);
      const signal = controller.signal;
      timer = setTimeout(() => run(signal), waitMs);
    },
    cancel() {
      controller.abort();
      if (timer) clearTimeout(timer);
    },
  };
}
