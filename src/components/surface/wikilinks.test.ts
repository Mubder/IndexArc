import { describe, expect, it } from "vitest";
import { backlinksFor, parseWikilinks, suggestTitles } from "./wikilinks";

describe("wikilinks", () => {
  const notes = [
    { title: "Alpha", content: "See [[Beta]] and [[Gamma]]." },
    { title: "Beta", content: "Back to [[Alpha]]." },
    { title: "Gamma", content: "No links." },
  ];

  it("parses unique titles and finds backlinks", () => {
    expect(parseWikilinks(notes[0].content)).toEqual(["Beta", "Gamma"]);
    expect(parseWikilinks("[[Alpha]] and [[Alpha]]")).toEqual(["Alpha"]);
    expect(backlinksFor(notes, "Alpha")).toEqual(["Beta"]);
    expect(backlinksFor(notes, "Gamma")).toEqual(["Alpha"]);
  });

  it("suggests titles by prefix or substring, including Arabic", () => {
    expect(suggestTitles(["ملاحظات", "Meeting", "Mail"], "me")).toEqual(["Meeting"]);
    expect(suggestTitles(["ملاحظات", "Meeting"], "ملاح")).toEqual(["ملاحظات"]);
  });
});
