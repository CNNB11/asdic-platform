"use client";
import { useState } from "react";

/** Кнопка «Скопировать»: кладёт готовый текст в буфер, чтобы вставить его в почту или мессенджер */
export function CopyText({ text, label, className = "btn btn-sm" }: { text: string; label: string; className?: string }) {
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
      {ok ? "Скопировано" : label}
    </button>
  );
}
