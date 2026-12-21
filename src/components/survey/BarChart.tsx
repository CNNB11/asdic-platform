"use client";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { SURVEYF } from "@/i18n/dict/surveyform";

/**
 * Горизонтальные столбики на вопрос: одна серия (все ответы) или до трёх сегментов рядом.
 * Одна серия рисуется одним цветом текста, редкие ответы приглушены. Сегменты различаются не только цветом,
 * но и формой: сплошной, синий, контурный. Красный, жёлтый и зелёный заняты знаками светофора и здесь не используются.
 * Значение подписано у каждой строки; переключатель «% / шт.».
 */
const SERIES_STYLE: React.CSSProperties[] = [
  { background: "var(--head)" },
  { background: "#4f8df5" },
  { background: "transparent", boxShadow: "inset 0 0 0 1.5px var(--head)" },
];

export interface ChartBar {
  key: string;
  label: string;
  values: number[];
}

export function BarChart({ bars, base, series, mine }: { bars: ChartBar[]; base: number[]; series: string[]; mine?: string[] }) {
  const { t } = useI18n(SURVEYF);
  const [mode, setMode] = useState<"pct" | "n">("pct");
  const [hover, setHover] = useState<string | null>(null);
  const val = (v: number, i: number) => (mode === "pct" ? (base[i] ? (v / base[i]) * 100 : 0) : v);
  const max = Math.max(1, ...bars.flatMap((b) => b.values.map((v, i) => val(v, i))));
  const fmt = (v: number, i: number) => (mode === "pct" ? `${Math.round(val(v, i))}%` : String(v));
  const multi = series.length > 1;
  return (
    <div className="grid grid-cols-1 gap-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        {multi &&
          series.map((s, i) => (
            <span key={s} className="flex items-center gap-2 text-[13.5px]">
              <i style={{ ...SERIES_STYLE[i], width: 12, height: 12, borderRadius: 3, display: "inline-block" }} />
              <bdi>{s}</bdi> <span className="dim num">{base[i]}</span>
            </span>
          ))}
        <span className="seg seg-sm ms-auto" role="group" aria-label={t("Показывать")}>
          {(["pct", "n"] as const).map((m) => (
            <button key={m} type="button" onClick={() => setMode(m)} className={mode === m ? "on" : undefined} aria-pressed={mode === m}>
              {m === "pct" ? "%" : t("шт.")}
            </button>
          ))}
        </span>
      </div>
      <div className="grid grid-cols-1 gap-1">
        {bars.map((b) => {
          // Редкий ответ: меньше десятой части выборки
          const rare = !multi && base[0] > 0 && b.values[0] / base[0] < 0.1;
          return (
            <div
              key={b.key}
              className="grid grid-cols-[minmax(0,38%)_minmax(0,1fr)] items-center gap-3 rounded-md px-1.5 py-1"
              style={hover === b.key ? { background: "color-mix(in srgb, var(--head) 5%, transparent)" } : undefined}
              onMouseEnter={() => setHover(b.key)}
              onMouseLeave={() => setHover(null)}
              title={series.map((s, i) => t("{s}: {a} из {b} ({p}%)", { s, a: b.values[i], b: base[i], p: base[i] ? Math.round((b.values[i] / base[i]) * 100) : 0 })).join("\n")}
            >
              <span className={`text-[14.5px] ${mine?.includes(b.key) ? "text-head" : ""}`}>
                <bdi>{b.label}</bdi>
                {mine?.includes(b.key) && <span className="dim"> {t("· ваш ответ")}</span>}
              </span>
              <div className="grid grid-cols-1 gap-[2px]">
                {b.values.map((v, i) => (
                  <div key={i} className="flex items-center gap-2.5">
                    <div className="h-3 min-w-0 flex-1">
                      <div style={{ ...(rare ? { background: "var(--muted)" } : SERIES_STYLE[i]), width: `${(val(v, i) / max) * 100}%`, minWidth: v ? 2 : 0 }} className="h-3 rounded-e-[4px]" />
                    </div>
                    <b className="num w-11 text-end text-[14px] font-normal text-head">{fmt(v, i)}</b>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const dm = (d: string) => d.slice(5).split("-").reverse().join(".");

/** Законченные анкеты по дням */
export function DailyChart({ days }: { days: { day: string; n: number }[] }) {
  const { t } = useI18n(SURVEYF);
  const [hover, setHover] = useState<number | null>(null);
  if (!days.length) return <p className="text-[14px]">{t("Законченных анкет пока нет")}</p>;
  const max = Math.max(1, ...days.map((d) => d.n));
  return (
    <div className="grid grid-cols-1 gap-1.5">
      <div className="flex h-24 items-end gap-[2px] border-b border-line" dir="ltr">
        {days.map((d, i) => (
          <div key={d.day} className="flex h-full max-w-12 flex-1 items-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)} title={`${dm(d.day)}: ${d.n}`}>
            <div style={{ height: `${Math.max(4, (d.n / max) * 100)}%`, background: "var(--head)", opacity: hover == null || hover === i ? 1 : 0.4 }} className="w-full rounded-t-[4px]" />
          </div>
        ))}
      </div>
      <div className="cap flex justify-between" dir="ltr">
        <span>{dm(days[0].day)}</span>
        <span className="text-head" dir="auto">{hover != null ? `${dm(days[hover].day)}: ${days[hover].n}` : t("всего {n}, в лучший день {max}", { n: days.reduce((a, d) => a + d.n, 0), max })}</span>
        <span>{dm(days[days.length - 1].day)}</span>
      </div>
    </div>
  );
}
