"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { CALC_KEYS, calcGoal, pace, type CalcValues } from "@/lib/goalMath";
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
  const set = (k: keyof CalcValues) => (e: React.ChangeEvent<HTMLInputElement>) => setV((p) => ({ ...p, [k]: e.target.inputMode === "decimal" ? e.target.value.replace(/[^\d.,]/g, "") : e.target.value }));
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
        <details className="grid gap-4" open={!!(v.revenue_now || v.repeat_revenue || v.cycle_days || v.traffic_conv)}>
          <summary className="cap cursor-pointer hover:text-head">Точнее: текущий доход, постоянные клиенты, цикл сделки</summary>
          <div className="mt-4 grid gap-4">
            <Field id="revenue_now" label="Сколько заработали за последние 12 месяцев" hint="Для оценки «реально или нет», приводится к сроку цели. Если бизнес новый, оставьте пустым." value={v.revenue_now} onChange={set("revenue_now")} num />
            <Field id="repeat_revenue" label="Сколько из цели дадут текущие клиенты повторными покупками" hint="На эту часть новые заявки не нужны." value={v.repeat_revenue} onChange={set("repeat_revenue")} num />
            <Field id="cycle_days" label="Сколько дней в среднем от заявки до оплаты" hint="Заявки придётся собрать раньше срока цели на это время." value={v.cycle_days} onChange={set("cycle_days")} placeholder="30" num />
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
              <div className="grid grid-cols-[auto_repeat(3,minmax(0,1fr))] items-center gap-2 text-center">
                <span />
                <span className="cap">Всего</span>
                <span className="cap">В месяц</span>
                <span className="cap">Темп</span>
                <Row label="Продажи" total={gm.salesTotal} month={gm.salesMonth} workDays={gm.workDays} />
                <Row label="Заявки" total={gm.leadsTotal} month={gm.leadsMonth} workDays={gm.workDays} />
                {gm.trafficMonth != null && <Row label="Обращения" total={(gm.trafficMonth * gm.leadsTotal) / gm.leadsMonth} month={gm.trafficMonth} workDays={gm.workDays} />}
              </div>
              <div className="grid gap-1.5">
                <p className="cap">
                  Срок {fmtNum(gm.months)} мес., средний чек {fmtNum(parseNum(v.avg_check) ?? 0)}
                  {cur ? ` ${cur}` : ""}.
                  {gm.newRevenue < (parseNum(v.revenue_target) ?? 0) ? ` Новые продажи нужны на ${fmtNum(Math.round(gm.newRevenue))}${cur ? ` ${cur}` : ""}, остальное дадут текущие клиенты.` : ""}
                  {gm.growth ? ` Цель в ${fmtNum(Math.round(gm.growth * 100) / 100)} раза больше текущего дохода за такой же срок.` : ""}
                </p>
                {gm.leadsUntil && (
                  <p className="text-head">Заявки нужно собрать до {gm.leadsUntil.toLocaleDateString("ru-RU")}: более поздние не успеют стать оплатой к сроку.</p>
                )}
              </div>
            </div>
            <div className="card p-5">
              <h3>Оценка</h3>
              <p className="mt-2 whitespace-pre-line">{gm.text.split("\n").filter((l) => l.startsWith("Оценка") || l.startsWith("Оценки")).join("\n").replace(/^Оценка: |^Оценки нет: /, "")}</p>
              <p className="cap mt-3">Допущения: средний чек и доля продаж не меняются весь срок, продажи идут равномерно. Это арифметика, а не прогноз рынка: нормы вашей ниши в расчёте не учтены.</p>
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
      <input id={p.id} name={p.id} className="field" type={p.type ?? "text"} inputMode={p.num ? "decimal" : undefined} value={p.num ? spaced(p.value) : (p.value ?? "")} placeholder={p.placeholder} onChange={p.onChange} />
    </label>
  );
}

/** 12000000 → «12 000 000» в поле ввода; в расчёт идёт число без пробелов */
function spaced(v?: string) {
  if (!v) return "";
  const [int, ...rest] = v.split(/([.,])/);
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + rest.join("");
}

function Row({ label, total, month, workDays }: { label: string; total: number; month: number; workDays: number }) {
  const p = pace(month, workDays);
  return (
    <>
      <span className="pr-2 text-left text-head">{label}</span>
      <Cell value={r(total)} />
      <Cell value={r(month)} />
      <Cell value={p.value} sub={p.unit} big />
    </>
  );
}

function Cell({ value, sub, big }: { value: string; sub?: string; big?: boolean }) {
  return (
    <div className={`rounded-[10px] border border-line px-2 py-2.5 ${big ? "bg-panel-2" : ""}`}>
      <div className={`tabular-nums text-head ${big ? "text-[24px] leading-[28px]" : "text-[19px] leading-[24px]"}`}>{value}</div>
      {sub && <div className="cap">{sub}</div>}
    </div>
  );
}
