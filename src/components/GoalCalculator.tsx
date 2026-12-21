"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { CALC_KEYS, calcGoal, pace, type CalcValues } from "@/lib/goalMath";
import { fmtNum, parseNum } from "@/lib/num";
import { dateLocale } from "@/i18n/core";
import { useI18n } from "@/i18n/client";
import { CALC } from "@/i18n/dict/calc";


const VERDICT = {
  realistic: "Реально",
  stretch: "Напряжённо",
  unrealistic: "Нереально без изменений",
  unknown: "Не с чем сравнить",
} as const;

/** Пояснение к оценке: та же мысль, что в тексте расчёта, без слова «Оценка» */
const VERDICT_LONG = {
  realistic: "Рост до 30% к текущему доходу за такой же срок.",
  stretch: "Нужно зарабатывать в 1,3–2 раза больше, чем сейчас за такой же срок. Без изменений в продукте, каналах или чеке цель под угрозой.",
  unrealistic: "Нужно больше чем вдвое против текущего дохода за такой же срок. Меняем средний чек, конверсию, сегменты или срок.",
  unknown: "Укажите доход за последние 12 месяцев.",
} as const;

/** Сценарии «что если»: меняют только ответ справа, в план сохраняется расчёт «как есть» */
const WHAT_IF = [
  { key: "base", label: "Как есть", check: 1, conv: 1 },
  { key: "check", label: "Чек +10%", check: 1.1, conv: 1 },
  { key: "conv", label: "Конверсия +20%", check: 1, conv: 1.2 },
] as const;

/** «6,2 заявки», «5 заявок», «1 заявка»: дробное число всегда с родительным единственного */
function noun(value: string, forms: [string, string, string]) {
  if (/[.,]/.test(value)) return forms[1];
  const n = Number(value.replace(/\s/g, "")) || 0;
  const a = n % 10;
  const b = n % 100;
  return a === 1 && b !== 11 ? forms[0] : a >= 2 && a <= 4 && (b < 12 || b > 14) ? forms[1] : forms[2];
}

export function GoalCalculator({ initial }: { initial: CalcValues }) {
  const { t, lang } = useI18n(CALC);
  const r = (n: number) => fmtNum(n >= 100 ? Math.round(n) : Math.ceil(n * 10) / 10, lang);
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
      window.prompt(t("Ссылка на расчёт"), url);
    }
  };

  const baseLead = base ? pace(base.leadsMonth, base.workDays, lang) : null;
  // Сценарий показываем в тех же единицах, что и расчёт «как есть»: иначе «1,2 в день» и «4,7 в неделю» не сравнить
  const lead = gm && baseLead ? { unit: baseLead.unit, value: r(baseLead.unit === "в рабочий день" ? gm.leadsMonth / gm.workDays : baseLead.unit === "в неделю" ? gm.leadsMonth / (52 / 12) : gm.leadsMonth) } : null;
  const every = t(lead?.unit === "в рабочий день" ? "Нужно каждый рабочий день" : lead?.unit === "в неделю" ? "Нужно каждую неделю" : "Нужно каждый месяц");
  const leadWord = (value: string) => (lang === "ru" ? noun(value, ["заявка", "заявки", "заявок"]) : t(value === "1" ? "заявка" : "заявок"));
  const money = (n: number) => `${fmtNum(Math.round(n), lang)}${cur ? ` ${cur}` : ""}`;
  const covered = gm?.growth ? Math.max(0, Math.min(100, Math.round(100 / gm.growth))) : null;
  const verdictText = gm ? t(VERDICT_LONG[gm.verdict]) : "";

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
      <form className="card card-p grid grid-cols-1 content-start gap-4" onSubmit={(e) => e.preventDefault()}>
        <span className="lbl">{t("Что известно")}</span>
        <div className="grid grid-cols-[minmax(0,1fr)_84px] items-end gap-3">
          <Field id="revenue_target" label={t("Сколько хотите заработать")} hint={t("Доход за весь период")} value={v.revenue_target} onChange={set("revenue_target")} placeholder="12 000 000" num />
          <Field id="currency" label={t("Валюта")} value={v.currency} onChange={set("currency")} placeholder="₽" />
        </div>
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
          <Field id="period_end" label={t("К какой дате")} value={v.period_end} onChange={set("period_end")} type="date" />
          <Field id="avg_check" label={t("Средний чек")} value={v.avg_check} onChange={set("avg_check")} placeholder="200 000" num />
        </div>
        <Field id="lead_conv" label={t("Сколько заявок из 100 становятся продажей")} value={v.lead_conv} onChange={set("lead_conv")} placeholder="20" num />
        <details className="grid grid-cols-1 gap-4 border-t border-line pt-4" open={!!(v.revenue_now || v.repeat_revenue || v.cycle_days || v.traffic_conv)}>
          <summary className="cursor-pointer text-[14.5px] text-text hover:text-head">{t("Точнее: текущий доход, постоянные клиенты, цикл сделки")}</summary>
          <div className="mt-4 grid grid-cols-1 gap-4">
            <Field id="revenue_now" label={t("Сколько заработали за последние 12 месяцев")} hint={t("Для оценки «реально или нет», приводится к сроку цели. Если бизнес новый, оставьте пустым.")} value={v.revenue_now} onChange={set("revenue_now")} num />
            <Field id="repeat_revenue" label={t("Сколько из цели дадут текущие клиенты повторными покупками")} hint={t("На эту часть новые заявки не нужны.")} value={v.repeat_revenue} onChange={set("repeat_revenue")} num />
            <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2">
              <Field id="cycle_days" label={t("Дней от заявки до оплаты")} hint={t("Заявки придётся собрать раньше срока.")} value={v.cycle_days} onChange={set("cycle_days")} placeholder="30" num />
              <Field id="work_days" label={t("Рабочих дней в месяце")} hint={t("Обычно 22.")} value={v.work_days} onChange={set("work_days")} placeholder="22" num />
            </div>
            <Field id="traffic_conv" label={t("Сколько обращений или визитов из 100 становятся заявкой")} value={v.traffic_conv} onChange={set("traffic_conv")} placeholder="3" num />
          </div>
        </details>
        <div className="grid grid-cols-1 gap-2 border-t border-line pt-4">
          <span className="lbl">{t("Что если")}</span>
          <div className="seg w-fit" role="group" aria-label={t("Сценарий")}>
            {WHAT_IF.map((w) => (
              <button key={w.key} type="button" className={w.key === what ? "on" : ""} aria-pressed={w.key === what} onClick={() => setWhat(w.key)}>
                {t(w.label)}
              </button>
            ))}
          </div>
          <span className="cap">{t("Сценарий меняет только ответ справа. В план сохраняется расчёт «как есть».")}</span>
        </div>
      </form>

      <section className="grid grid-cols-1 content-start gap-5" aria-live="polite">
        {!gm || !lead ? (
          <div className="empty">
            <span className="text-head">{t("Ответ появится здесь")}</span>
            <span className="prose-w">{t("Заполните доход, дату, средний чек и долю заявок, которые становятся продажей. Считается сразу, без ИИ и без кредитов.")}</span>
          </div>
        ) : (
          <>
            <div className="card card-p grid grid-cols-1 gap-4">
              <div>
                <span className="lbl">{every}</span>
                <div className="mt-2 whitespace-nowrap text-[clamp(40px,7vw,64px)] leading-none tracking-[-0.04em] text-head tabular-nums">
                  {lead.value} {leadWord(lead.value)}
                </div>
                {sc.key !== "base" && baseLead && (
                  <p className="mt-2 text-text">
                    {t("Сценарий «{s}». Без него нужно {n} {unit}.", { s: t(sc.label), n: baseLead.value, unit: t(baseLead.unit) })}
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
                      ? t("Текущий доход уже покрывает цель за такой же срок.")
                      : t("Текущий доход покрывает {p}% цели. Цель в {x} раза больше, чем вы зарабатываете за такой же срок.", { p: covered, x: fmtNum(Math.round(gm.growth * 100) / 100, lang) })}
                  </p>
                </div>
              )}
              <div className="grid grid-cols-1 border-t border-line sm:grid-cols-3">
                <Stat label={t("Продаж")} value={r(gm.salesTotal)} sub={t("за срок, {n} в месяц", { n: r(gm.salesMonth) })} />
                <Stat label={t("Заявок")} value={r(gm.leadsTotal)} sub={t("за срок, {n} в месяц", { n: r(gm.leadsMonth) })} line />
                {gm.trafficMonth != null ? <Stat label={t("Обращений")} value={r(gm.trafficMonth)} sub={t("в месяц")} line /> : <Stat label={t("Срок")} value={fmtNum(gm.months, lang)} sub={t("месяцев до даты")} line />}
              </div>
              <div className="banner !items-start">
                <span>
                  <span className="text-head">{t(VERDICT[gm.verdict])}.</span> {verdictText}
                </span>
              </div>
              {gm.leadsUntil && <p className="text-head">{t("Заявки нужно собрать до {date}: более поздние не успеют стать оплатой к сроку.", { date: gm.leadsUntil.toLocaleDateString(dateLocale(lang)) })}</p>}
              <p className="cap">
                {t("Средний чек {v}.", { v: money((parseNum(v.avg_check) ?? 0) * sc.check) })}
                {gm.newRevenue < (parseNum(v.revenue_target) ?? 0) ? " " + t("Новые продажи нужны на {v}, остальное дадут текущие клиенты.", { v: money(gm.newRevenue) }) : ""}{" "}
                {t("Допущения: чек и доля продаж не меняются весь срок, продажи идут равномерно. Это арифметика, а не прогноз рынка.")}
              </p>
            </div>
            <div className="card card-p grid grid-cols-1 gap-3">
              <span className="lbl">{t("Что дальше")}</span>
              <p className="prose-w">{t("Сохраните расчёт в план ASDIC™: он станет целью с цифрами, а этап «Контроль» будет сверять факт с этим темпом каждую неделю.")}</p>
              <div className="flex flex-wrap gap-3">
                <Link href={`/calc/save?${query}`} className="btn btn-primary">
                  {t("Сохранить в план")}
                </Link>
                <button type="button" onClick={copy} className="btn">
                  {copied ? t("Ссылка скопирована") : t("Скопировать ссылку на расчёт")}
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
    <div className={`py-3 sm:px-4 sm:first:ps-0 ${line ? "border-t border-line sm:border-s sm:border-t-0" : ""}`}>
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
