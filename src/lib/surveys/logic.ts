import type { SurveyOption, SurveyQuestion, SurveyScoring } from "@/db/schema";

/** Логика анкеты без обращения к базе: работает и на сервере, и в браузере участника */

export const QTYPE_LABEL: Record<SurveyQuestion["type"], string> = {
  single: "Один вариант",
  multi: "Несколько вариантов",
  scale: "Шкала",
  number: "Число",
  text: "Короткий текст",
  longtext: "Развёрнутый ответ",
  email: "Почта",
  phone: "Телефон",
  consent: "Согласие",
  info: "Текст без вопроса",
};

export const DEFAULT_SCORING: SurveyScoring = { hot: 5, warm: 2 };

export type Answers = Record<string, unknown>;

export const otherKey = (qid: string) => `${qid}__other`;
export const OTHER = "__other";

/** Видит ли участник вопрос с учётом ветвления */
export function isVisible(q: SurveyQuestion, answers: Answers, all: SurveyQuestion[]): boolean {
  if (!q.showIf || !q.showIf.q) return true;
  const parent = all.find((x) => x.id === q.showIf!.q);
  if (!parent) return true;
  if (!isVisible(parent, answers, all)) return false;
  const v = answers[parent.id];
  const picked = Array.isArray(v) ? (v as string[]) : v == null ? [] : [String(v)];
  return picked.some((p) => q.showIf!.anyOf.includes(p));
}

export function isAnswered(q: SurveyQuestion, answers: Answers) {
  const v = answers[q.id];
  if (q.type === "info") return true;
  if (q.type === "consent") return v === true;
  if (Array.isArray(v)) return v.length > 0;
  return v != null && String(v).trim() !== "";
}

/** Вопросы, которые участник должен увидеть, по порядку */
export const visibleQuestions = (qs: SurveyQuestion[], answers: Answers) => qs.filter((q) => isVisible(q, answers, qs));

/** Ответ в виде текста для таблиц, Excel и карточки участника */
export function answerText(q: SurveyQuestion, answers: Answers): string {
  const v = answers[q.id];
  if (v == null || v === "") return "";
  const label = (id: string) => (id === OTHER ? `Другое: ${String(answers[otherKey(q.id)] ?? "").trim()}` : (q.options?.find((o) => o.id === id)?.label ?? id));
  if (q.type === "single") return label(String(v));
  if (q.type === "multi") return (Array.isArray(v) ? v : [v]).map((x) => label(String(x))).join("; ");
  if (q.type === "consent") return v === true ? "Да" : "Нет";
  return String(v);
}

export type Heat = "hot" | "warm" | "cold";
export const HEAT_LABEL: Record<Heat, string> = { hot: "Горячий", warm: "Тёплый", cold: "Холодный" };

/**
 * Горячесть контакта: сумма баллов за выбранные варианты. Правила прозрачны: у каждого варианта в редакторе
 * стоят баллы, а рядом со статусом видно, за что они начислены.
 */
export function heatOf(qs: SurveyQuestion[], answers: Answers, scoring: SurveyScoring | null | undefined) {
  const s = scoring ?? DEFAULT_SCORING;
  let points = 0;
  const reasons: { text: string; points: number }[] = [];
  for (const q of qs) {
    if (!q.options || !isVisible(q, answers, qs)) continue;
    const v = answers[q.id];
    const picked = Array.isArray(v) ? (v as string[]) : v == null ? [] : [String(v)];
    for (const p of picked) {
      const o = q.options.find((x) => x.id === p);
      if (o?.points) {
        points += o.points;
        reasons.push({ text: `${q.text} → ${o.label}`, points: o.points });
      }
    }
  }
  const heat: Heat = points >= s.hot ? "hot" : points >= s.warm ? "warm" : "cold";
  return { heat, points, reasons: reasons.sort((a, b) => b.points - a.points) };
}

/** Готов ли участник к звонку: выбран вариант с баллами в вопросе «готовы к звонку» */
export function callReady(qs: SurveyQuestion[], answers: Answers) {
  const q = qs.find((x) => x.callReady);
  if (!q) return false;
  const v = answers[q.id];
  if (q.type === "consent") return v === true;
  const o = q.options?.find((x) => x.id === v);
  return !!o && (o.points ?? 0) > 0;
}

/** Имя, почта, компания участника из вопросов с личными данными */
export function contactOf(qs: SurveyQuestion[], answers: Answers) {
  const by = (k: NonNullable<SurveyQuestion["personal"]>) => {
    const q = qs.find((x) => x.personal === k);
    return q ? String(answers[q.id] ?? "").trim() : "";
  };
  return { name: by("name"), email: by("email"), phone: by("phone"), company: by("company") };
}

/** Новый короткий id вопроса или варианта */
export const qid = () => Math.random().toString(36).slice(2, 9);

/** Приводит вопросы из редактора или от ИИ к безопасному виду */
export function sanitizeQuestions(raw: unknown): SurveyQuestion[] {
  if (!Array.isArray(raw)) return [];
  const types = Object.keys(QTYPE_LABEL);
  const seen = new Set<string>();
  const out: SurveyQuestion[] = [];
  for (const r of raw.slice(0, 120)) {
    if (!r || typeof r !== "object") continue;
    const x = r as Record<string, unknown>;
    let id = String(x.id ?? "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) || qid();
    while (seen.has(id)) id = qid();
    seen.add(id);
    const type = (types.includes(String(x.type)) ? x.type : "text") as SurveyQuestion["type"];
    const q: SurveyQuestion = { id, type, text: String(x.text ?? "").slice(0, 600).trim() || "Без текста" };
    if (x.help) q.help = String(x.help).slice(0, 1000);
    if (x.block) q.block = String(x.block).slice(0, 200);
    if (x.required) q.required = true;
    if (type === "single" || type === "multi") {
      const opts = Array.isArray(x.options) ? (x.options as Record<string, unknown>[]) : [];
      const oseen = new Set<string>();
      q.options = opts.slice(0, 40).map((o): SurveyOption => {
        let oid = String(o?.id ?? "").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 32) || qid();
        while (oseen.has(oid) || oid === OTHER) oid = qid();
        oseen.add(oid);
        const pts = Math.max(-5, Math.min(5, Math.round(Number(o?.points) || 0)));
        return { id: oid, label: String(o?.label ?? "").slice(0, 300), ...(pts ? { points: pts } : {}) };
      });
      if (x.other) q.other = true;
    }
    if (type === "scale") {
      const s = (x.scale ?? {}) as Record<string, unknown>;
      const min = Math.round(Number(s.min ?? 1));
      const max = Math.round(Number(s.max ?? 10));
      q.scale = { min: Number.isFinite(min) ? min : 1, max: Number.isFinite(max) && max > min ? Math.min(max, min + 20) : min + 9 };
      if (s.minLabel) q.scale.minLabel = String(s.minLabel).slice(0, 60);
      if (s.maxLabel) q.scale.maxLabel = String(s.maxLabel).slice(0, 60);
    }
    if (x.level) q.level = String(x.level).slice(0, 60);
    const si = x.showIf as { q?: unknown; anyOf?: unknown } | null | undefined;
    if (si && si.q && Array.isArray(si.anyOf) && si.anyOf.length) q.showIf = { q: String(si.q), anyOf: si.anyOf.map(String) };
    if (x.segment && (type === "single" || type === "multi")) q.segment = true;
    if (["name", "email", "phone", "company"].includes(String(x.personal))) q.personal = x.personal as SurveyQuestion["personal"];
    if (type === "email") q.personal = "email";
    if (type === "phone") q.personal = "phone";
    if (x.callReady) q.callReady = true;
    out.push(q);
  }
  // Ветвление только на вопросы выше по списку: иначе условие нельзя выполнить
  out.forEach((q, i) => {
    if (q.showIf && !out.slice(0, i).some((p) => p.id === q.showIf!.q)) delete q.showIf;
  });
  return out;
}
