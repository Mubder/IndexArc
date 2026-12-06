import { describe, expect, it, vi } from "vitest";
import { captureRecord, registerCaptureShortcut } from "../shared/capture";
import { expiryState } from "../src/lib/expiry";

describe("quick capture and secret expiry", () => {
  it("builds an unidentified triage record and ignores empty text", () => {
    const draft = captureRecord("  sk-live\nsecond");
    expect(draft).toMatchObject({ family: "unknown", status: "needs_review", labels: ["triage"], name: "sk-live" });
    expect(captureRecord("   ")).toBeNull();
  });

  it("registers a global shortcut and skips a blank accelerator", () => {
    const register = vi.fn(() => true);
    expect(registerCaptureShortcut({ register }, "CommandOrControl+Alt+Shift+I", () => {})).toBe(true);
    expect(register).toHaveBeenCalledOnce();
    expect(registerCaptureShortcut({ register }, "  ", () => {})).toBe(false);
  });

  it("marks secrets expired and expiring soon", () => {
    const now = Date.parse("2026-12-06T00:00:00.000Z");
    expect(expiryState(undefined, now)).toBe("none");
    expect(expiryState("2026-12-01T00:00:00.000Z", now)).toBe("expired");
    expect(expiryState("2026-12-08T00:00:00.000Z", now)).toBe("soon");
    expect(expiryState("2027-01-01T00:00:00.000Z", now)).toBe("ok");
  });
});
