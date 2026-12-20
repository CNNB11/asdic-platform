"use client";
import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <input readOnly value={url} className="field min-w-0 flex-1" style={{ minHeight: 36, padding: "6px 12px", fontSize: 14 }} onFocus={(e) => e.currentTarget.select()} />
      <button
        type="button"
        className="btn btn-sm"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setOk(true);
            setTimeout(() => setOk(false), 1500);
          } catch {}
        }}
      >
        {ok ? "Скопировано" : "Копировать"}
      </button>
    </div>
  );
}
