import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { Dashboard } from "@/components/survey/Dashboard";
import { loadRecipients, loadResponses } from "@/lib/surveys/data";
import { parseFilters } from "@/lib/surveys/stats";
import { Asdic } from "@/components/ui";

export const metadata: Metadata = { title: "Результаты опроса", robots: { index: false } };

/** Кабинет для заказчика по ссылке: только чтение, без личных данных и контактов участников */
export default async function ClientView({ params, searchParams }: PageProps<"/r/[shareToken]">) {
  const { shareToken } = await params;
  const sp = await searchParams;
  const [s] = await db.select().from(schema.surveys).where(eq(schema.surveys.shareToken, shareToken));
  if (!s) notFound();
  const [rs, recips] = await Promise.all([loadResponses(s.id), loadRecipients(s.id)]);
  return (
    <main className="mx-auto grid max-w-5xl gap-6 px-4 py-10 md:px-6">
      <div>
        <p className="cap">Результаты опроса · обновляются по мере ответов</p>
        <h1 className="mt-2 text-[32px] leading-10">{s.title}</h1>
        <p className="mt-2">{s.purpose}</p>
      </div>
      <Dashboard survey={s} rs={rs} recips={recips} filters={parseFilters(sp.f)} cmp={typeof sp.cmp === "string" ? sp.cmp : undefined} href={`/r/${shareToken}`} mode="client" />
      <p className="cap">
        Подготовлено по методике <Asdic />. Отдельные ответы и личные данные участников не показываются.
      </p>
    </main>
  );
}
