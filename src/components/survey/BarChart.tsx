"use client";
import { useState } from "react";

/**
 * Горизонтальные столбики на вопрос: одна серия (все ответы) или до трёх сегментов рядом.
 * Наведение подсвечивает строку и показывает число и долю; переключатель «% / шт.»; значения подписаны всегда.
 * Цвета сегментов: синий, оранжевый, бирюзовый (проверены на различимость при дальтонизме на тёмном фоне).
 */
export const SERIES_COLORS = ["#338ced", "#e76624", "#00a888"];

export interface ChartBar {
  key: string;
  label: string;
  values: number[];
}

export function BarChart({ bars, base, series, mine }: { bars: ChartBar[]; base: number[]; series: string[]; mine?: string[] }) {
  const [mode, setMode] = useState<"pct" | "n">("pct");
  const [hover, setHover] = useState<string | null>(null);
  const val = (v: number, i: number) => (mode === "pct" ? (base[i] ? (v / base[i]) * 100 : 0) : v);
  const max = Math.max(1, ...bars.flatMap((b) => b.values.map((v, i) => val(v, i))));
  const fmt = (v: number, i: number) => (mode === "pct" ? `${Math.round(val(v, i))}%` : String(v));
  const multi = series.length > 1;
  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-center gap-3">
        {multi &&
          series.map((s, i) => (
            <span key={s} className="cap flex items-center gap-1.5">
              <i style={{ background: SERIES_COLORS[i], width: 10, height: 10, borderRadius: 2, display: "inline-block" }} />
              {s} <span>({base[i]})</span>
            </span>
          ))}
        <span className="ml-auto flex gap-1" role="group" aria-label="Показывать">
          {(["pct", "n"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={`chip ${mode === m ? "border-[#666] text-head" : ""}`}>
              {m === "pct" ? "%" : "шт."}
            </button>
          ))}
        </span>
      </div>
      <div className="grid gap-1.5">
        {bars.map((b) => (
          <div
            key={b.key}
            className={`grid grid-cols-[minmax(0,40%)_1fr] items-center gap-3 rounded-md px-1 py-0.5 ${hover === b.key ? "bg-panel-2" : ""}`}
            onMouseEnter={() => setHover(b.key)}
            onMouseLeave={() => setHover(null)}
            title={series.map((s, i) => `${s}: ${b.values[i]} из ${base[i]} (${base[i] ? Math.round((b.values[i] / base[i]) * 100) : 0}%)`).join("\n")}
          >
            <span className={`text-sm ${mine?.includes(b.key) ? "text-head" : ""}`}>
              {b.label}
              {mine?.includes(b.key) && <span className="cap"> · ваш ответ</span>}
            </span>
            <div className="grid gap-[2px]">
              {b.values.map((v, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className="h-3 min-w-0 flex-1">
                    <div style={{ width: `${(val(v, i) / max) * 100}%`, background: SERIES_COLORS[i], minWidth: v ? 3 : 0 }} className="h-3 rounded-r-[4px]" />
                  </div>
                  <span className="cap w-11 text-right tabular-nums">{fmt(v, i)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const dm = (d: string) => d.slice(5).split("-").reverse().join(".");

/** Законченные анкеты по дням */
export function DailyChart({ days }: { days: { day: string; n: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (!days.length) return <p className="cap">Законченных анкет пока нет</p>;
  const max = Math.max(1, ...days.map((d) => d.n));
  return (
    <div className="grid gap-1">
      <div className="flex h-24 items-end gap-[2px]">
        {days.map((d, i) => (
          <div key={d.day} className="flex h-full max-w-12 flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} title={`${dm(d.day)}: ${d.n}`}>
            <div style={{ height: `${Math.max(4, (d.n / max) * 100)}%`, background: SERIES_COLORS[0], opacity: hover == null || hover === i ? 1 : 0.45 }} className="w-full rounded-t-[4px]" />
          </div>
        ))}
      </div>
      <div className="cap flex justify-between">
        <span>{dm(days[0].day)}</span>
        <span>{hover != null ? `${dm(days[hover].day)}: ${days[hover].n}` : `всего ${days.reduce((a, d) => a + d.n, 0)}`}</span>
        <span>{dm(days[days.length - 1].day)}</span>
      </div>
    </div>
  );
}
