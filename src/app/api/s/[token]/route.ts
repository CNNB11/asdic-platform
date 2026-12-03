import { and, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { newId } from "@/lib/ids";
import { OTHER, isAnswered, otherKey, visibleQuestions } from "@/lib/surveys/logic";

export const runtime = "nodejs";

/**
 * Сохранение ответов участника. Вызывается на каждом «Далее», поэтому прерванную анкету можно продолжить
 * по той же ссылке, а в кабинете видно, где бросают. Вход не нужен: доступ по ссылке анкеты.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/s/[token]">) {
  const { token } = await ctx.params;
  const [survey] = await db.select().from(schema.surveys).where(eq(schema.surveys.token, token));
  if (!survey) return Response.json({ error: "Анкета не найдена" }, { status: 404 });
  if (survey.status !== "live") return Response.json({ error: "Анкета сейчас не принимает ответы" }, { status: 409 });
  let body: { responseId?: string; r?: string; answers?: Record<string, unknown>; at?: string; done?: boolean };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Неверный запрос" }, { status: 400 });
  }
  const qs = survey.questions;
  // Только ответы на вопросы этой анкеты, с ограничением длины
  const answers: Record<string, unknown> = {};
  for (const q of qs) {
    const v = body.answers?.[q.id];
    if (v == null) continue;
    if (q.type === "multi") {
      if (Array.isArray(v)) answers[q.id] = v.map(String).filter((x) => x === OTHER || q.options?.some((o) => o.id === x)).slice(0, 40);
    } else if (q.type === "single") {
      const x = String(v);
      if (x === OTHER || q.options?.some((o) => o.id === x)) answers[q.id] = x;
    } else if (q.type === "consent") answers[q.id] = v === true;
    else if (q.type === "scale" || q.type === "number") {
      const n = Number(String(v).replace(",", "."));
      if (Number.isFinite(n)) answers[q.id] = n;
    } else answers[q.id] = String(v).slice(0, q.type === "longtext" ? 5000 : 500);
    const o = body.answers?.[otherKey(q.id)];
    if (q.other && o != null) answers[otherKey(q.id)] = String(o).slice(0, 500);
  }
  let done = body.done === true;
  if (done) {
    const missing = visibleQuestions(qs, answers).filter((q) => q.required && !isAnswered(q, answers));
    if (missing.length) return Response.json({ error: `Ответьте на обязательный вопрос: ${missing[0].text}`, at: missing[0].id }, { status: 422 });
  }
  const at = typeof body.at === "string" && qs.some((q) => q.id === body.at) ? body.at : null;

  let recipientId: string | null = null;
  if (body.r) {
    const [rc] = await db.select().from(schema.surveyRecipients).where(and(eq(schema.surveyRecipients.token, String(body.r)), eq(schema.surveyRecipients.surveyId, survey.id)));
    recipientId = rc?.id ?? null;
  }

  let id = typeof body.responseId === "string" ? body.responseId : "";
  const [existing] = id ? await db.select().from(schema.surveyResponses).where(and(eq(schema.surveyResponses.id, id), eq(schema.surveyResponses.surveyId, survey.id))) : [];
  if (existing?.status === "completed") done = true;
  if (existing) {
    await db
      .update(schema.surveyResponses)
      .set({ answers, lastQuestion: at, updatedAt: new Date(), ...(done && existing.status !== "completed" ? { status: "completed", completedAt: new Date() } : {}) })
      .where(eq(schema.surveyResponses.id, existing.id));
    recipientId = existing.recipientId ?? recipientId;
  } else {
    // Один участник по личной ссылке — одна анкета
    const [byRecipient] = recipientId ? await db.select().from(schema.surveyResponses).where(eq(schema.surveyResponses.recipientId, recipientId)) : [];
    if (byRecipient) {
      id = byRecipient.id;
      await db
        .update(schema.surveyResponses)
        .set({ answers, lastQuestion: at, updatedAt: new Date(), ...(done && byRecipient.status !== "completed" ? { status: "completed", completedAt: new Date() } : {}) })
        .where(eq(schema.surveyResponses.id, id));
    } else {
      id = newId();
      await db.insert(schema.surveyResponses).values({ id, surveyId: survey.id, recipientId, answers, lastQuestion: at, status: done ? "completed" : "started", completedAt: done ? new Date() : null });
    }
  }
  if (recipientId) {
    await db
      .update(schema.surveyRecipients)
      .set({
        status: done ? "completed" : sql`case when ${schema.surveyRecipients.status} in ('completed','unsubscribed') then ${schema.surveyRecipients.status} else 'started' end`,
        openedAt: sql`coalesce(${schema.surveyRecipients.openedAt}, now())`,
      })
      .where(eq(schema.surveyRecipients.id, recipientId));
  }
  return Response.json({ responseId: id, done });
}
