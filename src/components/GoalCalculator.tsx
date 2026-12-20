"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { CALC_KEYS, calcGoal, pace, type CalcValues } from "@/lib/goalMath";
import { fmtNum, parseNum } from "@/lib/num";


const VERDICT = {
  realistic: "Реально",
  stretch: "Напряжённо",
  unrealistic: "Нереально без изменений",
  unknown: "Не с чем сравнить",
} as const;

/** Сценарии «что если»: меняют только ответ справа, в план сохраняется расчёт «как есть» */
const WHAT_IF = [
  { key: "base", label: "Как есть", check: 1, conv: 1 },
  { key: "check", label: "Чек +10%", check: 1.1, conv: 1 },
  { key: "conv", label: "Конверсия +20%", check: 1, conv: 1.2 },
] as const;

const r = (n: number) => fmtNum(n >= 100 ? Math.round(n) : Math.ceil(n * 10) / 10);

/** «6,2 заявки», «5 заявок», «1 заявка»: дробное число всегда с родительным единственного */
function noun(value: string, forms: [string, string, string]) {
  if (/[.,]/.test(value)) return forms[1];
  const n = Number(value.replace(/\s/g, "")) || 0;
  const a = n % 10;
  const b = n % 100;
  return a === 1 && b !== 11 ? forms[0] : a >= 2 && a <= 4 && (b < 12 || b > 14) ? forms[1] : forms[2];
}

export function GoalCalculator({ initial }: { initial: CalcValues }) {
  const [v, setV] = useState<CalcValues>(initial);
  const [what, setWhat] = useState<(typeof WHAT_IF)[number]["key"]>("base");
  const set = (k: keyof CalcValues) => (e: React.ChangeEvent<HTMLInputElement>) => setV((p) => ({ ...p, [k]: e.target.inputMode === "decimal" ? e.target.value.replace(/[^\d.,]/g, "") : e.target.value }));
  const base = useMemo(() => calcGoal(v), [v]);
  const sc = WHAT_IF.find((w) => w.key === what) ?? WHAT_IF[0];
  const gm = useMemo(() => {
    if (sc.key === "base") return base;
    const check = (parseNum(v.avg_check) ?? 0) * sc.check;
    const conv = Math.min(100, (parseNum(v.lead_conv) ?? 0) * sc.conv);
    return calcGoal({ ...v, avg_check: String(check), lead_conv: String(conv) });
  }, [v, sc, base]);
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

  const baseLead = base ? pace(base.leadsMonth, base.workDays) : null;
  // Сценарий показываем в тех же единицах, что и расчёт «как есть»: иначе «1,2 в день» и «4,7 в неделю» не сравнить
  const lead = gm && baseLead ? { unit: baseLead.unit, value: r(baseLead.unit === "в рабочий день" ? gm.leadsMonth / gm.workDays : baseLead.unit === "в неделю" ? gm.leadsMonth / (52 / 12) : gm.leadsMonth) } : null;
  const every = lead?.unit === "в рабочий день" ? "Нужно каждый рабочий день" : lead?.unit === "в неделю" ? "Нужно каждую неделю" : "Нужно каждый месяц";
  const covered = gm?.growth ? Math.max(0, Math.min(100, Math.round(100 / gm.growth))) : null;
  const verdictText = gm ? gm.text.split("\n").filter((l) => l.startsWith("Оценка") || l.startsWith("Оценки")).join(" ").replace(/^Оценка: [^,.]+[,.]\s*|^Оценки нет: /, "").replace(/^./, (c) => c.toUpperCase()) : "";

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <form className="card card-p grid grid-cols-1 content-start gap-4" onSubmit={(e) => e.preventDefault()}>
        <span className="lbl">Что известно</span>
        <div className="grid grid-cols-[minmax(0,1fr)_84px] items-end gap-3">
          <Field id="revenue_target" label="Сколько хотите заработать" hint="Доход за весь период" value={v.revenue_target} onChange={set("revenue_target")} placeholder="12 000 000" num />
          <Field id="currency" label="Валюта" value={v.currency} onChange={set("currency")} placeholder="₽" />
        </div>
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
          <Field id="period_end" label="К какой дате" value={v.period_end} onChange={set("period_end")} type="date" />
          <Field id="avg_check" label="Средний чек" value={v.avg_check} onChange={set("avg_check")} placeholder="200 000" num />
        </div>
        <Field id="lead_conv" label="Сколько заявок из 100 становятся продажей" value={v.lead_conv} onChange={set("lead_conv")} placeholder="20" num />
        <details className="grid grid-cols-1 gap-4 border-t border-line pt-4" open={!!(v.revenue_now || v.repeat_revenue || v.cycle_days || v.traffic_conv)}>
          <summary className="cursor-pointer text-[14.5px] text-text hover:text-head">Точнее: текущий доход, постоянные клиенты, цикл сделки</summary>
          <div className="mt-4 grid grid-cols-1 gap-4">
            <Field id="revenue_now" label="Сколько заработали за последние 12 месяцев" hint="Для оценки «реально или нет», приводится к сроку цели. Если бизнес новый, оставьте пустым." value={v.revenue_now} onChange={set("revenue_now")} num />
            <Field id="repeat_revenue" label="Сколько из цели дадут текущие клиенты повторными покупками" hint="На эту часть новые заявки не нужны." value={v.repeat_revenue} onChange={set("repeat_revenue")} num />
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
              <Field id="cycle_days" label="Дней от заявки до оплаты" hint="Заявки придётся собрать раньше срока." value={v.cycle_days} onChange={set("cycle_days")} placeholder="30" num />
              <Field id="work_days" label="Рабочих дней в месяце" hint="Обычно 22." value={v.work_days} onChange={set("work_days")} placeholder="22" num />
            </div>
            <Field id="traffic_conv" label="Сколько обращений или визитов из 100 становятся заявкой" value={v.traffic_conv} onChange={set("traffic_conv")} placeholder="3" num />
          </div>
        </details>
        <div className="grid grid-cols-1 gap-2 border-t border-line pt-4">
          <span className="lbl">Что если</span>
          <div className="seg w-fit" role="group" aria-label="Сценарий">
            {WHAT_IF.map((w) => (
              <button key={w.key} type="button" className={w.key === what ? "on" : ""} aria-pressed={w.key === what} onClick={() => setWhat(w.key)}>
                {w.label}
              </button>
            ))}
          </div>
          <span className="cap">Сценарий меняет только ответ справа. В план сохраняется расчёт «как есть».</span>
        </div>
      </form>

      <section className="grid grid-cols-1 content-start gap-5" aria-live="polite">
        {!gm || !lead ? (
          <div className="empty">
            <span className="text-head">Ответ появится здесь</span>
            <span className="prose-w">Заполните доход, дату, средний чек и долю заявок, которые становятся продажей. Считается сразу, без ИИ и без кредитов.</span>
          </div>
        ) : (
          <>
            <div className="card card-p grid grid-cols-1 gap-4">
              <div>
                <span className="lbl">{every}</span>
                <div className="mt-2 whitespace-nowrap text-[clamp(40px,7vw,64px)] leading-none tracking-[-0.04em] text-head tabular-nums">
                  {lead.value} {noun(lead.value, ["заявка", "заявки", "заявок"])}
                </div>
                {sc.key !== "base" && baseLead && (
                  <p className="mt-2 text-text">
                    Сценарий «{sc.label}». Без него нужно {baseLead.value} {baseLead.unit}.
                  </p>
                )}
              </div>
              {covered != null && gm.growth != null && (
                <div>
                  <div className="ln" style={{ "--v": `${covered}%` } as React.CSSProperties}>
                    <i />
                  </div>
                  <p className="text-text">
                    {gm.growth <= 1
                      ? "Текущий доход уже покрывает цель за такой же срок."
                      : `Текущий доход покрывает ${covered}% цели. Цель в ${fmtNum(Math.round(gm.growth * 100) / 100)} раза больше, чем вы зарабатываете за такой же срок.`}
                  </p>
                </div>
              )}
              <div className="grid grid-cols-1 border-t border-line sm:grid-cols-3">
                <Stat label="Продаж" value={r(gm.salesTotal)} sub={`за срок, ${r(gm.salesMonth)} в месяц`} />
                <Stat label="Заявок" value={r(gm.leadsTotal)} sub={`за срок, ${r(gm.leadsMonth)} в месяц`} line />
                {gm.trafficMonth != null ? <Stat label="Обращений" value={r(gm.trafficMonth)} sub="в месяц" line /> : <Stat label="Срок" value={fmtNum(gm.months)} sub="месяцев до даты" line />}
              </div>
              <div className="banner !items-start">
                <span>
                  <span className="text-head">{VERDICT[gm.verdict]}.</span> {verdictText}
                </span>
              </div>
              {gm.leadsUntil && <p className="text-head">Заявки нужно собрать до {gm.leadsUntil.toLocaleDateString("ru-RU")}: более поздние не успеют стать оплатой к сроку.</p>}
              <p className="cap">
                Средний чек {fmtNum(Math.round((parseNum(v.avg_check) ?? 0) * sc.check))}
                {cur ? ` ${cur}` : ""}.
                {gm.newRevenue < (parseNum(v.revenue_target) ?? 0) ? ` Новые продажи нужны на ${fmtNum(Math.round(gm.newRevenue))}${cur ? ` ${cur}` : ""}, остальное дадут текущие клиенты.` : ""} Допущения: чек и доля продаж не меняются весь срок, продажи идут равномерно. Это арифметика, а не прогноз рынка.
              </p>
            </div>
            <div className="card card-p grid grid-cols-1 gap-3">
              <span className="lbl">Что дальше</span>
              <p className="prose-w">Сохраните расчёт в план ASDIC™: он станет целью с цифрами, а этап «Контроль» будет сверять факт с этим темпом каждую неделю.</p>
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

function Stat({ label, value, sub, line }: { label: string; value: string; sub: string; line?: boolean }) {
  return (
    <div className={`py-3 sm:px-4 sm:first:pl-0 ${line ? "border-t border-line sm:border-l sm:border-t-0" : ""}`}>
      <span className="lbl">{label}</span>
      <span className="kpi mt-1.5 text-head">{value}</span>
      <span className="text-[14px] text-text">{sub}</span>
    </div>
  );
}

function Field(p: { id: string; label: string; hint?: string; value?: string; placeholder?: string; type?: string; num?: boolean; onChange: (e: React.ChangeEvent<HTMLInputElement>) => void }) {
  return (
    <label className="grid grid-cols-1 content-start gap-1.5" htmlFor={p.id}>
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
