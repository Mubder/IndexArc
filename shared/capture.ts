export interface CaptureDraft {
  value: string;
  type: "unidentified";
  name: string;
  raw_fragment: string;
  labels: ["triage"];
  type_aliases: [];
  status: "needs_review";
  family: "unknown";
}

/** Clipboard or typed text becomes an unidentified triage entry. Empty input is refused. */
export function captureRecord(text: string): CaptureDraft | null {
  const value = text.replace(/\r\n/g, "\n").trim();
  if (!value) return null;
  const first = value.split("\n")[0].trim();
  return {
    value,
    type: "unidentified",
    name: first.slice(0, 80) || "Captured",
    raw_fragment: value.slice(0, 500),
    labels: ["triage"],
    type_aliases: [],
    status: "needs_review",
    family: "unknown",
  };
}

export function registerCaptureShortcut(
  api: { register: (accelerator: string, callback: () => void) => boolean },
  accelerator: string,
  onCapture: () => void,
): boolean {
  const shortcut = accelerator.trim();
  if (!shortcut) return false;
  return api.register(shortcut, onCapture);
}
