import { Fragment } from "react";
import type { StageSummaryData } from "@/db/schema";

const ruDay = (d: string) => (d ? new Date(`${d}T00:00:00Z`).toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).replace(/\s*г\.$/, "") : "");
const fmt = (n: number) => n.toLocaleString("ru-RU", { maximumFractionDigits: 2 });

/** Вывод этапа так, как он встанет на первую страницу этапа: тезис, цифры, пояснение, график, задачи */
export function SummaryView({ d, compact }: { d: StageSummaryData; compact?: boolean }) {
  const max = d.chart ? Math.max(...d.chart.rows.map((r) => r.value), 0) || 1 : 1;
  return (
    <div className="grid grid-cols-1 gap-5">
      {d.thesis ? <h2 className="max-w-[28ch] text-[28px] leading-[1.12]">{d.thesis}</h2> : <p className="mut">Главный вывод пока не написан.</p>}
      {d.numbers.length > 0 && (
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 border-t border-line-2 pt-4 sm:grid-cols-3">
          {d.numbers.map((n, i) => (
            <div key={i} className="min-w-0">
              <span className="kpi">{n.value}</span>
              <span className="mut mt-1 block text-[14px] leading-[1.35]">{n.label}</span>
            </div>
          ))}
        </div>
      )}
      {d.takeaway && <p className="prose-w text-[17px] leading-[1.45]">{d.takeaway}</p>}
      {!compact && d.chart && (
        <div className="grid grid-cols-1 gap-2.5">
          <div className="lbl">{d.chart.title || "График"}{d.chart.unit ? ` · ${d.chart.unit}` : ""}</div>
          <div className="hb">
            {d.chart.rows.map((r, i) => (
              <Fragment key={i}>
                <span className="min-w-0 break-words">{r.label}</span>
                <i style={{ ["--v" as string]: `${Math.round((r.value / max) * 100)}%` }} />
                <b>{fmt(r.value)}</b>
              </Fragment>
            ))}
          </div>
        </div>
      )}
      {!compact && d.tasks.length > 0 && (
        <div>
          <div className="lbl">Главные задачи</div>
          <ol className="lvs !mb-0">
            {d.tasks.map((t, i) => (
              <li key={i} className="flex-wrap !items-baseline">
                <span className="num mut w-[22px] shrink-0">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-[60%] flex-1 text-head">{t.title}</span>
                <span className="mut text-[13.5px] max-sm:basis-full max-sm:pl-[34px] sm:ml-auto">{[t.owner, t.due ? `до ${ruDay(t.due)}` : ""].filter(Boolean).join(" · ") || "без исполнителя и срока"}</span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
