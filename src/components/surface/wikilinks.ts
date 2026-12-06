export interface NoteRef {
  title: string;
  content: string;
}

const LINK_RE = /\[\[([^\]\n]+)\]\]/g;

export function parseWikilinks(markdown: string): string[] {
  const found: string[] = [];
  for (const match of markdown.matchAll(LINK_RE)) {
    const title = match[1].trim();
    if (title && !found.includes(title)) found.push(title);
  }
  return found;
}

export function suggestTitles(titles: string[], query: string): string[] {
  const needle = query.trim().toLocaleLowerCase();
  if (!needle) return titles.slice(0, 8);
  return titles.filter((title) => title.toLocaleLowerCase().includes(needle)).slice(0, 8);
}

export function backlinksFor(notes: NoteRef[], title: string): string[] {
  const target = title.trim().toLocaleLowerCase();
  return notes
    .filter((note) => note.title.trim().toLocaleLowerCase() !== target)
    .filter((note) => parseWikilinks(note.content).some((link) => link.toLocaleLowerCase() === target))
    .map((note) => note.title);
}
