import type { StageSummaryData } from "@/db/schema";
import { makeT, type T } from "@/i18n/core";

const asRu: T = makeT("ru");

/** Пределы длины: вывод читают за минуту, поэтому всё короткое */
export const SUMMARY_LIMITS = { thesis: 110, takeaway: 320, numValue: 14, numLabel: 44, chartTitle: 70, chartUnit: 16, rowLabel: 40, taskTitle: 90, owner: 40, numbers: 3, rows: 6, tasks: 3 };

export const EMPTY_SUMMARY: StageSummaryData = { thesis: "", takeaway: "", numbers: [], chart: null, tasks: [] };

const cut = (v: unknown, n: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, n);
const num = (v: unknown) => {
  const x = typeof v === "number" ? v : Number(String(v ?? "").replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(x) ? x : null;
};
const day = (v: unknown) => (/^\d{4}-\d{2}-\d{2}$/.test(String(v ?? "")) ? String(v) : "");

/** Приводит вывод к правилам: обрезает длину, выбрасывает пустые строки и график из одной полосы */
export function cleanSummary(raw: Partial<StageSummaryData> | null | undefined): StageSummaryData {
  const L = SUMMARY_LIMITS;
  const numbers = (raw?.numbers ?? []).map((n) => ({ value: cut(n?.value, L.numValue), label: cut(n?.label, L.numLabel) })).filter((n) => n.value && n.label).slice(0, L.numbers);
  const rows = (raw?.chart?.rows ?? []).map((r) => ({ label: cut(r?.label, L.rowLabel), value: num(r?.value) })).filter((r): r is { label: string; value: number } => !!r.label && r.value != null && r.value >= 0).slice(0, L.rows);
  const tasks = (raw?.tasks ?? []).map((t) => ({ title: cut(t?.title, L.taskTitle), owner: cut(t?.owner, L.owner), due: day(t?.due) })).filter((t) => t.title).slice(0, L.tasks);
  return {
    thesis: cut(raw?.thesis, L.thesis),
    takeaway: cut(raw?.takeaway, L.takeaway),
    numbers,
    chart: rows.length >= 2 ? { title: cut(raw?.chart?.title, L.chartTitle), unit: cut(raw?.chart?.unit, L.chartUnit), rows } : null,
    tasks,
  };
}

/** Читает вывод из формы: n0v, n0l… c_title, c_unit, r0l, r0v… t0t, t0o, t0d */
export function summaryFromForm(fd: FormData): StageSummaryData {
  const L = SUMMARY_LIMITS;
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  return cleanSummary({
    thesis: String(fd.get("thesis") ?? ""),
    takeaway: String(fd.get("takeaway") ?? ""),
    numbers: range(L.numbers).map((i) => ({ value: String(fd.get(`n${i}v`) ?? ""), label: String(fd.get(`n${i}l`) ?? "") })),
    chart: { title: String(fd.get("c_title") ?? ""), unit: String(fd.get("c_unit") ?? ""), rows: range(L.rows).map((i) => ({ label: String(fd.get(`r${i}l`) ?? ""), value: num(fd.get(`r${i}v`)) ?? -1 })) },
    tasks: range(L.tasks).map((i) => ({ title: String(fd.get(`t${i}t`) ?? ""), owner: String(fd.get(`t${i}o`) ?? ""), due: String(fd.get(`t${i}d`) ?? "") })),
  });
}

/** Чего не хватает, чтобы подписать: тезис и пояснение обязательны, остальное по желанию */
export function summaryGaps(d: StageSummaryData, t: T = asRu): string[] {
  const g: string[] = [];
  if (d.thesis.length < 12) g.push(t("главный вывод одной фразой"));
  if (d.takeaway.length < 20) g.push(t("пояснение в одно-два предложения"));
  return g;
}

/** Чего нет в выводе из обещанного на странице: «три цифры, график, три задачи» */
export function summaryMissing(d: StageSummaryData, t: T = asRu): string[] {
  const m: string[] = [];
  if (d.numbers.length < 3) m.push(d.numbers.length ? t("цифр {n} из 3", { n: d.numbers.length }) : t("нет цифр"));
  if (!d.chart) m.push(t("нет графика"));
  if (d.tasks.length < 3) m.push(d.tasks.length ? t("задач {n} из 3", { n: d.tasks.length }) : t("нет задач"));
  return m;
}
