import React from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Settings } from "../types";
import { getTranslation } from "../utils/i18n";

interface ConfirmModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: "danger" | "primary";
  settings?: Settings | null;
}

export const ConfirmModal: React.FC<ConfirmModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText,
  cancelText,
  variant = "danger",
  settings = null,
}) => {
  const t = (key: Parameters<typeof getTranslation>[1]) => getTranslation(settings, key);

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="lab-overlay" />
        <Dialog.Content className="lab-dialog p-6 space-y-4" dir="auto">
          <Dialog.Title className="text-lg font-semibold" style={{ color: "var(--text)" }}>{title}</Dialog.Title>
          <Dialog.Description className="text-sm" style={{ color: "var(--text-dim)" }}>{message}</Dialog.Description>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 text-sm"
              style={{ color: "var(--text-muted)" }}
            >
              {cancelText || t("identify_cancel_btn")}
            </button>
            <button
              type="button"
              onClick={onConfirm}
              className="px-4 py-1.5 rounded-lg text-sm font-medium"
              style={{
                background: variant === "danger" ? "var(--danger)" : "var(--accent)",
                color: "white",
              }}
            >
              {confirmText || t("identify_save_btn")}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
