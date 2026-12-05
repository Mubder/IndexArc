import fs from "fs";
import os from "os";
import path from "path";
import { describe, expect, it } from "vitest";
import { verifySnapshotBuffer, verifySnapshotFile } from "./backupVerify";

describe("backup verify", () => {
  it("accepts an emergency snapshot and rejects a bad envelope", () => {
    const good = Buffer.from(JSON.stringify({ format: "indexarc-emergency", files: { vault: "YQ==" } }));
    expect(verifySnapshotBuffer(good)).toMatchObject({ ok: true, reason: "copied" });
    expect(verifySnapshotBuffer(Buffer.from("{}"))).toMatchObject({ ok: false, reason: "bad-format" });
    expect(verifySnapshotBuffer(Buffer.alloc(0))).toMatchObject({ ok: false, reason: "empty" });
    expect(verifySnapshotBuffer(Buffer.alloc(40, 7))).toMatchObject({ ok: true, reason: "sealed" });
  });

  it("round-trips the snapshot through a temp file and leaves the source untouched", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "indexarc-verify-src-"));
    const file = path.join(dir, "snap.iabak");
    const body = JSON.stringify({ format: "indexarc-emergency", files: { notes: "Yg==" } });
    fs.writeFileSync(file, body);
    expect(verifySnapshotFile(file).ok).toBe(true);
    expect(fs.readFileSync(file, "utf8")).toBe(body);
    fs.rmSync(dir, { recursive: true, force: true });
  });
});
