import { useState } from "react";
import { ShieldCheck } from "lucide-react";
import type { HealthReport, Settings } from "../../types";
import type { TranslationDict } from "../../utils/i18n";

export function VaultTrustCard({
  health,
  settings,
  encrypted,
  t,
}: {
  health: HealthReport | null;
  settings: Settings | null;
  encrypted: boolean;
  t: (key: keyof TranslationDict) => string;
}) {
  const [result, setResult] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const minutes = settings?.auto_lock_minutes ?? 0;
  const lockLabel = minutes > 0 ? `${t("trust_lock")} ${minutes}m` : t("trust_lock_off");

  const verify = async () => {
    setBusy(true);
    try {
      const res = await fetch("/api/emergency/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
      const data = await res.json();
      setResult(data?.ok ? t("trust_verify_ok") : data?.reason === "none" ? t("trust_none") : t("trust_verify_fail"));
    } catch {
      setResult(t("trust_verify_fail"));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="app-card p-4 space-y-3">
      <h2 className="text-sm font-semibold flex items-center gap-2" style={{ color: "var(--text)" }}>
        <ShieldCheck className="w-4 h-4" strokeWidth={1.75} /> {t("trust_title")}
      </h2>
      <dl className="grid grid-cols-2 gap-2 text-xs" style={{ color: "var(--text-dim)" }}>
        <div>{encrypted ? t("trust_cipher") : t("trust_plaintext")}</div>
        <div>{encrypted ? t("trust_kdf") : "—"}</div>
        <div>{lockLabel}</div>
        <div>{t("health_backups_label")}: {health?.backups?.count ?? 0}</div>
        <div>{t("health_snapshots_label")}: {health?.emergency?.count ?? 0}</div>
      </dl>
      <button type="button" className="quiet-btn text-xs" onClick={verify} disabled={busy}>
        {t("trust_verify")}
      </button>
      {result && <p className="text-xs" style={{ color: "var(--text)" }}>{result}</p>}
    </section>
  );
}
