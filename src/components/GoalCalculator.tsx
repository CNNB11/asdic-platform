"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { CALC_KEYS, calcGoal, type CalcValues } from "@/lib/goalMath";
import { fmtNum, parseNum } from "@/lib/num";


const VERDICT = {
  realistic: { label: "Реально", color: "var(--green)" },
  stretch: { label: "Напряжённо", color: "var(--amber)" },
  unrealistic: { label: "Нереально без изменений", color: "var(--red)" },
  unknown: { label: "Не с чем сравнить", color: "var(--muted)" },
} as const;

const r = (n: number) => fmtNum(n >= 100 ? Math.round(n) : Math.ceil(n * 10) / 10);

export function GoalCalculator({ initial }: { initial: CalcValues }) {
  const [v, setV] = useState<CalcValues>(initial);
  const set = (k: keyof CalcValues) => (e: React.ChangeEvent<HTMLInputElement>) => setV((p) => ({ ...p, [k]: e.target.value }));
  const gm = useMemo(() => calcGoal(v), [v]);
  const query = useMemo(() => {
    const q = new URLSearchParams();
    for (const k of CALC_KEYS) if (v[k]) q.set(k, String(v[k]));
    return q.toString();
  }, [v]);
  const cur = (v.currency ?? "").trim();
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    const url = `${location.origin}/calc?${query}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Ссылка на расчёт", url);
    }
  };

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <form className="card grid content-start gap-4 p-5" onSubmit={(e) => e.preventDefault()}>
        <h3>Ваша цель</h3>
        <div className="grid grid-cols-[minmax(0,1fr)_90px] gap-3">
          <Field id="revenue_target" label="Сколько хотите заработать" hint="Доход за весь период" value={v.revenue_target} onChange={set("revenue_target")} placeholder="12 000 000" num />
          <Field id="currency" label="Валюта" value={v.currency} onChange={set("currency")} placeholder="₽" />
        </div>
        <Field id="period_end" label="К какой дате" value={v.period_end} onChange={set("period_end")} type="date" />
        <Field id="avg_check" label="Средний чек" value={v.avg_check} onChange={set("avg_check")} placeholder="200 000" num />
        <Field id="lead_conv" label="Сколько заявок из 100 становятся продажей, %" value={v.lead_conv} onChange={set("lead_conv")} placeholder="20" num />
        <details className="grid gap-4">
          <summary className="cap cursor-pointer hover:text-head">Точнее: текущий доход, обращения, рабочие дни</summary>
          <div className="mt-4 grid gap-4">
            <Field id="revenue_now" label="Сколько зарабатываете за такой же период сейчас" hint="Нужно для оценки «реально или нет». Если бизнес новый, оставьте пустым." value={v.revenue_now} onChange={set("revenue_now")} num />
            <Field id="traffic_conv" label="Сколько обращений или визитов из 100 становятся заявкой, %" value={v.traffic_conv} onChange={set("traffic_conv")} placeholder="3" num />
            <Field id="work_days" label="Рабочих дней в месяце" value={v.work_days} onChange={set("work_days")} placeholder="22" num />
          </div>
        </details>
      </form>

      <section className="grid content-start gap-4" aria-live="polite">
        {!gm ? (
          <div className="card p-5">
            <h3>Результат</h3>
            <p className="mt-2">Заполните доход, дату, средний чек и долю заявок, которые становятся продажей. Расчёт появится сразу.</p>
          </div>
        ) : (
          <>
            <div className="card grid gap-4 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3>Что нужно делать</h3>
                <span className="chip" style={{ color: VERDICT[gm.verdict].color, borderColor: VERDICT[gm.verdict].color }}>{VERDICT[gm.verdict].label}</span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <Num label="" head="Всего" />
                <Num label="" head="В месяц" />
                <Num label="" head="В рабочий день" />
                <Num value={r(gm.salesTotal)} label="продаж" />
                <Num value={r(gm.salesMonth)} label="продаж" />
                <Num value={r(gm.salesDay)} label="продаж" big />
                <Num value={r(gm.leadsMonth * gm.months)} label="заявок" />
                <Num value={r(gm.leadsMonth)} label="заявок" />
                <Num value={r(gm.leadsDay)} label="заявок" big />
                {gm.trafficMonth != null && gm.trafficDay != null && (
                  <>
                    <Num value={r(gm.trafficMonth * gm.months)} label="обращений" />
                    <Num value={r(gm.trafficMonth)} label="обращений" />
                    <Num value={r(gm.trafficDay)} label="обращений" big />
                  </>
                )}
              </div>
              <p className="cap">
                Срок {fmtNum(gm.months)} мес., средний чек {fmtNum(parseNum(v.avg_check) ?? 0)}
                {cur ? ` ${cur}` : ""}.{gm.growth ? ` Цель в ${fmtNum(Math.round(gm.growth * 100) / 100)} раза больше текущего дохода.` : ""}
              </p>
            </div>
            <div className="card p-5">
              <h3>Оценка</h3>
              <p className="mt-2 whitespace-pre-line">{gm.text.split("\n").filter((l) => l.startsWith("Оценка") || l.startsWith("Оценки")).join("\n").replace(/^Оценка: |^Оценки нет: /, "")}</p>
              <p className="cap mt-3">Допущения: средний чек и доля продаж не меняются весь срок, продажи идут равномерно. Это арифметика, а не прогноз рынка.</p>
            </div>
            <div className="card grid gap-3 p-5">
              <h3>Что дальше</h3>
              <p>Сохраните расчёт в план ASDIC™: он станет целью с цифрами, а этап Control будет сверять факт с этим темпом каждую неделю.</p>
              <div className="flex flex-wrap gap-3">
                <Link href={`/calc/save?${query}`} className="btn btn-primary">
                  Сохранить в план
                </Link>
                <button type="button" onClick={copy} className="btn">
                  {copied ? "Ссылка скопирована" : "Скопировать ссылку на расчёт"}
                </button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}

function Field(p: { id: string; label: string; hint?: string; value?: string; placeholder?: string; type?: string; num?: boolean; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <label className="grid gap-1.5" htmlFor={p.id}>
      <span className="text-head">{p.label}</span>
      {p.hint && <span className="cap">{p.hint}</span>}
      <input id={p.id} name={p.id} className="field" type={p.type ?? "text"} inputMode={p.num ? "decimal" : undefined} value={p.value ?? ""} placeholder={p.placeholder} onChange={p.onChange} />
    </label>
  );
}

function Num({ value, label, head, big }: { value?: string; label: string; head?: string; big?: boolean }) {
  if (head) return <span className="cap">{head}</span>;
  return (
    <div className={`rounded-[10px] border border-line px-2 py-3 ${big ? "bg-panel-2" : ""}`}>
      <div className={`tabular-nums text-head ${big ? "text-[26px] leading-[30px]" : "text-[20px] leading-[26px]"}`}>{value}</div>
      <div className="cap">{label}</div>
    </div>
  );
}
