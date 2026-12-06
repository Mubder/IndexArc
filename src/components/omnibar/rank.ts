export interface OmnibarItem {
  id: string;
  title: string;
  kind: "entry" | "env" | "app" | "note" | "file" | "action";
  haystack: string;
}

function fuzzy(text: string, query: string): boolean {
  let at = 0;
  for (const char of text) {
    if (char === query[at]) at += 1;
    if (at === query.length) return true;
  }
  return false;
}

export function rankOmnibar(items: OmnibarItem[], query: string): OmnibarItem[] {
  const needle = query.trim().toLowerCase();
  if (!needle) return items.slice(0, 10);
  return items
    .map((item) => {
      const title = item.title.toLowerCase();
      const hay = `${title} ${item.haystack}`.toLowerCase();
      let score = 0;
      if (title === needle) score = 100;
      else if (title.startsWith(needle)) score = 80;
      else if (hay.includes(needle)) score = 50;
      else if (fuzzy(hay, needle)) score = 20;
      return { item, score };
    })
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
    .slice(0, 15)
    .map((row) => row.item);
}
