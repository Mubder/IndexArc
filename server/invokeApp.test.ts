import express from "express";
import { describe, expect, it } from "vitest";
import { electronBindsTcp, invokeApp } from "./invokeApp";

describe("in-process app bridge", () => {
  it("answers a JSON route without listening on a port", async () => {
    const app = express();
    app.use(express.json());
    app.post("/api/echo", (req, res) => {
      res.json({ host: req.headers.host, text: req.body?.text || "" });
    });
    const result = await invokeApp(app, {
      method: "POST",
      url: "/api/echo",
      headers: { "content-type": "application/json", host: "evil.example" },
      body: Buffer.from(JSON.stringify({ text: "hello" })),
    });
    expect(result.status).toBe(200);
    expect(JSON.parse(result.body.toString("utf8"))).toEqual({ host: "127.0.0.1", text: "hello" });
    expect(electronBindsTcp()).toBe(true);
  });
});
