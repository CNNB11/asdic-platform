"use client";
import { useState } from "react";

/** Каталог инструментов на главной: поиск, вкладки и сетка карточек одинаковой ширины с воздухом между ними */
export type ToolItem = { key: string; search: string; live: boolean; mine: boolean; node: React.ReactNode };

const TABS = [
  { key: "all", label: "Все" },
  { key: "live", label: "Работают" },
  { key: "mine", label: "Мои" },
  { key: "soon", label: "Скоро" },
] as const;

export function ToolGrid({ items }: { items: ToolItem[] }) {
  const [q, setQ] = useState("");
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("all");
  const needle = q.trim().toLowerCase();
  const shown = items.filter(
    (it) =>
      (!needle || it.search.toLowerCase().includes(needle)) &&
      (tab === "all" || (tab === "live" && it.live) || (tab === "soon" && !it.live) || (tab === "mine" && it.mine)),
  );
  const live = items.filter((i) => i.live).length;

  return (
    <section className="grid gap-5">
      <label className="tool-search">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Найти инструмент: анкета, цель, бренд…" aria-label="Найти инструмент" />
      </label>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="tool-tabs" role="tablist" aria-label="Какие инструменты показать">
          {TABS.map((t) => (
            <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
        <span className="text-[15px] text-[#e8e8e8]">
          <b className="font-medium text-white">{items.length}</b> инструментов · <b className="font-medium text-white">{live}</b> работают
        </span>
      </div>
      {shown.length ? (
        <div className="tool-grid">
          {shown.map((it) => (
            <div key={it.key} className="grid">
              {it.node}
            </div>
          ))}
        </div>
      ) : (
        <p className="py-10 text-[15px] text-[#c9c9c6]">Ничего не нашли. Попробуйте другое слово или вкладку «Все».</p>
      )}
    </section>
  );
}
