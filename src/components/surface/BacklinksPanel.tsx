import { useState } from "react";
import { backlinksFor, type NoteRef } from "./wikilinks";

export function BacklinksPanel({
  notes,
  title,
  onOpen,
}: {
  notes: NoteRef[];
  title: string;
  onOpen: (title: string) => void;
}) {
  const [open, setOpen] = useState(true);
  const links = backlinksFor(notes, title);
  return (
    <section>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open}>
        Backlinks ({links.length})
      </button>
      {open && (
        <ul>
          {links.map((link) => (
            <li key={link}>
              <button type="button" onClick={() => onOpen(link)}>{link}</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
