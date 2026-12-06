export type ExpiryState = "none" | "ok" | "soon" | "expired";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export function expiryState(expiresAt: string | undefined, now: number, soonMs = WEEK_MS): ExpiryState {
  if (!expiresAt) return "none";
  const at = Date.parse(expiresAt);
  if (!Number.isFinite(at)) return "none";
  if (at <= now) return "expired";
  if (at - now <= soonMs) return "soon";
  return "ok";
}
