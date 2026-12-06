import { describe, expect, it } from "vitest";
import { VaultLexicon } from "./lexicon";

describe("vault lexicon", () => {
  it("hydrates project identifiers and forgets them on lock", () => {
    const lexicon = new VaultLexicon();
    lexicon.hydrate({
      apps: ["IndexArc"],
      envKeys: ["OPENAI_API_KEY"],
      tags: ["billing"],
      noteTitles: ["[[ملاحظات]]"],
    });
    expect(lexicon.has("IndexArc")).toBe(true);
    expect(lexicon.has("OPENAI_API_KEY")).toBe(true);
    expect(lexicon.complete("open")).toEqual(["openai_api_key"]);
    expect(lexicon.has("ملاحظات")).toBe(true);
    lexicon.clear();
    expect(lexicon.size()).toBe(0);
    expect(lexicon.complete("open")).toEqual([]);
  });
});
