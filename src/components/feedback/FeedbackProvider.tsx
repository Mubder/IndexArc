import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Check, Info, X } from "lucide-react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { useToasts } from "../app/useToasts";

export type ToastType = "success" | "error" | "info";

interface FeedbackApi {
  showToast: (message: string, type?: ToastType) => void;
  markCopied: (key: string, message?: string) => void;
  isCopied: (key: string) => boolean;
}

const FeedbackContext = createContext<FeedbackApi | null>(null);

const CHECK_MS = 1600;

export function FeedbackProvider({ children }: { children: ReactNode }) {
  const { showToast, toasts } = useToasts();
  const [checks, setChecks] = useState<Record<string, number>>({});

  const markCopied = useCallback((key: string, message?: string) => {
    setChecks((prev) => ({ ...prev, [key]: Date.now() }));
    if (message) showToast(message, "success");
    window.setTimeout(() => {
      setChecks((prev) => {
        if (!(key in prev)) return prev;
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }, CHECK_MS);
  }, [showToast]);

  const isCopied = useCallback((key: string) => key in checks, [checks]);

  const api = useMemo(() => ({ showToast, markCopied, isCopied }), [showToast, markCopied, isCopied]);

  return (
    <FeedbackContext.Provider value={api}>
      <Tooltip.Provider delayDuration={400}>
        {children}
        <div className="toast-wrap" aria-live="polite">
          {toasts.map((item) => (
            <div key={item.id} className={`toast ${item.type}`}>
              <div className="toast-icon">
                {item.type === "success" && <Check className="w-3.5 h-3.5" strokeWidth={1.75} />}
                {item.type === "error" && <X className="w-3.5 h-3.5" strokeWidth={1.75} />}
                {item.type === "info" && <Info className="w-3.5 h-3.5" strokeWidth={1.75} />}
              </div>
              <span>{item.message}</span>
            </div>
          ))}
        </div>
      </Tooltip.Provider>
    </FeedbackContext.Provider>
  );
}

export function useFeedback(): FeedbackApi {
  const ctx = useContext(FeedbackContext);
  if (!ctx) throw new Error("useFeedback must be used inside FeedbackProvider");
  return ctx;
}
