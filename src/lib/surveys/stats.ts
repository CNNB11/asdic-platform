import type { SurveyQuestion, SurveyScoring } from "@/db/schema";
import { OTHER, callReady, contactOf, heatOf, isVisible, otherKey, type Answers, type Heat } from "./logic";

/** Сводка по анкете: воронка, распределения, сегменты. Чистые функции, без базы. */

export interface Resp {
  id: string;
  answers: Answers;
  status: string;
  lastQuestion: string | null;
  startedAt: Date;
  completedAt: Date | null;
  recipientId: string | null;
  contactStatus: string;
  note: string;
}

export interface Recip {
  status: string;
  sentAt: Date | null;
  openedAt: Date | null;
}

/** Меньше этого числа ответов выводы ненадёжны, а отчёт по сегменту не показывается (анонимность) */
export const MIN_SAMPLE = 5;

export interface Filter {
  q: string;
  v: string;
}

export function parseFilters(raw: string | string[] | undefined): Filter[] {
  const list = Array.isArray(raw) ? raw : raw ? [raw] : [];
  return list
    .map((s) => {
      const i = s.indexOf(":");
      return i > 0 ? { q: s.slice(0, i), v: s.slice(i + 1) } : null;
    })
    .filter((x): x is Filter => !!x);
}

const picked = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v == null || v === "" ? [] : [String(v)]);

export function applyFilters(rs: Resp[], fs: Filter[]) {
  if (!fs.length) return rs;
  // Внутри одного вопроса «или», между вопросами «и»
  const byQ = new Map<string, string[]>();
  fs.forEach((f) => byQ.set(f.q, [...(byQ.get(f.q) ?? []), f.v]));
  return rs.filter((r) => [...byQ.entries()].every(([q, vs]) => picked(r.answers[q]).some((p) => vs.includes(p))));
}

export function funnel(views: number, recips: Recip[], rs: Resp[]) {
  const sent = recips.filter((r) => r.sentAt).length;
  const opened = recips.filter((r) => r.openedAt).length;
  const started = rs.length;
  const completed = rs.filter((r) => r.status === "completed").length;
  const durations = rs
    .filter((r) => r.completedAt)
    .map((r) => (r.completedAt!.getTime() - r.startedAt.getTime()) / 1000)
    .filter((s) => s > 5 && s < 3 * 3600)
    .sort((a, b) => a - b);
  const median = durations.length ? durations[Math.floor(durations.length / 2)] : null;
  // Ссылку могли открыть в предпросмотре или со старой версии страницы: открытий не меньше, чем начатых анкет
  return { views: Math.max(views, started), sent, opened, started, completed, medianSec: median, unsubscribed: recips.filter((r) => r.status === "unsubscribed").length };
}

/** Где бросают: на каком вопросе остановились незаконченные анкеты */
export function dropOff(qs: SurveyQuestion[], rs: Resp[]) {
  const m = new Map<string, number>();
  rs.filter((r) => r.status !== "completed" && r.lastQuestion).forEach((r) => m.set(r.lastQuestion!, (m.get(r.lastQuestion!) ?? 0) + 1));
  return qs
    .filter((q) => m.has(q.id))
    .map((q) => ({ q, n: m.get(q.id)! }))
    .sort((a, b) => b.n - a.n);
}

/** Законченные анкеты по дням (последние 30 дней с ответами) */
export function daily(rs: Resp[]) {
  const m = new Map<string, number>();
  rs.filter((r) => r.completedAt).forEach((r) => {
    const d = r.completedAt!.toISOString().slice(0, 10);
    m.set(d, (m.get(d) ?? 0) + 1);
  });
  return [...m.entries()].sort(([a], [b]) => a.localeCompare(b)).slice(-30).map(([day, n]) => ({ day, n }));
}

export interface Bar {
  key: string;
  label: string;
  values: number[];
}

export interface QuestionStat {
  q: SurveyQuestion;
  /** Сколько участников видели вопрос и ответили */
  answered: number;
  /** Знаменатели процентов по сериям */
  base: number[];
  bars: Bar[];
  numbers?: { mean: number; median: number; min: number; max: number; n: number };
  texts?: string[];
}

export interface Series {
  key: string;
  label: string;
  rs: Resp[];
}

/** Распределение ответов на вопрос по одной или нескольким сериям (сегментам) */
export function questionStat(q: SurveyQuestion, all: SurveyQuestion[], series: Series[]): QuestionStat {
  const seen = series.map((s) => s.rs.filter((r) => isVisible(q, r.answers, all) && picked(r.answers[q.id]).length > 0));
  const answered = seen.reduce((a, s) => a + s.length, 0);
  const base = seen.map((s) => s.length);
  if (q.type === "single" || q.type === "multi") {
    const opts = [...(q.options ?? []).map((o) => ({ key: o.id, label: o.label })), ...(q.other ? [{ key: OTHER, label: "Другое" }] : [])];
    let bars = opts.map((o) => ({ key: o.key, label: o.label, values: seen.map((s) => s.filter((r) => picked(r.answers[q.id]).includes(o.key)).length) }));
    // «Отметьте все» читается как рейтинг проблем: сортируем по частоте
    if (q.type === "multi") bars = bars.sort((a, b) => b.values.reduce((x, y) => x + y, 0) - a.values.reduce((x, y) => x + y, 0));
    return { q, answered, base, bars };
  }
  if (q.type === "scale" || q.type === "number") {
    const nums = seen.map((s) => s.map((r) => Number(String(r.answers[q.id]).replace(",", "."))).filter((n) => Number.isFinite(n)));
    const flat = nums.flat().sort((a, b) => a - b);
    let bars: Bar[] = [];
    if (q.type === "scale" && q.scale) {
      for (let v = q.scale.min; v <= q.scale.max; v++) bars.push({ key: String(v), label: String(v), values: nums.map((ns) => ns.filter((n) => n === v).length) });
    } else if (flat.length) {
      // Число: 5 равных интервалов
      const lo = flat[0];
      const hi = flat[flat.length - 1];
      const step = hi > lo ? (hi - lo) / 5 : 1;
      bars = Array.from({ length: hi > lo ? 5 : 1 }, (_, i) => {
        const a = lo + i * step;
        const b = i === 4 ? hi : lo + (i + 1) * step;
        return { key: String(i), label: hi > lo ? `${fmt(a)}–${fmt(b)}` : fmt(lo), values: nums.map((ns) => ns.filter((n) => (i === 4 ? n >= a && n <= b : n >= a && n < b) || hi === lo).length) };
      });
    }
    const numbers = flat.length
      ? { mean: flat.reduce((a, b) => a + b, 0) / flat.length, median: flat[Math.floor(flat.length / 2)], min: flat[0], max: flat[flat.length - 1], n: flat.length }
      : undefined;
    return { q, answered, base, bars, numbers };
  }
  const texts = seen.flat().map((r) => String(r.answers[q.id] ?? "").trim()).filter(Boolean);
  return { q, answered, base, bars: [], texts };
}

const fmt = (n: number) => (Math.abs(n) >= 1000 ? Math.round(n).toLocaleString("ru-RU") : String(Math.round(n * 10) / 10));

/** Серии для сравнения сегментов: до 3 самых частых вариантов вопроса cmp (больше трёх цветов не различимы) */
export function compareSeries(q: SurveyQuestion | undefined, rs: Resp[]): Series[] {
  if (!q?.options) return [{ key: "all", label: "Все", rs }];
  return q.options
    .map((o) => ({ key: o.id, label: o.label, rs: rs.filter((r) => picked(r.answers[q.id]).includes(o.id)) }))
    .filter((s) => s.rs.length > 0)
    .sort((a, b) => b.rs.length - a.rs.length)
    .slice(0, 3);
}

/** Текстовые ответы на вопрос с подписью «Другое» */
export function otherTexts(q: SurveyQuestion, rs: Resp[]) {
  return rs.map((r) => String(r.answers[otherKey(q.id)] ?? "").trim()).filter(Boolean);
}

export interface Contact {
  id: string;
  heat: Heat;
  points: number;
  reasons: { text: string; points: number }[];
  callReady: boolean;
  name: string;
  email: string;
  phone: string;
  company: string;
  status: string;
  note: string;
  completed: boolean;
  at: Date;
}

export function contacts(qs: SurveyQuestion[], rs: Resp[], scoring: SurveyScoring | null | undefined): Contact[] {
  const order: Record<Heat, number> = { hot: 0, warm: 1, cold: 2 };
  return rs
    .map((r) => {
      const h = heatOf(qs, r.answers, scoring);
      return { id: r.id, ...h, callReady: callReady(qs, r.answers), ...contactOf(qs, r.answers), status: r.contactStatus, note: r.note, completed: r.status === "completed", at: r.completedAt ?? r.startedAt };
    })
    .sort((a, b) => order[a.heat] - order[b.heat] || b.points - a.points || b.at.getTime() - a.at.getTime());
}

/** Сегмент участника для отчёта «вы относительно других»: первый сегментный вопрос, на который он ответил */
export function peerSegment(qs: SurveyQuestion[], answers: Answers) {
  for (const q of qs) {
    if (!q.segment || q.type !== "single") continue;
    const v = answers[q.id];
    if (v != null && v !== "" && v !== OTHER) return { q, v: String(v), label: q.options?.find((o) => o.id === v)?.label ?? String(v) };
  }
  return null;
}

/** Сколько получателей можно позвать напоминанием: не ответили, напоминаний меньше двух, последнее письмо старше двух дней */
export function remindable(recips: { status: string; reminders: number; lastSentAt: Date | null }[], now = Date.now()) {
  const twoDays = now - 2 * 86400_000;
  return recips.filter((r) => ["sent", "opened", "started"].includes(r.status) && r.reminders < 2 && (!r.lastSentAt || r.lastSentAt.getTime() < twoDays)).length;
}
