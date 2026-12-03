import "server-only";
import { and, asc, count, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { currentUser } from "@/lib/auth";
import { isAdminEmail } from "@/lib/billing/credits";
import { tierOf } from "@/lib/billing/tiers";
import type { Resp } from "./stats";

export type Survey = typeof schema.surveys.$inferSelect;

/** Анкета, только если она принадлежит текущему пользователю */
export async function requireSurvey(id: string) {
  const user = await requireUser();
  const [survey] = await db.select().from(schema.surveys).where(and(eq(schema.surveys.id, id), eq(schema.surveys.ownerId, user.id)));
  if (!survey) notFound();
  return { user, survey };
}

/** Для API-маршрутов: без редиректа на вход */
export async function surveyForRoute(id: string) {
  const user = await currentUser();
  if (!user) return null;
  const [survey] = await db.select().from(schema.surveys).where(and(eq(schema.surveys.id, id), eq(schema.surveys.ownerId, user.id)));
  return survey ?? null;
}

export async function loadResponses(surveyId: string): Promise<Resp[]> {
  return db.select().from(schema.surveyResponses).where(eq(schema.surveyResponses.surveyId, surveyId)).orderBy(asc(schema.surveyResponses.startedAt));
}

export async function loadRecipients(surveyId: string) {
  return db.select().from(schema.surveyRecipients).where(eq(schema.surveyRecipients.surveyId, surveyId)).orderBy(asc(schema.surveyRecipients.createdAt));
}

/** Можно ли создать ещё одну анкету на текущем тарифе */
export async function canCreateSurvey(user: { id: string; email: string; tier: string }) {
  if (isAdminEmail(user.email)) return true;
  const max = tierOf(user.tier).maxSurveys;
  if (max == null) return true;
  const [{ n }] = await db.select({ n: count() }).from(schema.surveys).where(eq(schema.surveys.ownerId, user.id));
  return n < max;
}
