"use client";
import { useState } from "react";

export function CopyLink({ url }: { url: string }) {
  const [ok, setOk] = useState(false);
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <input readOnly value={url} className="field min-w-0 flex-1 py-1.5 text-sm" onFocus={(e) => e.currentTarget.select()} />
      <button
        type="button"
        className="btn"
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
