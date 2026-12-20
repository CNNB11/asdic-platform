"use client";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { SHELL } from "@/i18n/dict/shell";

/** Кнопка «Скопировать»: кладёт готовый текст в буфер, чтобы вставить его в почту или мессенджер */
export function CopyText({ text, label, className = "btn btn-sm" }: { text: string; label: string; className?: string }) {
  const { t } = useI18n(SHELL);
  const [ok, setOk] = useState(false);
  return (
    <button
      type="button"
      className={className}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setOk(true);
          setTimeout(() => setOk(false), 1500);
        } catch {}
      }}
    >
      {ok ? t("Скопировано") : label}
    </button>
  );
}
