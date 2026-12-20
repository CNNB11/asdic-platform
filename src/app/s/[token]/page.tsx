import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { SurveyRunner } from "@/components/survey/SurveyRunner";

export const metadata: Metadata = { title: "Анкета", robots: { index: false } };

/** Анкета для участника: открыта без входа по ссылке */
export default async function SurveyPublic({ params, searchParams }: PageProps<"/s/[token]">) {
  const { token } = await params;
  const sp = await searchParams;
  const [s] = await db.select().from(schema.surveys).where(eq(schema.surveys.token, token));
  if (!s) notFound();
  const preview = sp.preview === "1";
  const r = typeof sp.r === "string" ? sp.r.slice(0, 40) : undefined;
  if (!preview) {
    await db.update(schema.surveys).set({ views: sql`${schema.surveys.views} + 1` }).where(eq(schema.surveys.id, s.id));
    if (r) {
      await db
        .update(schema.surveyRecipients)
        .set({
          openedAt: sql`coalesce(${schema.surveyRecipients.openedAt}, now())`,
          status: sql`case when ${schema.surveyRecipients.status} = 'sent' then 'opened' else ${schema.surveyRecipients.status} end`,
        })
        .where(eq(schema.surveyRecipients.token, r));
    }
  }
  return (
    <div className="flex min-h-[100dvh] flex-col">
      {preview && <div className="lbl border-b border-line px-4 py-2 text-center">Предпросмотр: ответы не сохраняются</div>}
      <SurveyRunner token={token} r={r} title={s.title} from={s.mail?.fromName} intro={s.intro} thanks={s.thanks} questions={s.questions} live={s.status === "live"} preview={preview} />
    </div>
  );
}
