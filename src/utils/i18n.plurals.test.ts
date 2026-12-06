import { describe, expect, it } from "vitest";
import { arabicPlural, formatVaultNumber, type ArabicForms } from "./plurals";

const lines: ArabicForms = {
  zero: "0 سطر",
  one: "سطر واحد",
  two: "سطران",
  few: "أسطر",
  many: "سطراً",
  other: "سطر",
};

describe("Arabic plurals", () => {
  it("uses the six CLDR categories", () => {
    expect(arabicPlural(0, lines)).toBe("0 سطر");
    expect(arabicPlural(1, lines)).toBe("سطر واحد");
    expect(arabicPlural(2, lines)).toBe("سطران");
    expect(arabicPlural(3, lines)).toBe("أسطر");
    expect(arabicPlural(15, lines)).toBe("سطراً");
    expect(arabicPlural(100, lines)).toBe("سطر");
  });

  it("formats numbers for the active language", () => {
    expect(formatVaultNumber(1000, "en")).toBe("1,000");
    expect(formatVaultNumber(1000, "ar")).toContain("١");
  });
});
