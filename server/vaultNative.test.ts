import { describe, expect, it } from "vitest";
import { loadVaultCore, vaultCoreReady } from "./vaultNative";

describe("vault-core Node-API addon", () => {
  it("loads in Node and round-trips a sealed string", () => {
    const ready = vaultCoreReady();
    expect(ready).toEqual({ version: "0.1.0", roundTrip: true });
    const addon = loadVaultCore();
    expect(addon).not.toBeNull();
    const blob = addon!.sealText("pw", "note", "secret");
    expect(addon!.openText("pw", "note", blob)).toBe("secret");
    expect(() => addon!.openText("pw", "other", blob)).toThrow(/open failed/);
  });
});
