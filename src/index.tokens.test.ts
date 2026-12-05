import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve("src/index.css"), "utf8");

describe("Kazma design scale", () => {
  it("keeps the approved Kazma colors", () => {
    expect(css).toContain("--bg-root: #080d18");
    expect(css).toContain("--bg-surface: #101a2e");
    expect(css).toContain("--text: #eef3fb");
    expect(css).toContain("--text-muted: #8b9bb3");
    expect(css).toContain("--bg-root: #f6f7f9");
    expect(css).toContain("--bg-surface: #ffffff");
    expect(css).toContain("--text: #0c1526");
    expect(css).toContain("--accent: #2563eb");
  });

  it("defines one radius, elevation, and focus scale", () => {
    for (const token of [
      "--radius-hair: 3px",
      "--radius-xs: 6px",
      "--radius-sm: 8px",
      "--radius-md: 12px",
      "--radius-lg: 14px",
      "--radius-pill: 999px",
      "--shadow-pop:",
      "--shadow-float:",
      "--shadow-card:",
      "--focus-ring:",
    ]) {
      expect(css).toContain(token);
    }
    expect(css).toContain("outline: 2px solid var(--accent-bright)");
  });

  it("routes chrome radii and pop shadows through the scale", () => {
    const offenders = css.split("\n").filter((line) => {
      if (line.includes("--radius-") || line.includes("--shadow-") || line.includes("glowPulse")) return false;
      return /border-radius:[^;]*(\d+px|rem)/.test(line) || /box-shadow:\s*0\s+\d/.test(line);
    });
    expect(offenders).toEqual([]);
    expect(css).toContain("border-radius: var(--radius-lg)");
    expect(css).toContain("box-shadow: var(--shadow-pop)");
    expect(css).toContain("box-shadow: var(--focus-ring)");
  });
});
