"use server";

import { and, eq, inArray, isNull, lt, or } from "drizzle-orm";
import { nanoid } from "nanoid";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import type { SurveyMail, SurveyQuestion } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { requirePlan } from "@/lib/access";
import { newId } from "@/lib/ids";
import { CreditsError, ensureFor } from "@/lib/billing/credits";
import { draftKind } from "@/lib/billing/tiers";
import { runDraft } from "@/lib/ai/ops";
import { findSection } from "@/method";
import { buildSurvey, inviteDraft, planSourceText, surveyInsights } from "@/lib/surveys/ai";
import { canCreateSurvey, loadResponses, requireSurvey } from "@/lib/surveys/data";
import { DEFAULT_SCORING, sanitizeQuestions } from "@/lib/surveys/logic";
import { templateOf } from "@/lib/surveys/templates";
import { importRecipients, parsePasted } from "@/lib/surveys/excel";
import { importResponses, readTable } from "@/lib/surveys/importer";
import { appUrl, mailProvider, renderMail, sendMail } from "@/lib/surveys/mail";
import { letterMarks } from "@/lib/mail/letter";
import { isPaidUser } from "@/lib/billing/credits";
import { PLATFORM_NAME } from "@/lib/platform";
import { i18n } from "@/i18n/server";
import { SURVEYS } from "@/i18n/dict/surveys";

export type SurveyFormState = { error?: string; ok?: string } | undefined;

const str = (fd: FormData, k: string, max = 2000) => String(fd.get(k) ?? "").trim().slice(0, max);
const tok = () => nanoid(12);

/** Проверка кредитов: при нехватке ведём на страницу тарифа */
async function gate(user: { id: string; email: string }, kind: string, times = 1) {
  let need: number | null = null;
  try {
    await ensureFor(user, kind, times);
  } catch (e) {
    if (!(e instanceof CreditsError)) throw e;
    need = e.need;
  }
  if (need != null) redirect(`/billing?need=${need}`);
}

// ---------- создание и правка ----------

export async function createSurvey(_: SurveyFormState, fd: FormData): Promise<SurveyFormState> {
  const { t } = await i18n(SURVEYS);
  const user = await requireUser();
  if (!(await canCreateSurvey(user))) redirect("/billing?limit=surveys");
  const mode = str(fd, "mode", 40);
  const id = newId();
  const base = { id, ownerId: user.id, token: tok(), shareToken: tok(), scoring: DEFAULT_SCORING };
  const tpl = templateOf(mode);
  if (tpl) {
    await db.insert(schema.surveys).values({ ...base, title: tpl.title, client: tpl.client, purpose: tpl.purpose, audience: tpl.audience, kind: tpl.kind, intro: tpl.intro, thanks: tpl.thanks, questions: tpl.questions });
    redirect(`/surveys/${id}`);
  }
  const client = str(fd, "client");
  const purpose = str(fd, "purpose");
  const audience = str(fd, "audience");
  const extra = str(fd, "extra");
  const kind = fd.get("kind") === "brief" ? "brief" : "customers";
  if (!client || !purpose || !audience) return { error: t("Заполните три вводные: кто клиент и ниша, зачем опрос и кому он адресован.") };
  if (mode === "blank") {
    await db.insert(schema.surveys).values({ ...base, title: client.slice(0, 80), client, purpose, audience, extra, kind, questions: [] });
    redirect(`/surveys/${id}`);
  }
  await gate(user, "survey_build");
  let built;
  try {
    built = await buildSurvey(user.id, { client, purpose, audience, extra, kind });
  } catch (e) {
    return { error: t("ИИ не собрал анкету: {e}", { e: (e as Error).message }) };
  }
  await db.insert(schema.surveys).values({ ...base, title: built.title || client.slice(0, 80), client, purpose, audience, extra, kind, intro: built.intro, thanks: built.thanks, questions: built.questions });
  redirect(`/surveys/${id}`);
}

/** Сохранение из редактора: вопросы приходят JSON-ом */
export async function saveSurvey(id: string, _: SurveyFormState, fd: FormData): Promise<SurveyFormState> {
  const { t } = await i18n(SURVEYS);
  const { survey } = await requireSurvey(id);
  let questions: SurveyQuestion[];
  try {
    questions = sanitizeQuestions(JSON.parse(String(fd.get("questions") ?? "[]")));
  } catch {
    return { error: t("Не удалось прочитать вопросы") };
  }
  const hot = Math.max(1, Math.round(Number(fd.get("hot")) || DEFAULT_SCORING.hot));
  const warm = Math.max(1, Math.min(hot, Math.round(Number(fd.get("warm")) || DEFAULT_SCORING.warm)));
  await db
    .update(schema.surveys)
    .set({
      title: str(fd, "title", 200) || survey.title,
      intro: str(fd, "intro", 3000),
      thanks: str(fd, "thanks", 1000),
      questions,
      scoring: { hot, warm },
      updatedAt: new Date(),
    })
    .where(eq(schema.surveys.id, id));
  revalidatePath(`/surveys/${id}`, "layout");
  return { ok: t("Сохранено вопросов: {n}", { n: questions.length }) };
}

export async function setSurveyStatus(id: string, status: "draft" | "live" | "closed") {
  const { survey } = await requireSurvey(id);
  if (status === "live" && survey.questions.filter((q) => q.type !== "info").length === 0) redirect(`/surveys/${id}?err=empty`);
  await db.update(schema.surveys).set({ status, updatedAt: new Date() }).where(eq(schema.surveys.id, id));
  revalidatePath(`/surveys/${id}`, "layout");
}

export async function deleteSurvey(id: string) {
  await requireSurvey(id);
  await db.delete(schema.surveys).where(eq(schema.surveys.id, id));
  redirect("/surveys");
}

/** Новая ссылка для заказчика: старая перестаёт работать */
export async function rotateShare(id: string) {
  await requireSurvey(id);
  await db.update(schema.surveys).set({ shareToken: tok() }).where(eq(schema.surveys.id, id));
  revalidatePath(`/surveys/${id}`, "layout");
}

// ---------- результаты ----------

export async function runInsights(id: string) {
  const { user, survey } = await requireSurvey(id);
  const rs = await loadResponses(id);
  if (!rs.some((r) => r.status === "completed")) redirect(`/surveys/${id}/results?err=noanswers`);
  await gate(user, "survey_insights");
  let err = "";
  try {
    const insights = await surveyInsights(user.id, survey, rs);
    await db.update(schema.surveys).set({ insights }).where(eq(schema.surveys.id, id));
  } catch (e) {
    err = (e as Error).message;
  }
  redirect(`/surveys/${id}/results${err ? `?err=${encodeURIComponent(err.slice(0, 200))}` : ""}`);
}

/** Человек проверил выводы ИИ: с этого момента они показываются как принятые */
export async function acceptInsights(id: string) {
  const { user, survey } = await requireSurvey(id);
  if (!survey.insights) return;
  await db.update(schema.surveys).set({ insights: { ...survey.insights, accepted: { at: new Date().toISOString(), by: user.name } } }).where(eq(schema.surveys.id, id));
  revalidatePath(`/surveys/${id}`, "layout");
}

export async function setContact(surveyId: string, responseId: string, fd: FormData) {
  await requireSurvey(surveyId);
  const status = ["new", "in_work", "done", "skip"].includes(String(fd.get("status"))) ? String(fd.get("status")) : "new";
  await db
    .update(schema.surveyResponses)
    .set({ contactStatus: status, note: str(fd, "note", 2000) })
    .where(and(eq(schema.surveyResponses.id, responseId), eq(schema.surveyResponses.surveyId, surveyId)));
  revalidatePath(`/surveys/${surveyId}`, "layout");
}

export async function deleteResponse(surveyId: string, responseId: string) {
  await requireSurvey(surveyId);
  await db.delete(schema.surveyResponses).where(and(eq(schema.surveyResponses.id, responseId), eq(schema.surveyResponses.surveyId, surveyId)));
  redirect(`/surveys/${surveyId}/results`);
}

/** Следующая короткая анкета по пробелам, которые нашёл ИИ */
export async function followUpSurvey(id: string) {
  const { user, survey } = await requireSurvey(id);
  if (!(await canCreateSurvey(user))) redirect("/billing?limit=surveys");
  const gaps = survey.insights?.gaps ?? [];
  if (!gaps.length) redirect(`/surveys/${id}/results`);
  await gate(user, "survey_build");
  const built = await buildSurvey(user.id, {
    client: survey.client,
    purpose: `Короткое продолжение опроса «${survey.title}»: закрыть пробелы — ${gaps.join("; ")}`,
    audience: survey.audience,
    extra: "Не больше 8 вопросов.",
    kind: "customers",
  });
  const nid = newId();
  await db.insert(schema.surveys).values({ id: nid, ownerId: user.id, token: tok(), shareToken: tok(), scoring: survey.scoring ?? DEFAULT_SCORING, title: built.title, client: survey.client, purpose: gaps.join("; "), audience: survey.audience, kind: "customers", intro: built.intro, thanks: built.thanks, questions: built.questions });
  redirect(`/surveys/${nid}`);
}

// ---------- загрузка ответов из другого сервиса ----------

/** Ответы из выгрузки Яндекс Форм, Google Форм или любой таблицы. Личные данные не переносятся. Повторная загрузка не дублирует. */
export async function importResponsesFile(id: string, _: SurveyFormState, fd: FormData): Promise<SurveyFormState> {
  const { t } = await i18n(SURVEYS);
  const { survey } = await requireSurvey(id);
  const file = fd.get("file");
  if (!(file instanceof File) || !file.size) return { error: t("Выберите файл выгрузки (.xlsx или .csv)") };
  if (file.size > 10 * 1024 * 1024) return { error: t("Файл больше 10 МБ") };
  if (!/\.(xlsx|csv|tsv|txt)$/i.test(file.name)) return { error: t("Нужен файл Excel (.xlsx) или CSV") };
  const source = str(fd, "source", 40) || "file";
  let rows: string[][];
  try {
    rows = await readTable(file.name, Buffer.from(await file.arrayBuffer()));
  } catch {
    return { error: t("Не удалось прочитать файл. Сохраните его как .xlsx или .csv и попробуйте снова.") };
  }
  const r = importResponses(rows, survey.questions);
  if (!r.matched.length) return { error: t("Ни одна колонка не совпала с вопросами анкеты. Проверьте, что вопросы в анкете написаны так же, как в форме.") };
  const existing = new Set(
    (await loadResponses(id)).map((x) => String((x.answers as Record<string, unknown>).__ext ?? "")).filter(Boolean),
  );
  const fresh = r.responses.map((x) => ({ ...x, ext: `${source}:${x.extId}` })).filter((x) => !existing.has(x.ext));
  if (fresh.length) {
    await db.insert(schema.surveyResponses).values(
      fresh.map((x) => ({
        id: newId(),
        surveyId: id,
        answers: { ...x.answers, __ext: x.ext },
        status: "completed",
        startedAt: x.startedAt ?? new Date(),
        completedAt: x.completedAt ?? x.startedAt ?? new Date(),
        updatedAt: new Date(),
      })),
    );
  }
  revalidatePath(`/surveys/${id}`, "layout");
  const parts = [t("Загружено {a} из {b}", { a: fresh.length, b: r.responses.length })];
  if (r.responses.length - fresh.length) parts.push(t("{n} уже были", { n: r.responses.length - fresh.length }));
  parts.push(t("совпало вопросов: {a} из {b}", { a: r.matched.length, b: survey.questions.filter((q) => q.type !== "info" && !q.personal).length }));
  if (r.skippedPersonal.length) parts.push(t("личные поля не переносились ({n})", { n: r.skippedPersonal.length }));
  if (r.unmatchedColumns.length) parts.push(t("не нашлись в анкете: {s}", { s: r.unmatchedColumns.join("; ") }));
  if (r.unmatchedValues.length) parts.push(t("не совпали с вариантами: {s}", { s: r.unmatchedValues.join("; ") }));
  return { ok: parts.join("; ") + "." };
}

// ---------- рассылка ----------

export async function addRecipients(id: string, _: SurveyFormState, fd: FormData): Promise<SurveyFormState> {
  const { t } = await i18n(SURVEYS);
  await requireSurvey(id);
  if (fd.get("consent") !== "on") return { error: t("Подтвердите, что у вас есть контакт или согласие каждого получателя. Иначе письма уйдут в спам и испортят репутацию домена.") };
  const file = fd.get("file");
  let list = parsePasted(String(fd.get("text") ?? ""));
  if (file instanceof File && file.size > 0) {
    if (file.size > 5 * 1024 * 1024) return { error: t("Файл больше 5 МБ") };
    if (!/\.(xlsx|csv|txt)$/i.test(file.name)) return { error: t("Нужен файл Excel (.xlsx) или CSV") };
    try {
      list = [...list, ...(await importRecipients(file))];
    } catch {
      return { error: t("Не удалось прочитать файл. Сохраните его как .xlsx или .csv и попробуйте снова.") };
    }
  }
  if (!list.length) return { error: t("В списке не нашлось ни одной почты") };
  // Кто отписался от любых анкет этого владельца, повторно не добавляется
  const { user } = await requireSurvey(id);
  const mine = await db.select({ id: schema.surveys.id }).from(schema.surveys).where(eq(schema.surveys.ownerId, user.id));
  const optedOut = new Set(
    (
      await db
        .select({ email: schema.surveyRecipients.email })
        .from(schema.surveyRecipients)
        .where(and(inArray(schema.surveyRecipients.surveyId, mine.map((m) => m.id)), eq(schema.surveyRecipients.status, "unsubscribed")))
    ).map((r) => r.email),
  );
  const fresh = list.filter((r) => !optedOut.has(r.email));
  if (fresh.length) {
    await db
      .insert(schema.surveyRecipients)
      .values(fresh.map((r) => ({ id: newId(), surveyId: id, email: r.email, name: r.name, company: r.company, token: tok() })))
      .onConflictDoNothing();
  }
  revalidatePath(`/surveys/${id}/send`);
  const skipped = list.length - fresh.length;
  return { ok: t("Добавлено получателей: до {n}", { n: fresh.length }) + (skipped ? t(", пропущено отписавшихся: {n}", { n: skipped }) : "") + t(". Повторы не добавляются.") };
}

export async function removeRecipient(id: string, rid: string) {
  await requireSurvey(id);
  await db.delete(schema.surveyRecipients).where(and(eq(schema.surveyRecipients.id, rid), eq(schema.surveyRecipients.surveyId, id)));
  revalidatePath(`/surveys/${id}/send`);
}

export async function draftInvite(id: string) {
  const { user, survey } = await requireSurvey(id);
  await gate(user, "survey_invite");
  let err = "";
  try {
    const d = await inviteDraft(user.id, survey);
    await db.update(schema.surveys).set({ mail: { ...(survey.mail ?? {}), ...d } }).where(eq(schema.surveys.id, id));
  } catch (e) {
    err = (e as Error).message;
  }
  redirect(`/surveys/${id}/send${err ? `?err=${encodeURIComponent(err.slice(0, 200))}` : ""}`);
}

export async function saveMail(id: string, _: SurveyFormState, fd: FormData): Promise<SurveyFormState> {
  const { t } = await i18n(SURVEYS);
  await requireSurvey(id);
  const mail: SurveyMail = {
    fromName: str(fd, "fromName", 80),
    subject: str(fd, "subject", 150),
    body: str(fd, "body", 4000),
    reminderSubject: str(fd, "reminderSubject", 150),
    reminderBody: str(fd, "reminderBody", 4000),
  };
  await db.update(schema.surveys).set({ mail }).where(eq(schema.surveys.id, id));
  revalidatePath(`/surveys/${id}/send`);
  return { ok: t("Письмо сохранено") };
}

/** Приглашения новым получателям или напоминания тем, кто не ответил (не больше двух, не чаще раза в 2 дня) */
export async function sendBatch(id: string, kind: "invite" | "reminder"): Promise<void> {
  const { user, survey } = await requireSurvey(id);
  const marks = letterMarks(isPaidUser(user) ? "paid" : "free", PLATFORM_NAME);
  if (!mailProvider()) redirect(`/surveys/${id}/send?err=nomail`);
  if (survey.status !== "live") redirect(`/surveys/${id}/send?err=notlive`);
  const m = survey.mail ?? {};
  const tpl = kind === "invite" ? { subject: m.subject ?? "", body: m.body ?? "" } : { subject: m.reminderSubject || m.subject || "", body: m.reminderBody || m.body || "" };
  if (!tpl.subject || !tpl.body) redirect(`/surveys/${id}/send?err=notext`);
  const twoDaysAgo = new Date(Date.now() - 2 * 86400_000);
  const targets =
    kind === "invite"
      ? await db.select().from(schema.surveyRecipients).where(and(eq(schema.surveyRecipients.surveyId, id), or(eq(schema.surveyRecipients.status, "new"), eq(schema.surveyRecipients.status, "failed"))))
      : await db
          .select()
          .from(schema.surveyRecipients)
          .where(
            and(
              eq(schema.surveyRecipients.surveyId, id),
              inArray(schema.surveyRecipients.status, ["sent", "opened", "started"]),
              lt(schema.surveyRecipients.reminders, 2),
              or(isNull(schema.surveyRecipients.lastSentAt), lt(schema.surveyRecipients.lastSentAt, twoDaysAgo)),
            ),
          );
  const base = await appUrl();
  let sent = 0;
  let failed = 0;
  for (const r of targets.slice(0, 500)) {
    const link = `${base}/s/${survey.token}?r=${r.token}`;
    const mail = renderMail(tpl, r, link, `${base}/u/${r.token}`, `${base}/api/s/o/${r.token}`, { fromName: m.fromName, marks });
    try {
      await sendMail({ to: r.email, fromName: m.fromName ?? "", subject: mail.subject, html: mail.html, text: mail.text, unsubscribeUrl: `${base}/api/u/${r.token}` });
      await db
        .update(schema.surveyRecipients)
        .set(kind === "invite" ? { status: "sent", sentAt: new Date(), lastSentAt: new Date(), error: null } : { reminders: r.reminders + 1, lastSentAt: new Date(), error: null })
        .where(eq(schema.surveyRecipients.id, r.id));
      sent++;
    } catch (e) {
      failed++;
      await db.update(schema.surveyRecipients).set({ ...(kind === "invite" ? { status: "failed" } : {}), error: (e as Error).message.slice(0, 300) }).where(eq(schema.surveyRecipients.id, r.id));
    }
  }
  redirect(`/surveys/${id}/send?sent=${sent}&failed=${failed}&kind=${kind}`);
}

// ---------- перенос в план ASDIC ----------

/**
 * Одной кнопкой: сводка анкеты становится источником плана («анкета, N ответов, дата»), и по каждому уровню,
 * куда ложатся вопросы, ИИ готовит черновик из этого источника. Черновики ждут проверки человека,
 * а по красным уровням приходят как варианты в экран «Решение».
 */
export async function transferToPlan(id: string, fd: FormData) {
  const { user, survey } = await requireSurvey(id);
  const planId = str(fd, "planId", 40);
  const { plan, method } = await requirePlan(planId);
  const rs = await loadResponses(id);
  const done = rs.filter((r) => r.status === "completed");
  if (done.length === 0) redirect(`/surveys/${id}/plan?err=noanswers`);
  const levels = fd.getAll("level").map(String);
  const valid = levels.filter((k) => {
    try {
      findSection(method, k);
      return true;
    } catch {
      return false;
    }
  });
  for (const k of valid) await gate(user, draftKind(findSection(method, k).section.mode === "red", false));
  const date = new Date().toISOString().slice(0, 10);
  const title = `Анкета «${survey.title}», ${done.length} ответов, ${date}`;
  const sourceId = newId();
  await db.insert(schema.sources).values({ id: sourceId, planId, kind: "note", title, text: planSourceText(survey, rs), summary: "", status: "ready", addedBy: user.id });
  await db.update(schema.surveys).set({ planId }).where(eq(schema.surveys.id, id));
  const guidance = `Опирайся прежде всего на источник «${title}»: это обобщённые результаты опроса. Указывай долю и число ответов. Не делай выводов сильнее, чем позволяет выборка в ${done.length} ответов.`;
  const ops = await Promise.allSettled(valid.map((k) => runDraft({ plan, method, sectionKey: k, web: false, guidance, scope: "none", userId: user.id })));
  const ok = ops.filter((o) => o.status === "fulfilled").map((o) => (o as PromiseFulfilledResult<string>).value);
  redirect(`/surveys/${id}/plan?done=${ok.join(",")}&plan=${planId}&failed=${ops.length - ok.length}`);
}

export async function linkPlanOnly(id: string, fd: FormData) {
  const { user, survey } = await requireSurvey(id);
  const planId = str(fd, "planId", 40);
  await requirePlan(planId);
  const rs = await loadResponses(id);
  const n = rs.filter((r) => r.status === "completed").length;
  const date = new Date().toISOString().slice(0, 10);
  await db.insert(schema.sources).values({ id: newId(), planId, kind: "note", title: `Анкета «${survey.title}», ${n} ответов, ${date}`, text: planSourceText(survey, rs), summary: "", status: "ready", addedBy: user.id });
  await db.update(schema.surveys).set({ planId }).where(eq(schema.surveys.id, id));
  redirect(`/plans/${planId}/sources`);
}
