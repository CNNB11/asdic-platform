import { makeT, type Lang } from "@/i18n/core";
import { GOALMATH } from "@/i18n/dict/goalmath";
import { fmtNum, parseDate, parseNum } from "./num";

/** Поля калькулятора: те же ключи, что у уровня «Расчёт цели» в Strategy, чтобы расчёт переносился в план без пересчёта */
export const CALC_KEYS = ["revenue_target", "currency", "period_end", "revenue_now", "repeat_revenue", "avg_check", "lead_conv", "cycle_days", "traffic_conv", "work_days"] as const;
export type CalcValues = Partial<Record<(typeof CALC_KEYS)[number], string>>;

export interface GoalMath {
  months: number;
  /** Доход, на который нужны новые продажи: цель минус повторные покупки текущих клиентов */
  newRevenue: number;
  salesTotal: number;
  salesMonth: number;
  salesDay: number;
  leadsTotal: number;
  /** Заявки в месяц в окне, когда они ещё успевают стать продажей до срока */
  leadsMonth: number;
  leadsDay: number;
  /** Последний день, когда заявка ещё успевает стать оплатой к сроку (если указан цикл сделки) */
  leadsUntil: Date | null;
  trafficMonth: number | null;
  trafficDay: number | null;
  workDays: number;
  /** Во сколько раз цель больше текущего дохода за такой же срок */
  growth: number | null;
  verdict: "realistic" | "stretch" | "unrealistic" | "unknown";
  text: string;
}

const VERDICT_TEXT = {
  realistic: "Оценка: реально, рост до 30% к текущему доходу за такой же срок.",
  stretch: "Оценка: напряжённо, нужно зарабатывать в 1,3–2 раза больше, чем сейчас за такой же срок. Без изменений в продукте, каналах или чеке цель под угрозой.",
  unrealistic: "Оценка: нереально без изменений, нужно больше чем вдвое против текущего дохода за такой же срок. Меняем средний чек, конверсию, сегменты или срок.",
  unknown: "Оценки нет: укажите доход за последние 12 месяцев.",
};

const DAY = 86400000;

/** Темп человеческими словами: «1,1 в день», «1,5 в неделю» или «0,8 в месяц», а не «0,3 в день» */
export function pace(perMonth: number, workDays = 22, lang: Lang = "ru") {
  const r = (n: number) => fmtNum(n >= 100 ? Math.round(n) : Math.ceil(n * 10) / 10, lang);
  const perDay = perMonth / workDays;
  if (perDay >= 1) return { value: r(perDay), unit: "в рабочий день" };
  const perWeek = perMonth / (52 / 12);
  if (perWeek >= 1) return { value: r(perWeek), unit: "в неделю" };
  return { value: r(perMonth), unit: "в месяц" };
}

/**
 * Калькулятор цели: доход к сроку → продажи, заявки и обращения, плюс вердикт о реальности.
 * Повторные покупки текущих клиентов вычитаются из цели; заявки считаются в окне до «срок минус цикл сделки»;
 * текущий доход вводится за 12 месяцев и приводится к сроку цели.
 */
export function calcGoal(v: Record<string, unknown>, today = new Date(), lang: Lang = "ru"): GoalMath | null {
  const t = makeT(lang, GOALMATH);
  const target = parseNum(v.revenue_target);
  const check = parseNum(v.avg_check);
  const conv = parseNum(v.lead_conv);
  const end = parseDate(v.period_end);
  if (!target || !check || !conv || conv <= 0 || !end) return null;
  const days = Math.max(1, (end.getTime() - today.getTime()) / DAY);
  const months = Math.max(1, Math.round((days / 30.44) * 10) / 10);
  const workDays = parseNum(v.work_days) || 22;
  const tconv = parseNum(v.traffic_conv);
  const repeat = Math.max(0, parseNum(v.repeat_revenue) ?? 0);
  const newRevenue = Math.max(0, target - repeat);
  const salesTotal = newRevenue / check;
  const salesMonth = salesTotal / months;
  const leadsTotal = salesTotal / (conv / 100);
  const cycle = Math.max(0, parseNum(v.cycle_days) ?? 0);
  // Заявки после «срок минус цикл» к сроку оплатой не станут: собираем их раньше. Окно не короче месяца.
  const leadDays = Math.max(30.44, days - cycle);
  const leadsMonth = leadsTotal / (leadDays / 30.44);
  const leadsUntil = cycle > 0 ? new Date(Math.max(today.getTime() + 30.44 * DAY, end.getTime() - cycle * DAY)) : null;
  const trafficMonth = tconv && tconv > 0 ? leadsMonth / (tconv / 100) : null;
  const nowYear = parseNum(v.revenue_now);
  const growth = nowYear && nowYear > 0 ? target / ((nowYear * months) / 12) : null;
  const verdict: GoalMath["verdict"] = growth == null ? "unknown" : growth <= 1.3 ? "realistic" : growth <= 2 ? "stretch" : "unrealistic";
  const cur = String(v.currency ?? "").trim();
  const money = (n: number) => `${fmtNum(Math.round(n), lang)}${cur ? " " + cur : ""}`;
  const r = (n: number) => fmtNum(Math.ceil(n * 10) / 10, lang);
  const ps = pace(salesMonth, workDays, lang);
  const pl = pace(leadsMonth, workDays, lang);
  const per = (p: { value: string; unit: string }) => (p.unit === "в месяц" ? "" : t(", это {v} {unit}", { v: p.value, unit: t(p.unit) }));
  const lines = [
    `${t("Срок: {n} мес.", { n: fmtNum(months, lang) })}${repeat ? ` ${t("Из цели {a} дадут текущие клиенты, на новые продажи остаётся {b}.", { a: money(repeat), b: money(newRevenue) })}` : ""} ${t("Нужно новых продаж: {n} по среднему чеку {check}.", { n: r(salesTotal), check: money(check) })}`,
    `${t("Продажи: {n} в месяц", { n: r(salesMonth) })}${per(ps)}.`,
    `${t("Заявки: {n} всего, {m} в месяц", { n: r(leadsTotal), m: r(leadsMonth) })}${per(pl)}.${leadsUntil ? ` ${t("Заявки надо собрать до {date}: позже они не успеют стать оплатой к сроку.", { date: leadsUntil.toISOString().slice(0, 10).split("-").reverse().join(".") })}` : ""}`,
    trafficMonth ? t("Обращения или визиты: {n} в месяц.", { n: r(trafficMonth) }) : "",
    growth ? t("Цель в {n} раза больше текущего дохода за такой же срок.", { n: fmtNum(Math.round(growth * 100) / 100, lang) }) : "",
    t(VERDICT_TEXT[verdict]),
    `${t("Допущения: средний чек и конверсии не меняются весь срок, продажи распределены равномерно")}${cycle ? t(", первые месяцы закрываются сделками, которые уже в работе") : ""}. ${t("Бенчмарков ниши в расчёте нет.")}`,
  ].filter(Boolean);
  return {
    months,
    newRevenue,
    salesTotal,
    salesMonth,
    salesDay: salesMonth / workDays,
    leadsTotal,
    leadsMonth,
    leadsDay: leadsMonth / workDays,
    leadsUntil,
    trafficMonth,
    trafficDay: trafficMonth ? trafficMonth / workDays : null,
    workDays,
    growth,
    verdict,
    text: lines.join("\n"),
  };
}

const r1 = (n: number, lang: Lang = "ru") => fmtNum(n >= 100 ? Math.round(n) : Math.round(n * 10) / 10, lang);

/** Юнит-экономика: маржа с продажи, LTV, LTV/CAC, окупаемость, безубыточность */
export function calcUnit(v: Record<string, unknown>, lang: Lang = "ru") {
  const t = makeT(lang, GOALMATH);
  const check = parseNum(v.avg_check);
  const margin = parseNum(v.margin_pct);
  const cac = parseNum(v.cac);
  if (!check || margin == null || cac == null) return null;
  const perYear = parseNum(v.purchases_year) || 1;
  const years = parseNum(v.years) || 1;
  const cur = String(v.currency ?? "").trim();
  const c = (n: number) => `${r1(n, lang)}${cur ? " " + cur : ""}`;
  const profit = (check * margin) / 100;
  const ltv = profit * perYear * years;
  const ratio = cac > 0 ? ltv / cac : Infinity;
  const paybackSales = profit > 0 ? cac / profit : Infinity;
  const paybackMonths = Number.isFinite(paybackSales) ? (paybackSales / perYear) * 12 : Infinity;
  const fixed = parseNum(v.fixed_month);
  const breakeven = fixed && profit > 0 ? fixed / profit : null;
  const verdict = ratio >= 3 ? "healthy" : ratio >= 1 ? "thin" : "loss";
  const text = [
    t("Маржа с одной продажи: {a}. Ценность клиента за всё время (LTV): {b}.", { a: c(profit), b: c(ltv) }),
    `LTV/CAC: ${Number.isFinite(ratio) ? fmtNum(Math.round(ratio * 10) / 10, lang) : "∞"}. ${t(verdict === "healthy" ? "Здоровая экономика: клиент приносит в 3 раза больше, чем стоит." : verdict === "thin" ? "На грани: клиент окупается, но запаса мало." : "Убыточно: клиент приносит меньше, чем стоит его привлечение.")}`,
    Number.isFinite(paybackMonths) ? t("Привлечение клиента окупается за {a} покупки, примерно {b} мес.", { a: r1(paybackSales, lang), b: r1(paybackMonths, lang) }) : t("Привлечение не окупается: маржа с продажи нулевая."),
    breakeven != null ? t("Точка безубыточности: {n} продаж в месяц, чтобы покрыть постоянные расходы.", { n: r1(breakeven, lang) }) : "",
  ].filter(Boolean);
  return { profit, ltv, ratio, paybackMonths, breakeven, verdict, text: text.join("\n") };
}

/** Сценарий «что если» от расчёта цели: сколько продаж и заявок понадобится при другой цене или конверсии */
export function calcScenario(v: Record<string, unknown>, base: Record<string, unknown> | undefined, lang: Lang = "ru") {
  const t = makeT(lang, GOALMATH);
  if (!base) return null;
  const b = calcGoal(base);
  if (!b) return null;
  const pc = parseNum(v.price_change) ?? 0;
  const cc = parseNum(v.conv_change) ?? 0;
  const check = (parseNum(base.avg_check) ?? 0) * (1 + pc / 100);
  const conv = (parseNum(base.lead_conv) ?? 0) * (1 + cc / 100);
  const s = calcGoal({ ...base, avg_check: String(check), lead_conv: String(conv) });
  if (!s) return null;
  const d = (x: number, y: number) => `${x >= y ? "+" : ""}${fmtNum(Math.round(((x - y) / y) * 100), lang)}%`;
  return {
    text: [
      t("Нужно продаж в день: {a} вместо {b} ({d}).", { a: r1(s.salesDay, lang), b: r1(b.salesDay, lang), d: d(s.salesDay, b.salesDay) }),
      t("Заявок в день: {a} вместо {b} ({d}).", { a: r1(s.leadsDay, lang), b: r1(b.leadsDay, lang), d: d(s.leadsDay, b.leadsDay) }),
      s.trafficDay && b.trafficDay ? t("Обращений в день: {a} вместо {b}.", { a: r1(s.trafficDay, lang), b: r1(b.trafficDay, lang) }) : "",
    ]
      .filter(Boolean)
      .join("\n"),
    leadsDay: s.leadsDay,
    baseLeadsDay: b.leadsDay,
  };
}

/** Прогноз канала: заявки и продажи в месяц и цена продажи */
export function calcChannel(v: Record<string, unknown>, lang: Lang = "ru") {
  const t = makeT(lang, GOALMATH);
  const budget = parseNum(v.budget_month);
  const cpl = parseNum(v.cpl);
  if (!budget || !cpl) return null;
  const leads = budget / cpl;
  const conv = parseNum(v.lead_conv);
  const sales = conv ? (leads * conv) / 100 : null;
  const cur = String(v.currency ?? "").trim();
  return {
    leads,
    sales,
    text: `${t("{n} заявок в месяц", { n: r1(leads, lang) })}${sales != null ? t(", {n} продаж, цена продажи {price}", { n: r1(sales, lang), price: `${r1(budget / (sales || 1), lang)}${cur ? " " + cur : ""}` }) : ""}.`,
  };
}

/** Поля, которые платформа считает сама при сохранении записи. items — записи плана для расчётов, зависящих от других уровней. */
export function deriveValues(sectionKey: string, values: Record<string, unknown>, items: { sectionKey: string; values: Record<string, unknown>; reviewStatus: string }[] = [], lang: Lang = "ru") {
  if (sectionKey === "goal_math") {
    const m = calcGoal(values, new Date(), lang);
    return m ? { ...values, result: m.text, verdict: m.verdict } : values;
  }
  if (sectionKey === "unit_economics") {
    const m = calcUnit(values, lang);
    return m ? { ...values, result: m.text, verdict: m.verdict } : values;
  }
  if (sectionKey === "channel_budget") {
    const m = calcChannel(values, lang);
    return m ? { ...values, result: m.text } : values;
  }
  if (sectionKey === "scenarios") {
    const base = items.find((i) => i.sectionKey === "goal_math" && (i.reviewStatus === "approved" || i.reviewStatus === "signed")) ?? items.find((i) => i.sectionKey === "goal_math");
    const m = calcScenario(values, base?.values, lang);
    return m ? { ...values, result: m.text } : { ...values, result: base ? values.result : makeT(lang, GOALMATH)("Сначала сделайте расчёт цели: сценарий считается от него.") };
  }
  return values;
}
