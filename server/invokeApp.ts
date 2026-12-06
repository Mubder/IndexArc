import http from "http";
import { Socket } from "net";
import type { Express } from "express";

export interface InvokeResult {
  status: number;
  headers: Record<string, string | string[] | number | undefined>;
  body: Buffer;
}

/**
 * Run an Express app without binding a TCP port. The caller is the Electron
 * shell, so the synthetic request is stamped as loopback.
 */
export function invokeApp(
  app: Express,
  input: { method: string; url: string; headers?: Record<string, string | undefined>; body?: Buffer },
): Promise<InvokeResult> {
  return new Promise((resolve, reject) => {
    const socket = new Socket();
    const req = new http.IncomingMessage(socket);
    req.method = input.method || "GET";
    req.url = input.url;
    const headers: Record<string, string> = {};
    for (const [key, value] of Object.entries(input.headers || {})) {
      if (value != null && key.toLowerCase() !== "host" && key.toLowerCase() !== "content-length") headers[key.toLowerCase()] = value;
    }
    headers.host = "127.0.0.1";
    const body = input.body && input.body.length ? input.body : Buffer.alloc(0);
    headers["content-length"] = String(body.length);
    req.headers = headers;
    const res = new http.ServerResponse(req);
    const chunks: Buffer[] = [];
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve({ status: res.statusCode || 200, headers: res.getHeaders(), body: Buffer.concat(chunks) });
    };
    res.write = ((chunk: unknown) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return true;
    }) as typeof res.write;
    res.end = ((chunk?: unknown) => {
      if (chunk && typeof chunk !== "function") chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      finish();
      return res;
    }) as typeof res.end;
    res.on("finish", finish);
    req.push(body);
    req.push(null);
    try {
      app(req, res);
    } catch (error) {
      reject(error);
    }
  });
}

export function electronBindsTcp(): boolean {
  return process.env.INDEXARC_NO_LISTEN !== "1";
}
