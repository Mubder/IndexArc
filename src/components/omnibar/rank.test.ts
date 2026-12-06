import { describe, expect, it } from "vitest";
import { rankOmnibar } from "./rank";

describe("omnibar ranking", () => {
  const items = [
    { id: "1", title: "OpenAI API key", kind: "entry" as const, haystack: "secret openai" },
    { id: "2", title: "OPENAI_API_KEY", kind: "env" as const, haystack: "env" },
    { id: "3", title: "Meeting notes", kind: "note" as const, haystack: "scratch" },
    { id: "4", title: "Open vault", kind: "action" as const, haystack: "unlock" },
  ];

  it("prefers an exact title, then a prefix, and keeps the kind", () => {
    expect(rankOmnibar(items, "OPENAI_API_KEY")[0]).toMatchObject({ id: "2", kind: "env" });
    expect(rankOmnibar(items, "open").map((item) => item.id)).toEqual(expect.arrayContaining(["1", "2", "4"]));
    expect(rankOmnibar(items, "meet").map((item) => item.title)).toEqual(["Meeting notes"]);
  });
});
