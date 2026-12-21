"use server";

import bcrypt from "bcryptjs";
import { and, eq, inArray, max } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { db, schema } from "@/db";
import { inPhrase, isLang, localePath, makeT } from "@/i18n/core";
import { i18n } from "@/i18n/server";
import { RECORD } from "@/i18n/dict/record";
import { PLAN } from "@/i18n/dict/plan";
import { REVIEW } from "@/i18n/dict/review";
import { AISTEP } from "@/i18n/dict/aistep";
import { DOCS } from "@/i18n/dict/docs";
import { CONTROL } from "@/i18n/dict/control";
import { METHOD } from "@/i18n/dict/method";
import { createSession, destroySession, requireUser } from "@/lib/auth";
import { requirePlan } from "@/lib/access";
import { newId } from "@/lib/ids";
import { extractText, storeFile, validateFile } from "@/lib/sources";
import { runCritique, runDraft, runImprove, summarizeSource, type DraftResult, type ImproveResult, type OptionsResult, type Scope } from "@/lib/ai/ops";
import { buildFullMarkdown, buildStageMarkdown } from "@/lib/export/markdown";
import { metered } from "@/lib/ai/telemetry";
import { THEME_KEYS } from "@/lib/export/themes";
import { displayValue, findSection, type Section } from "@/method";
import { ASDIC } from "@/method/asdic";
import { CreditsError, canCreatePlan, ensureFor, isPaidUser } from "@/lib/billing/credits";
import { SIGNUP_CREDITS, draftKind } from "@/lib/billing/tiers";
import { normalizeNumInput } from "@/lib/num";
import { deriveValues } from "@/lib/goalMath";

/** Язык плана: на нём платформа пишет расчёты в записи */
const langOfPlan = (p: { language: string }) => (isLang(p.language) ? p.language : "ru");
import { PROFILE_FIELDS, profileGaps } from "@/lib/profile";
import type { PlanProfile } from "@/db/schema";
import { docLetter, linkState } from "@/lib/doclinks";
import { docMarks, type DocModel } from "@/lib/export/model";
import { letterHtml, letterMarks, letterText } from "@/lib/mail/letter";
import { appUrl, mailProvider, sendMail } from "@/lib/surveys/mail";
import { PLATFORM_NAME } from "@/lib/platform";

export type FormState = { error?: string; ok?: boolean } | undefined;

/** Куда вернуть после входа: только адрес внутри сайта */
const safeNext = (v: FormDataEntryValue | null) => {
  const n = String(v ?? "");
  return n.startsWith("/") && !n.startsWith("//") && !n.startsWith("/\\") ? n : "/home";
};

// ---------- вход ----------

export async function signup(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const name = String(fd.get("name") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  if (!email.includes("@") || !name) return { error: "Укажите имя и почту" };
  if (password.length < 8) return { error: "Пароль не короче 8 символов" };
  const invite = process.env.SIGNUP_CODE;
  if (invite && String(fd.get("code") ?? "") !== invite) return { error: "Неверный код приглашения" };
  const [exists] = await db.select().from(schema.users).where(eq(schema.users.email, email));
  if (exists) return { error: "Такая почта уже зарегистрирована" };
  const id = newId();
  await db.insert(schema.users).values({ id, email, name, passwordHash: await bcrypt.hash(password, 10), creditsExtra: SIGNUP_CREDITS });
  await db.insert(schema.creditLedger).values({ id: newId(), userId: id, delta: SIGNUP_CREDITS, reason: "signup", note: "Стартовые кредиты" });
  await createSession(id);
  redirect(safeNext(fd.get("next")));
}

export async function login(_: FormState, fd: FormData): Promise<FormState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  const [u] = await db.select().from(schema.users).where(eq(schema.users.email, email));
  if (!u || !(await bcrypt.compare(password, u.passwordHash))) return { error: "Неверная почта или пароль" };
  await createSession(u.id);
  redirect(safeNext(fd.get("next")));
}

export async function logout() {
  await destroySession();
  // Страница входа открывается на том же языке, на котором человек работал в кабинете
  const lang = (await cookies()).get("lang")?.value;
  redirect(localePath(isLang(lang) ? lang : "ru", "/login"));
}

/** Настройки: имя, которым подписаны решения и документы */
export async function saveAccount(_: FormState, fd: FormData): Promise<FormState> {
  const user = await requireUser();
  const name = String(fd.get("name") ?? "").trim().slice(0, 80);
  if (name.length < 2) return { error: "Напишите имя: им подписываются решения и документы." };
  await db.update(schema.users).set({ name }).where(eq(schema.users.id, user.id));
  revalidatePath("/", "layout");
  return { ok: true };
}

// ---------- планы ----------

export async function createPlan(fd: FormData) {
  const user = await requireUser();
  if (!(await canCreatePlan(user))) redirect("/billing?limit=plans");
  const title = String(fd.get("title") ?? "").trim() || "Новый план";
  const id = newId();
  await db.insert(schema.plans).values({
    id,
    ownerId: user.id,
    methodKey: ASDIC.key,
    methodVersion: ASDIC.version,
    title,
    client: String(fd.get("client") ?? "").trim().slice(0, 80),
    company: String(fd.get("company") ?? "").trim(),
    pointA: String(fd.get("pointA") ?? "").trim(),
    pointB: String(fd.get("pointB") ?? "").trim(),
    depth: fd.get("depth") === "deep" ? "deep" : "standard",
    // Язык плана = язык кабинета при создании: на нём собирается документ и пишутся расчёты
    language: (await i18n()).lang,
  });
  // Сначала профиль компании: без него ИИ будет додумывать. Потом этап, который рекомендовал тест готовности
  const start = String(fd.get("startStage") ?? "");
  const after = String(fd.get("after") ?? "");
  // Из открытого инструмента (калькулятор цели и т. п.) сразу к переносу результата: профиль компании спросим позже, перед первым запросом к ИИ
  if (after.startsWith("/s/")) redirect(`/plans/${id}${after}`);
  const next = ASDIC.stages.some((st) => st.key === start) ? `/plans/${id}/${start}` : `/plans/${id}/analysis`;
  redirect(`/plans/${id}/profile?new=1&back=${encodeURIComponent(next)}`);
}

/** Профиль компании и точки A/B: их читает каждый запрос к ИИ */
export async function saveProfile(planId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { plan } = await requirePlan(planId);
  const str = (k: string) => String(fd.get(k) ?? "").trim().slice(0, 4000);
  const profile: PlanProfile = { ...(plan.profile ?? {}) };
  for (const f of PROFILE_FIELDS) {
    if (f.key === "company" || f.key === "pointA" || f.key === "pointB") continue;
    profile[f.key] = str(f.key);
  }
  const next = { company: str("company"), pointA: str("pointA"), pointB: str("pointB"), profile };
  await db
    .update(schema.plans)
    .set({ ...next, title: str("title") || plan.title, client: fd.has("client") ? str("client").slice(0, 120) : plan.client, updatedAt: new Date() })
    .where(eq(schema.plans.id, planId));
  revalidatePath(`/plans/${planId}`, "layout");
  const gaps = profileGaps(next);
  const back = String(fd.get("back") ?? "");
  if (!gaps.length && back.startsWith(`/plans/${planId}`)) redirect(back);
  if (!gaps.length) return { ok: true };
  const { t, lang } = await i18n(REVIEW, PLAN);
  return { ok: true, error: t("Сохранено. Чтобы ИИ мог работать без догадок, заполните: {list}.", { list: gaps.map((g) => inPhrase(lang, t(g.label))).join(lang === "ar" ? "، " : ", ") }) };
}

export async function updatePlan(planId: string, fd: FormData) {
  await requirePlan(planId);
  await db
    .update(schema.plans)
    .set({
      title: String(fd.get("title") ?? "").trim() || "План",
      company: String(fd.get("company") ?? "").trim(),
      pointA: String(fd.get("pointA") ?? "").trim(),
      pointB: String(fd.get("pointB") ?? "").trim(),
      updatedAt: new Date(),
    })
    .where(eq(schema.plans.id, planId));
  revalidatePath(`/plans/${planId}`);
}

// ---------- записи ----------

const planItemsFor = (planId: string) => db.select().from(schema.items).where(eq(schema.items.planId, planId));

function readValues(section: Section, fd: FormData, prefix = "f_") {
  const values: Record<string, unknown> = {};
  for (const f of section.fields) {
    const raw = fd.get(`${prefix}${f.key}`);
    if (f.type === "bool") values[f.key] = raw === "on" || raw === "true";
    else if (f.type === "number") values[f.key] = normalizeNumInput(String(raw ?? "")) ?? String(raw ?? "").trim();
    else values[f.key] = String(raw ?? "").trim();
  }
  return values;
}

/** Числовые поля, в которых не число: «48 млн» вместо 48 */
function badNumbers(section: Section, values: Record<string, unknown>) {
  return section.fields.filter((f) => f.type === "number" && String(values[f.key] ?? "") !== "" && normalizeNumInput(String(values[f.key])) === null).map((f) => f.label);
}

function missingRequired(section: Section, values: Record<string, unknown>) {
  return section.fields.filter((f) => f.required && f.type !== "bool" && !String(values[f.key] ?? "").trim()).map((f) => f.label);
}

/** Поле «только одна запись с true»: снимаем отметку у остальных записей уровня */
async function enforceUnique(planId: string, section: Section, keepId: string, values: Record<string, unknown>) {
  for (const f of section.fields.filter((x) => x.uniqueTrue)) {
    if (values[f.key] !== true) continue;
    const others = await db
      .select()
      .from(schema.items)
      .where(and(eq(schema.items.planId, planId), eq(schema.items.sectionKey, section.key)));
    for (const o of others) {
      if (o.id !== keepId && o.values[f.key] === true) {
        await db.update(schema.items).set({ values: { ...o.values, [f.key]: false } }).where(eq(schema.items.id, o.id));
      }
    }
  }
}

/** Сохранение записи человеком. Жёлтые и зелёные записи считаются проверенными, красные — подписанными. */
export async function saveItem(planId: string, sectionKey: string, itemId: string | null, _: FormState, fd: FormData): Promise<FormState> {
  const { user, plan, method } = await requirePlan(planId);
  const { section } = findSection(method, sectionKey);
  const values = deriveValues(sectionKey, readValues(section, fd), await planItemsFor(planId), langOfPlan(plan));
  // Форма отправляется со страницы записи, поэтому язык запроса тот же, что у страницы: ошибки говорят на нём
  const { t, lang } = await i18n(RECORD);
  const tm = makeT(lang, METHOD);
  const sep = lang === "ar" ? "، " : ", ";
  const missing = missingRequired(section, values);
  if (missing.length) return { error: t("Заполните: {fields}", { fields: missing.map((x) => tm(x)).join(sep) }) };
  const bad = badNumbers(section, values);
  if (bad.length) return { error: t("Нужно число (без слов, единицу пишите отдельно): {fields}", { fields: bad.map((x) => tm(x)).join(sep) }) };
  const now = new Date();
  const red = section.mode === "red";
  let decision = null as typeof schema.items.$inferSelect.decision;
  const opId = String(fd.get("op") ?? "");
  const optIdx = fd.get("opt");
  if (red && opId) {
    const [op] = await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, opId), eq(schema.aiOps.planId, planId)));
    const r = op?.result as OptionsResult | undefined;
    if (r) decision = { options: r.options.map((o) => ({ title: o.title, values: o.values, pros: o.pros, cons: o.cons, risks: o.risks })), chosenIndex: optIdx === null || optIdx === "" ? null : Number(optIdx), methodVersion: plan.methodVersion };
    if (op) await db.update(schema.aiOps).set({ status: "applied", outcome: optIdx === null || optIdx === "" ? "Человек записал свой вариант" : `Выбран вариант ${Number(optIdx) + 1}`, updatedAt: now }).where(eq(schema.aiOps.id, op.id));
  }
  const confirmedBy = String(fd.get("confirmedBy") ?? "").trim();
  // Связи: на какие записи плана опирается эта. Форма присылает список, вариант ИИ — свои основания
  const planIds = new Set((await planItemsFor(planId)).map((i) => i.id));
  let links: string[] | undefined = fd.has("links__present") ? fd.getAll("links").map(String).filter((x) => planIds.has(x) && x !== itemId) : undefined;
  if (red && opId && optIdx !== null && optIdx !== "") {
    const [op] = await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, opId), eq(schema.aiOps.planId, planId)));
    const based = (op?.result as OptionsResult | undefined)?.options[Number(optIdx)]?.basedOn ?? [];
    links = [...new Set([...(links ?? []), ...based.filter((x) => planIds.has(x))])];
  }
  if (red) {
    decision = decision ?? { options: [], chosenIndex: null, methodVersion: plan.methodVersion };
    if (confirmedBy) decision.confirmedBy = confirmedBy;
  }
  let id = itemId;
  if (id) {
    const [it] = await db.select().from(schema.items).where(and(eq(schema.items.id, id), eq(schema.items.planId, planId)));
    if (!it) return { error: t("Запись не найдена") };
    await db
      .update(schema.items)
      .set({
        values,
        reviewStatus: red ? "signed" : "approved",
        reviewedBy: user.name,
        reviewedAt: now,
        updatedBy: user.id,
        updatedAt: now,
        ...(links ? { links } : {}),
        ...(red ? { decision: { ...(it.decision ?? {}), ...decision!, options: decision!.options.length ? decision!.options : it.decision?.options ?? [], chosenIndex: decision!.options.length ? decision!.chosenIndex : it.decision?.chosenIndex ?? null } } : {}),
      })
      .where(eq(schema.items.id, id));
  } else {
    id = newId();
    await db.insert(schema.items).values({
      id,
      planId,
      sectionKey,
      values,
      origin: opId ? "ai_options" : "manual",
      reviewStatus: red ? "signed" : "approved",
      reviewedBy: user.name,
      reviewedAt: now,
      decision,
      links: links ?? [],
      createdBy: user.id,
      updatedBy: user.id,
    });
    if (opId) {
      const [op] = await db.select().from(schema.aiOps).where(eq(schema.aiOps.id, opId));
      const r = op?.result as OptionsResult | undefined;
      const ev = r && optIdx !== null && optIdx !== "" ? r.options[Number(optIdx)]?.evidence ?? [] : [];
      for (const e of ev) {
        await db.insert(schema.citations).values({ id: newId(), itemId: id, fieldKey: e.field ?? "", sourceId: e.sourceId, quote: e.quote, verified: true });
      }
      if (ev.length) pageCheckLater([id]);
    }
  }
  await db.insert(schema.itemRevisions).values({ id: newId(), itemId: id, values, actor: user.id, savedBy: user.name, note: red ? "Решение подписано" : "Сохранено человеком" });
  await enforceUnique(planId, section, id, values);
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/items/${id}`);
}

export async function approveItem(planId: string, itemId: string) {
  const { user, method } = await requirePlan(planId);
  const [it] = await db.select().from(schema.items).where(and(eq(schema.items.id, itemId), eq(schema.items.planId, planId)));
  if (!it) return;
  const red = findSection(method, it.sectionKey).section.mode === "red";
  if (red && !String(it.values.rationale ?? "").trim()) return;
  await db
    .update(schema.items)
    .set({ reviewStatus: red ? "signed" : "approved", reviewedBy: user.name, reviewedAt: new Date() })
    .where(and(eq(schema.items.id, itemId), eq(schema.items.planId, planId), eq(schema.items.reviewStatus, "unreviewed")));
  revalidatePath(`/plans/${planId}`, "layout");
}

export async function deleteItem(planId: string, itemId: string) {
  const { method } = await requirePlan(planId);
  const [it] = await db.select().from(schema.items).where(and(eq(schema.items.id, itemId), eq(schema.items.planId, planId)));
  if (!it) return;
  await db.delete(schema.items).where(eq(schema.items.id, itemId));
  const { stage } = findSection(method, it.sectionKey);
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/${stage.key}`);
}

// ---------- источники ----------

export async function uploadSources(planId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { user } = await requirePlan(planId);
  const files = fd.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return { error: (await i18n(REVIEW)).t("Выберите файлы") };
  const errors: string[] = [];
  for (const file of files) {
    const bytes = Buffer.from(await file.arrayBuffer());
    try {
      const { ext, mime } = validateFile(file.name, bytes);
      const text = await extractText(ext, bytes);
      if (!text.trim()) throw new Error("В файле не найден текст (возможно, это скан). Распознавание сканов появится позже");
      const key = await storeFile(bytes, ext);
      let summary = "";
      try {
        // Без кредитов файл всё равно загружается, только без краткого описания
        await ensureFor(user, "source_summary");
        summary = await metered({ planId, userId: user.id, kind: "source_summary" }, "source_summary", () => summarizeSource(file.name, text));
      } catch {
        summary = "";
      }
      await db.insert(schema.sources).values({ id: newId(), planId, kind: "file", title: file.name, storageKey: key, mime, size: bytes.length, text, summary, status: "ready", addedBy: user.id });
    } catch (e) {
      errors.push(`${file.name}: ${(e as Error).message}`);
    }
  }
  revalidatePath(`/plans/${planId}`, "layout");
  return errors.length ? { error: errors.join("; ") } : undefined;
}

export async function addNote(planId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { user } = await requirePlan(planId);
  const title = String(fd.get("title") ?? "").trim();
  const text = String(fd.get("text") ?? "").trim();
  const url = String(fd.get("url") ?? "").trim();
  if (!title || !text) return { error: (await i18n(REVIEW)).t("Укажите название и текст заметки") };
  if (url && !/^https?:\/\//.test(url)) return { error: (await i18n(REVIEW)).t("Ссылка должна начинаться с http:// или https://") };
  await db.insert(schema.sources).values({ id: newId(), planId, kind: url ? "url" : "note", title, url: url || null, text, summary: "", status: "ready", addedBy: user.id });
  revalidatePath(`/plans/${planId}`, "layout");
}

export async function deleteSource(planId: string, sourceId: string) {
  await requirePlan(planId);
  await db.delete(schema.sources).where(and(eq(schema.sources.id, sourceId), eq(schema.sources.planId, planId)));
  revalidatePath(`/plans/${planId}`, "layout");
}

// ---------- ИИ ----------

function scopeOf(fd: FormData): Scope {
  const s = String(fd.get("scope") ?? "plan");
  return s === "stage" || s === "none" ? s : "plan";
}

/** Проверка кредитов перед ИИ-операцией: при нехватке ведём на страницу тарифа */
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

export async function startDraft(planId: string, sectionKey: string, web: boolean, fd: FormData) {
  const { user, plan, method } = await requirePlan(planId);
  // Без профиля компании ИИ стал бы додумывать: сначала вопросы человеку, кредиты не тратим
  if (profileGaps(plan).length) redirect(`/plans/${planId}/profile?need=1&back=${encodeURIComponent(`/plans/${planId}/s/${sectionKey}/ai${web ? "?web=1" : ""}`)}`);
  await gate(user, draftKind(findSection(method, sectionKey).section.mode === "red", web));
  const opId = await runDraft({ plan, method, sectionKey, web, guidance: String(fd.get("guidance") ?? ""), scope: scopeOf(fd), userId: user.id });
  redirect(`/plans/${planId}/ops/${opId}`);
}

export async function startImprove(planId: string, itemId: string, web: boolean, fd: FormData) {
  const { user, plan, method } = await requirePlan(planId);
  const [item] = await db.select().from(schema.items).where(and(eq(schema.items.id, itemId), eq(schema.items.planId, planId)));
  if (!item) redirect(`/plans/${planId}`);
  await gate(user, web ? "improve_web" : "improve_sources");
  const opId = await runImprove({ plan, method, item, web, guidance: String(fd.get("guidance") ?? ""), scope: scopeOf(fd), userId: user.id });
  redirect(`/plans/${planId}/ops/${opId}`);
}

export async function startCritique(planId: string, itemId: string) {
  const { user, plan, method } = await requirePlan(planId);
  const [item] = await db.select().from(schema.items).where(and(eq(schema.items.id, itemId), eq(schema.items.planId, planId)));
  if (!item) redirect(`/plans/${planId}`);
  await gate(user, "critique");
  const opId = await runCritique({ plan, method, item, userId: user.id });
  redirect(`/plans/${planId}/ops/${opId}`);
}

async function loadOp(planId: string, opId: string) {
  const [op] = await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, opId), eq(schema.aiOps.planId, planId)));
  if (!op || op.status !== "ready") throw new Error("Операция уже применена или недоступна");
  return op;
}

/** Сохранение выбранных черновиков ИИ: записи попадают в план как «не проверено человеком» */
export async function applyDraft(planId: string, opId: string, fd: FormData) {
  const { user, plan, method } = await requirePlan(planId);
  const op = await loadOp(planId, opId);
  const { section, stage } = findSection(method, op.sectionKey);
  const r = op.result as DraftResult;
  const picked = fd.getAll("pick").map(Number).filter((i) => Number.isInteger(i) && r.items[i]);
  const existing = await db.select().from(schema.items).where(and(eq(schema.items.planId, planId), eq(schema.items.sectionKey, section.key)));
  const existingAll = await planItemsFor(planId);
  const uniq = section.fields.filter((f) => f.uniqueTrue).map((f) => f.key);
  const taken = new Set(uniq.filter((k) => existing.some((e) => e.values[k] === true)));
  const origin = op.kind === "draft_web" ? "ai_web" : "ai_sources";
  const newIds: string[] = [];
  for (const i of picked) {
    const draft = r.items[i];
    // Человек мог поправить поля прямо в ответе ИИ: берём то, что пришло из формы
    const edited = fd.has(`d${i}__edit`) ? readValues(section, fd, `d${i}_`) : null;
    const values = deriveValues(section.key, edited ? { ...draft.values, ...edited } : { ...draft.values }, existingAll, langOfPlan(plan));
    for (const k of uniq) {
      if (values[k] === true) {
        if (taken.has(k)) values[k] = false;
        else taken.add(k);
      }
    }
    const id = newId();
    newIds.push(id);
    await db.insert(schema.items).values({ id, planId, sectionKey: section.key, values, origin, reviewStatus: "unreviewed", createdBy: user.id, updatedBy: user.id });
    await db.insert(schema.itemRevisions).values({ id: newId(), itemId: id, values, actor: "ai", savedBy: user.name, note: "Черновик ИИ сохранён" });
    for (const e of draft.evidence) {
      await db.insert(schema.citations).values({ id: newId(), itemId: id, fieldKey: e.field ?? "", sourceId: e.sourceId, quote: e.quote, verified: true });
    }
  }
  await db.update(schema.aiOps).set({ status: "applied", outcome: `Принято ${picked.length} из ${r.items.length}`, updatedAt: new Date() }).where(eq(schema.aiOps.id, op.id));
  pageCheckLater(newIds);
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/${stage.key}?added=${picked.length}`);
}

export async function applyImprove(planId: string, opId: string, fd: FormData) {
  const { user, method } = await requirePlan(planId);
  const op = await loadOp(planId, opId);
  const r = op.result as ImproveResult;
  const [item] = await db.select().from(schema.items).where(and(eq(schema.items.id, op.itemId ?? ""), eq(schema.items.planId, planId)));
  if (!item) redirect(`/plans/${planId}`);
  const picked = new Set(fd.getAll("pick").map(String));
  const chosen = r.changes.filter((c) => picked.has(c.field));
  const values = { ...item.values };
  const { section } = findSection(method, op.sectionKey);
  for (const c of chosen) {
    // Предложение ИИ человек мог поправить прямо в ответе
    const raw = fd.get(`p_${c.field}`);
    const f = section.fields.find((x) => x.key === c.field);
    values[c.field] = !fd.has(`p__${c.field}`) || !f ? c.proposed : f.type === "bool" ? raw === "on" || raw === "true" : String(raw ?? "").trim();
  }
  if (chosen.length) {
    // Содержание поменял ИИ: запись снова требует проверки, а красное решение — новой подписи
    await db
      .update(schema.items)
      .set({ values, reviewStatus: "unreviewed", reviewedBy: null, reviewedAt: null, updatedBy: "ai", updatedAt: new Date() })
      .where(eq(schema.items.id, item.id));
    await db.insert(schema.itemRevisions).values({ id: newId(), itemId: item.id, values, actor: "ai", savedBy: user.name, note: `ИИ: применено улучшений ${chosen.length}` });
    for (const c of chosen) {
      await db.delete(schema.citations).where(and(eq(schema.citations.itemId, item.id), eq(schema.citations.fieldKey, c.field)));
      for (const e of c.evidence) {
        await db.insert(schema.citations).values({ id: newId(), itemId: item.id, fieldKey: c.field, sourceId: e.sourceId, quote: e.quote, verified: true });
      }
    }
  }
  await db.update(schema.aiOps).set({ status: "applied", outcome: `Применено ${chosen.length} из ${r.changes.length}`, updatedAt: new Date() }).where(eq(schema.aiOps.id, op.id));
  if (chosen.length) pageCheckLater([item.id]);
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/items/${item.id}?applied=${chosen.length}`);
}

export async function discardOp(planId: string, opId: string) {
  await requirePlan(planId);
  const [op] = await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, opId), eq(schema.aiOps.planId, planId)));
  if (!op) redirect(`/plans/${planId}`);
  await db.update(schema.aiOps).set({ status: "discarded", outcome: "Отклонено целиком", updatedAt: new Date() }).where(eq(schema.aiOps.id, opId));
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(op.itemId ? `/plans/${planId}/items/${op.itemId}` : `/plans/${planId}`);
}

/** Критика ничего не меняет в записи: человек отмечает, что прочитал */
export async function ackCritique(planId: string, opId: string) {
  await requirePlan(planId);
  const [op] = await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, opId), eq(schema.aiOps.planId, planId)));
  if (!op) redirect(`/plans/${planId}`);
  await db.update(schema.aiOps).set({ status: "applied", outcome: "Прочитано", updatedAt: new Date() }).where(eq(schema.aiOps.id, opId));
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(op.itemId ? `/plans/${planId}/items/${op.itemId}` : `/plans/${planId}`);
}

// ---------- документы ----------

export async function generateDocument(planId: string, stageKey: string) {
  const { user, plan, method } = await requirePlan(planId);
  const paid = isPaidUser(user);
  const { model, markdown } = stageKey === "full" ? await buildFullMarkdown(plan, method, user.name, paid) : await buildStageMarkdown(plan, method, stageKey, user.name, paid);
  if (stageKey === "full") {
    // Слой «для тех, кто сканирует»: пишет ИИ. Нет кредитов или ИИ недоступен — документ собирается без него.
    try {
      await ensureFor(user, "doc_digest");
      const { buildDigest } = await import("@/lib/export/digest");
      model.digest = (await buildDigest(plan, method, user.id)) ?? undefined;
    } catch (e) {
      console.error("digest", e instanceof Error ? e.message : e);
    }
  }
  const [{ v }] = await db
    .select({ v: max(schema.documents.version) })
    .from(schema.documents)
    .where(and(eq(schema.documents.planId, planId), eq(schema.documents.stageKey, stageKey)));
  const id = newId();
  await db.insert(schema.documents).values({ id, planId, stageKey, version: (v ?? 0) + 1, markdown, model, createdBy: user.id });
  revalidatePath(`/plans/${planId}/documents`);
  redirect(`/plans/${planId}/documents?ready=${id}`);
}

export async function deleteDocuments(planId: string, ids: string[]) {
  await requirePlan(planId);
  if (ids.length) await db.delete(schema.documents).where(and(eq(schema.documents.planId, planId), inArray(schema.documents.id, ids)));
  revalidatePath(`/plans/${planId}/documents`);
}

const LOGO_TYPES: Record<string, { ext: string; check: (b: Buffer) => boolean }> = {
  "image/png": { ext: ".png", check: (b) => b.subarray(1, 4).toString("latin1") === "PNG" },
  "image/jpeg": { ext: ".jpg", check: (b) => b[0] === 0xff && b[1] === 0xd8 },
  "image/svg+xml": { ext: ".svg", check: (b) => /<svg[\s>]/i.test(b.subarray(0, 4096).toString("utf8")) },
};

// ---------- ссылка клиенту на документ ----------

/** Личная ссылка на версию документа: без входа, только чтение, со сроком и именем получателя */
export async function createDocLink(planId: string, fd: FormData) {
  const { user } = await requirePlan(planId);
  const docId = String(fd.get("doc") ?? "");
  const [doc] = await db.select({ id: schema.documents.id }).from(schema.documents).where(and(eq(schema.documents.id, docId), eq(schema.documents.planId, planId)));
  if (!doc) redirect(`/plans/${planId}/documents`);
  const days = [7, 30, 90, 0].includes(Number(fd.get("days"))) ? Number(fd.get("days")) : 30;
  const email = String(fd.get("email") ?? "").trim().slice(0, 200);
  const id = newId();
  await db.insert(schema.documentLinks).values({
    id,
    planId,
    documentId: docId,
    token: newId() + newId(),
    recipient: String(fd.get("recipient") ?? "").trim().slice(0, 80),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : "",
    kind: fd.get("kind") === "decide" ? "decide" : "ready",
    expiresAt: days > 0 ? new Date(Date.now() + days * 86400_000) : null,
    createdBy: user.name,
  });
  revalidatePath(`/plans/${planId}/documents`);
  redirect(`/plans/${planId}/documents?doc=${docId}&link=${id}#links`);
}

export async function revokeDocLink(planId: string, linkId: string) {
  await requirePlan(planId);
  await db.update(schema.documentLinks).set({ revokedAt: new Date() }).where(and(eq(schema.documentLinks.id, linkId), eq(schema.documentLinks.planId, planId)));
  revalidatePath(`/plans/${planId}/documents`);
  redirect(`/plans/${planId}/documents#links`);
}

/** Письмо клиенту с платформы: только когда подключена почта и у ссылки есть адрес */
export async function sendDocLink(planId: string, linkId: string) {
  const { user, plan } = await requirePlan(planId);
  const [row] = await db.select({ link: schema.documentLinks, doc: schema.documents }).from(schema.documentLinks).innerJoin(schema.documents, eq(schema.documents.id, schema.documentLinks.documentId)).where(and(eq(schema.documentLinks.id, linkId), eq(schema.documentLinks.planId, planId)));
  const back = (q: string) => `/plans/${planId}/documents?${row ? `doc=${row.doc.id}&link=${linkId}&` : ""}${q}#links`;
  if (!row || linkState(row.link) !== "active") redirect(back("lerr=gone"));
  if (!mailProvider()) redirect(back("lerr=nomail"));
  if (!row.link.email) redirect(back("lerr=noemail"));
  const model = row.doc.model as DocModel;
  const from = plan.brand?.companyName?.trim() || user.name;
  const mail = docLetter(row.link, model, { url: `${await appUrl()}/d/${row.link.token}`, from, marks: letterMarks(docMarks(model).tier, PLATFORM_NAME) });
  try {
    await sendMail({ to: row.link.email, fromName: from, subject: mail.subject, html: letterHtml(mail.letter), text: letterText(mail.letter) });
  } catch {
    redirect(back("lerr=send"));
  }
  await db.update(schema.documentLinks).set({ sentAt: new Date() }).where(eq(schema.documentLinks.id, linkId));
  revalidatePath(`/plans/${planId}/documents`);
  redirect(back("lsent=1"));
}

/** Оформление выгрузки: логотип, данные обложки, цвет. Гриф NDA только на платном тарифе. */
export async function saveBrand(planId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { user, plan } = await requirePlan(planId);
  const paid = isPaidUser(user);
  const brand = { ...(plan.brand ?? {}) };
  const str = (k: string, n: number) => String(fd.get(k) ?? "").trim().slice(0, n);
  brand.companyName = str("companyName", 120);
  brand.preparedFor = str("preparedFor", 160);
  brand.contact = str("contact", 500);
  const accent = str("accent", 7);
  brand.accent = fd.get("customAccent") === "on" && /^#[0-9a-f]{6}$/i.test(accent) ? accent : undefined;
  const theme = str("theme", 20);
  brand.theme = THEME_KEYS.includes(theme) ? theme : "minimal";
  brand.autoStyle = fd.get("autoStyle") === "on";
  brand.confidential = paid && fd.get("confidential") === "on";
  brand.ndaText = paid ? str("ndaText", 1200) : brand.ndaText;
  if (fd.get("removeLogo") === "on") {
    brand.logoKey = undefined;
    brand.logoMime = undefined;
    brand.logoTone = undefined;
  }
  const file = fd.get("logo");
  if (file instanceof File && file.size > 0) {
    if (file.size > 2 * 1024 * 1024) return { error: (await i18n(DOCS)).t("Логотип больше 2 МБ") };
    const type = LOGO_TYPES[file.type];
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!type || !type.check(bytes)) return { error: (await i18n(DOCS)).t("Логотип: подойдёт PNG, JPG или SVG") };
    let data = bytes;
    if (file.type === "image/svg+xml") {
      // SVG показывается как картинка, но скрипты и ссылки всё равно вырезаем
      const { sanitizeSvg } = await import("@/lib/images/sanitize");
      try {
        data = Buffer.from(sanitizeSvg(bytes.toString("utf8"), ""), "utf8");
      } catch {
        return { error: (await i18n(DOCS)).t("Логотип: SVG не читается") };
      }
    }
    brand.logoKey = await storeFile(data, type.ext);
    brand.logoMime = file.type;
    const tone = str("logoTone", 5);
    brand.logoTone = tone === "dark" || tone === "light" ? tone : "color";
  }
  await db.update(schema.plans).set({ brand, updatedAt: new Date() }).where(eq(schema.plans.id, planId));
  revalidatePath(`/plans/${planId}/documents`);
  return { ok: true };
}

// ---------- этапы ----------

/** Переход к следующему этапу делает человек: закрыть можно только выполненный этап */
export async function closeStage(planId: string, stageKey: string, fd: FormData) {
  const { user, method } = await requirePlan(planId);
  const { planItems, planClosures } = await import("@/lib/data");
  const { planProgress } = await import("@/lib/progress");
  const { withChecks } = await import("@/lib/checks");
  const { stageCheck } = await import("@/lib/stagecheck");
  const raw = await planItems(planId);
  const prog = planProgress(method, (await withChecks(method, raw)).items, await planClosures(planId));
  const st = prog.stages.find((s) => s.stage.key === stageKey);
  if (!st || !st.unlocked || !st.complete || st.closure) redirect(`/plans/${planId}/${stageKey}`);
  if (st.stage.factCheck && (await stageCheck(planId, st.stage, raw)).state !== "ok") redirect(`/plans/${planId}/${stageKey}#check`);
  await db.insert(schema.stageClosures).values({ id: newId(), planId, stageKey, closedBy: user.name, note: String(fd.get("note") ?? "").trim() });
  revalidatePath(`/plans/${planId}`, "layout");
  const idx = method.stages.findIndex((s) => s.key === stageKey);
  redirect(`/plans/${planId}/${method.stages[idx + 1]?.key ?? stageKey}`);
}

export async function reopenStage(planId: string, stageKey: string) {
  await requirePlan(planId);
  await db.delete(schema.stageClosures).where(and(eq(schema.stageClosures.planId, planId), eq(schema.stageClosures.stageKey, stageKey)));
  revalidatePath(`/plans/${planId}`, "layout");
}

// ---------- вывод этапа ----------

/** Вывод этапа: сохранить черновик или подписать. Любая правка подписанного вывода снова делает его черновиком. */
export async function saveStageSummary(planId: string, stageKey: string, _: FormState, fd: FormData): Promise<FormState> {
  const { user, method } = await requirePlan(planId);
  const { t, lang } = await i18n(REVIEW);
  if (!method.stages.some((s) => s.key === stageKey)) return { error: t("Этап не найден") };
  const { summaryFromForm, summaryGaps } = await import("@/lib/summary");
  const data = summaryFromForm(fd);
  const sign = fd.get("intent") === "sign";
  if (!data.thesis && !data.takeaway && !data.numbers.length && !data.tasks.length && !data.chart) return { error: t("Вывод пустой: напишите хотя бы главный вывод") };
  if (sign) {
    const gaps = summaryGaps(data, t);
    if (gaps.length) return { error: t("Чтобы подписать, не хватает: {list}.", { list: gaps.join(lang === "ar" ? "، " : ", ") }) };
  }
  const now = new Date();
  const signed = sign ? { status: "signed", signedBy: user.name, signedAt: now } : { status: "draft", signedBy: null, signedAt: null };
  await db
    .insert(schema.stageSummaries)
    .values({ id: newId(), planId, stageKey, data, origin: "manual", updatedBy: user.name, ...signed })
    .onConflictDoUpdate({ target: [schema.stageSummaries.planId, schema.stageSummaries.stageKey], set: { data, updatedBy: user.name, updatedAt: now, ...signed } });
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/${stageKey}${sign ? "#summary" : "/summary?saved=1"}`);
}

/** Черновик вывода от ИИ по проверенным записям этапа. Заменяет текущий черновик, подписанный вывод не трогает. */
export async function draftStageSummary(planId: string, stageKey: string) {
  const { user, plan, method } = await requirePlan(planId);
  const stage = method.stages.find((s) => s.key === stageKey);
  if (!stage) redirect(`/plans/${planId}`);
  const back = `/plans/${planId}/${stageKey}/summary`;
  const [cur] = await db.select().from(schema.stageSummaries).where(and(eq(schema.stageSummaries.planId, planId), eq(schema.stageSummaries.stageKey, stageKey)));
  if (cur?.status === "signed") redirect(back);
  await gate(user, "stage_summary");
  const { draftSummary } = await import("@/lib/ai/summary");
  let data: Awaited<ReturnType<typeof draftSummary>> = null;
  let failed = false;
  try {
    data = await draftSummary(plan, method, stage, user.id);
  } catch (e) {
    console.error("stage_summary", e instanceof Error ? e.message : e);
    failed = true;
  }
  if (failed) redirect(`${back}?ai=error`);
  if (!data) redirect(`${back}?ai=few`);
  const now = new Date();
  await db
    .insert(schema.stageSummaries)
    .values({ id: newId(), planId, stageKey, data, origin: "ai", updatedBy: user.name })
    .onConflictDoUpdate({ target: [schema.stageSummaries.planId, schema.stageSummaries.stageKey], set: { data, origin: "ai", status: "draft", signedBy: null, signedAt: null, updatedBy: user.name, updatedAt: now } });
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`${back}?ai=ok`);
}

/** Снять подпись, чтобы править вывод */
export async function unsignStageSummary(planId: string, stageKey: string) {
  await requirePlan(planId);
  await db.update(schema.stageSummaries).set({ status: "draft", signedBy: null, signedAt: null, updatedAt: new Date() }).where(and(eq(schema.stageSummaries.planId, planId), eq(schema.stageSummaries.stageKey, stageKey)));
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/${stageKey}/summary`);
}

export async function deleteStageSummary(planId: string, stageKey: string) {
  await requirePlan(planId);
  await db.delete(schema.stageSummaries).where(and(eq(schema.stageSummaries.planId, planId), eq(schema.stageSummaries.stageKey, stageKey)));
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/${stageKey}#summary`);
}

// ---------- визуальные концепции ----------

/** Контекст для вёрстки: проверенные и подписанные записи плана, сама концепция и, для бренд-борда, тренды */
async function visualBrief(plan: typeof schema.plans.$inferSelect, method: typeof ASDIC, it: typeof schema.items.$inferSelect, userId: string) {
  const { itemsBlock, planBlock } = await import("@/lib/ai/prompts");
  const { section } = findSection(method, it.sectionKey);
  const all = await db.select().from(schema.items).where(eq(schema.items.planId, plan.id));
  const approved = all.filter((x) => x.reviewStatus !== "unreviewed" && x.sectionKey !== it.sectionKey);
  const concept = section.fields
    .map((f) => {
      const v = displayValue(section, f.key, it.values[f.key]);
      return v ? `${f.label}: ${v}` : null;
    })
    .filter(Boolean)
    .join("\n");
  let trends = "";
  if (it.values.kind === "moodboard" || it.values.kind === "concept") {
    const { visualTrends } = await import("@/lib/images/trends");
    // Тренды ищутся раз в месяц на план; взятые из сохранённых или не найденные не списываются
    trends = await metered({ planId: plan.id, userId, kind: "image_trends" }, "image_trends", () => visualTrends(plan, userId), {
      chargeIf: (text, spent) => spent > 0 && text.length > 0,
    });
  }
  return [
    planBlock(plan),
    itemsBlock(method, approved),
    `<concept>\n${concept}\n</concept>`,
    trends ? `<design_trends>\n${trends.replace(/</g, "‹")}\n</design_trends>` : "<design_trends>Поиск трендов недоступен: палитру «По тренду» строй на своих знаниях и прямо скажи об этом в борде.</design_trends>",
  ].join("\n\n");
}

/** Генерация изображений по записи-концепции. Ошибку провайдера показываем на странице записи. */
export async function generateVisual(planId: string, itemId: string, fd: FormData) {
  const { user, plan, method } = await requirePlan(planId);
  const [it] = await db.select().from(schema.items).where(and(eq(schema.items.id, itemId), eq(schema.items.planId, planId)));
  if (!it || !findSection(method, it.sectionKey).section.visuals) redirect(`/plans/${planId}`);
  const { generateVisuals } = await import("@/lib/images/generate");
  const count = Math.min(4, Math.max(1, Number(fd.get("count") ?? 1) || 1));
  let q: string;
  try {
    await ensureFor(user, "image", count);
    const brief = await visualBrief(plan, method, it, user.id);
    const r = await generateVisuals({ planId, item: it, userId: user.id, count, aspect: String(fd.get("aspect") ?? ""), brief });
    q = `made=${r.made}${r.failed ? `&failed=${r.failed}` : ""}`;
  } catch (e) {
    q = `verr=${encodeURIComponent((e as Error).message.slice(0, 400))}`;
  }
  revalidatePath(`/plans/${planId}/items/${itemId}`);
  redirect(`/plans/${planId}/items/${itemId}?${q}#visuals`);
}

const VERDICTS = ["accepted", "base", "rejected", "new"] as const;

/** Решение человека по картинке. «Принять» или «Взять как основу» заодно утверждает концепцию. */
export async function setVisualVerdict(planId: string, visualId: string, verdict: string) {
  const { user } = await requirePlan(planId);
  if (!(VERDICTS as readonly string[]).includes(verdict)) return;
  const [v] = await db.select().from(schema.visuals).where(and(eq(schema.visuals.id, visualId), eq(schema.visuals.planId, planId)));
  if (!v) return;
  await db.update(schema.visuals).set({ verdict, verdictBy: verdict === "new" ? null : user.name }).where(eq(schema.visuals.id, visualId));
  if (verdict === "accepted" || verdict === "base") {
    await db
      .update(schema.items)
      .set({ reviewStatus: "approved", reviewedBy: user.name, reviewedAt: new Date() })
      .where(and(eq(schema.items.id, v.itemId), eq(schema.items.planId, planId), eq(schema.items.reviewStatus, "unreviewed")));
  }
  revalidatePath(`/plans/${planId}`, "layout");
}

/** Точечная правка визуала: Claude меняет только нужное место, результат сохраняется новой версией */
export async function editVisual(planId: string, visualId: string, fd: FormData) {
  const { user, plan, method } = await requirePlan(planId);
  const instruction = String(fd.get("instruction") ?? "").trim().slice(0, 2000);
  const [v] = await db.select().from(schema.visuals).where(and(eq(schema.visuals.id, visualId), eq(schema.visuals.planId, planId)));
  if (!v) redirect(`/plans/${planId}`);
  const [it] = await db.select().from(schema.items).where(and(eq(schema.items.id, v.itemId), eq(schema.items.planId, planId)));
  if (!it) redirect(`/plans/${planId}`);
  let q: string;
  if (!instruction) q = `verr=${encodeURIComponent("Напишите, что поправить")}`;
  else if (v.mime !== "text/html" && v.mime !== "image/svg+xml") q = `verr=${encodeURIComponent("Точечная правка работает только для визуалов, сверстанных Claude")}`;
  else {
    try {
      await ensureFor(user, "image_edit");
      const { editVisualCode } = await import("@/lib/images/providers/claude");
      const { readStored, storeFile } = await import("@/lib/sources");
      const { itemsBlock, planBlock } = await import("@/lib/ai/prompts");
      const all = await db.select().from(schema.items).where(eq(schema.items.planId, planId));
      const brief = `${planBlock(plan)}\n\n${itemsBlock(method, all.filter((x) => x.reviewStatus !== "unreviewed"))}`;
      const r = await metered({ planId, userId: user.id, kind: "image_edit" }, "image_edit", async () =>
        editVisualCode({ code: (await readStored(v.storageKey)).toString("utf8"), mime: v.mime, instruction, brief }),
      );
      const key = await storeFile(r.bytes, v.mime === "text/html" ? ".html" : ".svg");
      await db.insert(schema.visuals).values({
        id: newId(),
        planId,
        itemId: v.itemId,
        parentId: v.id,
        storageKey: key,
        mime: v.mime,
        prompt: instruction,
        aspect: v.aspect,
        provider: "claude",
        model: r.model,
        costUsd: r.costUsd.toFixed(4),
        notes: `Правка: ${instruction}. ${r.notes}`,
        meta: v.meta,
        createdBy: user.id,
      });
      q = "edited=1";
    } catch (e) {
      q = `verr=${encodeURIComponent((e as Error).message.slice(0, 400))}`;
    }
  }
  revalidatePath(`/plans/${planId}/items/${v.itemId}`);
  redirect(`/plans/${planId}/items/${v.itemId}?${q}#visuals`);
}

// ---------- контроль ----------

/** Включает Контроль: окно сверок. Доступно после закрытия этапа Strategy. */
export async function enableControl(planId: string, fd: FormData) {
  const { user } = await requirePlan(planId);
  const w = String(fd.get("window") ?? "month");
  const window = w === "week" || w === "quarter" ? w : "month";
  const start = /^\d{4}-\d{2}-\d{2}$/.test(String(fd.get("startAt") ?? "")) ? String(fd.get("startAt")) : new Date().toISOString().slice(0, 10);
  await db.update(schema.plans).set({ control: { window, startAt: start, enabledBy: user.name }, updatedAt: new Date() }).where(eq(schema.plans.id, planId));
  revalidatePath(`/plans/${planId}`, "layout");
}

export async function disableControl(planId: string) {
  await requirePlan(planId);
  await db.update(schema.plans).set({ control: null, updatedAt: new Date() }).where(eq(schema.plans.id, planId));
  revalidatePath(`/plans/${planId}`, "layout");
}

/** Факт по целям на дату сверки. Пустое поле пропускаем, повторный ввод на ту же дату заменяет факт. */
export async function saveCheckins(planId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { user } = await requirePlan(planId);
  const date = String(fd.get("periodDate") ?? "");
  const { t } = await i18n(CONTROL);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return { error: t("Укажите дату сверки") };
  const goals = await db.select().from(schema.items).where(and(eq(schema.items.planId, planId), eq(schema.items.sectionKey, "goals")));
  let saved = 0;
  for (const g of goals) {
    const raw = String(fd.get(`v_${g.id}`) ?? "");
    if (!raw.trim()) continue;
    const value = normalizeNumInput(raw);
    if (value === null || value === "") return { error: t("Факт по цели «{goal}»: нужно число", { goal: String(g.values.goal ?? "") }) };
    const note = String(fd.get(`n_${g.id}`) ?? "").trim().slice(0, 1000);
    await db
      .insert(schema.goalCheckins)
      .values({ id: newId(), planId, itemId: g.id, periodDate: date, value, note, createdBy: user.name })
      .onConflictDoUpdate({ target: [schema.goalCheckins.itemId, schema.goalCheckins.periodDate], set: { value, note, createdBy: user.name, createdAt: new Date() } });
    saved++;
  }
  if (!saved) return { error: t("Впишите факт хотя бы по одной цели") };
  revalidatePath(`/plans/${planId}`, "layout");
  return { ok: true };
}

export async function deleteCheckin(planId: string, id: string) {
  await requirePlan(planId);
  await db.delete(schema.goalCheckins).where(and(eq(schema.goalCheckins.planId, planId), eq(schema.goalCheckins.id, id)));
  revalidatePath(`/plans/${planId}`, "layout");
}

// ---------- команда ----------

/** Роли команды: есть, частично, нет; как закрыть недостающую. Видит ИИ при плане действий. */
export async function saveTeam(planId: string, fd: FormData) {
  await requirePlan(planId);
  const { ROLES } = await import("@/method/asdic");
  const custom = String(fd.get("custom") ?? "")
    .split("\n")
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 20);
  const keys = [...ROLES.map((r) => ({ key: r.value, label: r.label })), ...custom.map((label, i) => ({ key: `custom_${i}`, label }))];
  const team = keys
    .map(({ key, label }) => {
      const st = String(fd.get(`s_${key}`) ?? "");
      if (st !== "have" && st !== "partial" && st !== "missing") return null;
      return { key, label, status: st as "have" | "partial" | "missing", name: String(fd.get(`n_${key}`) ?? "").trim().slice(0, 120) || undefined, cover: String(fd.get(`c_${key}`) ?? "") || undefined };
    })
    .filter((x): x is NonNullable<typeof x> => !!x);
  await db.update(schema.plans).set({ team, updatedAt: new Date() }).where(eq(schema.plans.id, planId));
  revalidatePath(`/plans/${planId}`, "layout");
}

// ---------- противоречия ----------

export async function startConsistency(planId: string) {
  const { user, plan, method } = await requirePlan(planId);
  await gate(user, "critique");
  const { runConsistency } = await import("@/lib/ai/ops");
  const opId = await runConsistency({ plan, method, userId: user.id });
  redirect(`/plans/${planId}/check?op=${opId}`);
}

async function updateConflict(planId: string, opId: string, conflictId: string, patch: Partial<import("@/lib/ai/ops").Conflict>) {
  const [op] = await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, opId), eq(schema.aiOps.planId, planId), eq(schema.aiOps.kind, "consistency")));
  if (!op) return null;
  const r = op.result as import("@/lib/ai/ops").ConsistencyResult;
  const c = r.conflicts.find((x) => x.id === conflictId);
  if (!c) return null;
  Object.assign(c, patch);
  // Исправление по самой проверке не делает её устаревшей: обновляем версии затронутых записей
  if (r.snapshot) {
    const ids = [c.a.itemId, c.b.itemId, c.fix?.itemId].filter((x): x is string => !!x && x !== "plan" && x in r.snapshot!);
    if (ids.length) {
      const rows = await db.select({ id: schema.items.id, updatedAt: schema.items.updatedAt }).from(schema.items).where(inArray(schema.items.id, ids));
      rows.forEach((x) => (r.snapshot![x.id] = x.updatedAt.toISOString()));
    }
  }
  await db.update(schema.aiOps).set({ result: r, updatedAt: new Date() }).where(eq(schema.aiOps.id, op.id));
  return c;
}

async function conflictOf(planId: string, opId: string, conflictId: string) {
  const [op] = await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, opId), eq(schema.aiOps.planId, planId), eq(schema.aiOps.kind, "consistency")));
  return (op?.result as import("@/lib/ai/ops").ConsistencyResult | undefined)?.conflicts.find((x) => x.id === conflictId) ?? null;
}

/** Серьёзный (красный) вопрос нельзя закрыть одной кнопкой: только решением с подписью */
async function redGuard(planId: string, opId: string, conflictId: string) {
  const c = await conflictOf(planId, opId, conflictId);
  if (c?.severity === "high") redirect(`/plans/${planId}/decide/${opId}/${conflictId}`);
}

/** Исправить автоматически: человек подтвердил предложенное значение. Зависимые цифры (расчёт цели) пересчитываются. */
export async function fixConflict(planId: string, opId: string, conflictId: string, fd: FormData) {
  const { user, plan, method } = await requirePlan(planId);
  if (fd.get("signed") !== "1") await redGuard(planId, opId, conflictId);
  const [op] = await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, opId), eq(schema.aiOps.planId, planId)));
  const c = (op?.result as import("@/lib/ai/ops").ConsistencyResult | undefined)?.conflicts.find((x) => x.id === conflictId);
  if (!c?.fix) return;
  const [it] = await db.select().from(schema.items).where(and(eq(schema.items.id, c.fix.itemId), eq(schema.items.planId, planId)));
  if (!it) return;
  const proposed = String(fd.get("value") ?? c.fix.proposed).trim() || c.fix.proposed;
  const { section } = findSection(method, it.sectionKey);
  const values = deriveValues(it.sectionKey, { ...it.values, [c.fix.field]: section.fields.find((f) => f.key === c.fix!.field)?.type === "number" ? (normalizeNumInput(proposed) ?? proposed) : proposed }, await planItemsFor(planId), langOfPlan(plan));
  const now = new Date();
  await db
    .update(schema.items)
    .set({ values, updatedBy: user.id, updatedAt: now, reviewedBy: user.name, reviewedAt: now, reviewStatus: section.mode === "red" ? "signed" : "approved" })
    .where(eq(schema.items.id, it.id));
  await db.insert(schema.itemRevisions).values({ id: newId(), itemId: it.id, values, actor: user.id, savedBy: user.name, note: `Исправлено противоречие: ${c.title}` });
  await updateConflict(planId, opId, conflictId, { status: "fixed", note: `Исправлено: ${section.fields.find((f) => f.key === c.fix!.field)?.label} = ${proposed}` });
  revalidatePath(`/plans/${planId}`, "layout");
  if (fd.get("signed") === "1") return;
  redirect(`/plans/${planId}/check?op=${opId}`);
}

/** Оставить как есть: человек записывает причину */
export async function keepConflict(planId: string, opId: string, conflictId: string, fd: FormData) {
  const { user } = await requirePlan(planId);
  await redGuard(planId, opId, conflictId);
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 500);
  await updateConflict(planId, opId, conflictId, { status: "kept", note: `${user.name}: ${reason || "оставлено без пояснения"}` });
  revalidatePath(`/plans/${planId}/check`);
}

export async function markConflictFixed(planId: string, opId: string, conflictId: string) {
  const { user } = await requirePlan(planId);
  await redGuard(planId, opId, conflictId);
  await updateConflict(planId, opId, conflictId, { status: "fixed", note: `Исправлено вручную, ${user.name}` });
  revalidatePath(`/plans/${planId}/check`);
}

// ---------- глубина стратегии ----------

/** Стандарт или Глубокая. Записи глубоких уровней не удаляются: при возврате на Глубокую они снова видны. */
export async function setDepth(planId: string, fd: FormData) {
  await requirePlan(planId);
  const depth = fd.get("depth") === "deep" ? "deep" : "standard";
  await db.update(schema.plans).set({ depth, updatedAt: new Date() }).where(eq(schema.plans.id, planId));
  revalidatePath(`/plans/${planId}`, "layout");
}

// ---------- проверка фактов этапа и красные вопросы ----------

/** Проверка цитат на страницах после ответа пользователю: страница не ждёт чужих сайтов */
function pageCheckLater(itemIds: string[]) {
  if (!itemIds.length) return;
  after(async () => {
    try {
      const { checkCitationsOnPages } = await import("@/lib/pagecheck");
      await checkCitationsOnPages({ itemIds });
    } catch (e) {
      console.error("pagecheck", e instanceof Error ? e.message : e);
    }
  });
}

/** Перепроверить все цитаты плана на страницах источников (например, через неделю: страницы меняются) */
export async function recheckPages(planId: string, stageKey: string) {
  await requirePlan(planId);
  const { checkCitationsOnPages } = await import("@/lib/pagecheck");
  const r = await checkCitationsOnPages({ planId, recheck: true });
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/${stageKey}?pages=${r.found}-${r.not_found}-${r.unreachable}#check`);
}

/** Проверка фактов и противоречий этапа перед итогом */
export async function startStageCheck(planId: string, stageKey: string) {
  const { user, plan, method } = await requirePlan(planId);
  if (!method.stages.some((s) => s.key === stageKey)) redirect(`/plans/${planId}`);
  await gate(user, "critique");
  // Цитаты, которые ещё не сверяли со страницами, сверяем до проверки: ИИ увидит результат
  try {
    const { checkCitationsOnPages } = await import("@/lib/pagecheck");
    await checkCitationsOnPages({ planId });
  } catch {}
  const { runConsistency } = await import("@/lib/ai/ops");
  const opId = await runConsistency({ plan, method, userId: user.id, stageKey });
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/check?op=${opId}`);
}

/** Отклонить проверку записи с причиной. Причина видна в записи и в документе этапа. */
export async function dismissCheck(planId: string, itemId: string, key: string, fd: FormData) {
  const { user } = await requirePlan(planId);
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 500);
  const [it] = await db.select().from(schema.items).where(and(eq(schema.items.id, itemId), eq(schema.items.planId, planId)));
  if (!it || key === "unreviewed") return;
  if (reason.length < 5) redirect(`/plans/${planId}/items/${itemId}?err=reason#checks`);
  await db
    .update(schema.items)
    .set({ dismissed: { ...(it.dismissed ?? {}), [key]: { reason, by: user.name, at: new Date().toISOString() } } })
    .where(eq(schema.items.id, itemId));
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/items/${itemId}#checks`);
}

export async function undismissCheck(planId: string, itemId: string, key: string) {
  await requirePlan(planId);
  const [it] = await db.select().from(schema.items).where(and(eq(schema.items.id, itemId), eq(schema.items.planId, planId)));
  if (!it) return;
  const next = { ...(it.dismissed ?? {}) };
  delete next[key];
  await db.update(schema.items).set({ dismissed: next }).where(eq(schema.items.id, itemId));
  revalidatePath(`/plans/${planId}`, "layout");
}

/**
 * Решение по красному вопросу проверки. Человек выбирает исход, пишет причину и подписывает своим именем.
 * fix — применить предложенное исправление; fixed — исправил сам; accept — оставить и принять риск.
 */
export async function signConflict(planId: string, opId: string, conflictId: string, _: FormState, fd: FormData): Promise<FormState> {
  const { user } = await requirePlan(planId);
  const c = await conflictOf(planId, opId, conflictId);
  const { t } = await i18n(AISTEP);
  if (!c) return { error: t("Вопрос не найден: возможно, проверку запустили заново") };
  if (c.status !== "open") return { error: t("Этот вопрос уже решён") };
  const decision = String(fd.get("decision") ?? "");
  const reason = String(fd.get("reason") ?? "").trim().slice(0, 1000);
  const sign = String(fd.get("signature") ?? "").trim();
  if (!["fix", "fixed", "accept"].includes(decision)) return { error: t("Выберите решение") };
  if (decision === "fix" && !c.fix) return { error: t("У этого вопроса нет готового исправления") };
  if (reason.length < 10) return { error: t("Объясните решение хотя бы одним предложением: к нему вернутся при Контроле") };
  if (sign.toLocaleLowerCase("ru") !== user.name.trim().toLocaleLowerCase("ru")) return { error: t("Для подписи введите своё имя так, как оно указано в профиле: {name}", { name: user.name }) };
  if (fd.get("confirm") !== "on") return { error: t("Подтвердите, что понимаете последствия решения") };
  if (decision === "fix") {
    const f = new FormData();
    f.set("value", String(fd.get("value") ?? c.fix!.proposed));
    f.set("signed", "1");
    await fixConflict(planId, opId, conflictId, f);
  }
  const LABEL = { fix: "Применено исправление", fixed: "Исправлено вручную", accept: "Оставлено как есть, риск принят" } as const;
  const label = LABEL[decision as keyof typeof LABEL];
  await updateConflict(planId, opId, conflictId, {
    status: decision === "accept" ? "kept" : "fixed",
    note: `${label}. ${reason}`,
    signed: { by: user.name, at: new Date().toISOString(), decision: label, reason },
  });
  revalidatePath(`/plans/${planId}`, "layout");
  redirect(`/plans/${planId}/check?op=${opId}&signed=1`);
}
