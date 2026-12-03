import Link from "next/link";
import { desc, eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { createSurvey } from "@/app/surveys/actions";
import { TopBar } from "@/components/TopBar";
import { NewSurveyForm } from "@/components/survey/Forms";
import { fmtDate } from "@/components/ui";
import { canCreateSurvey } from "@/lib/surveys/data";
import { estimate, fmtCredits, tierOf } from "@/lib/billing/tiers";

const STATUS: Record<string, string> = { draft: "черновик", live: "принимает ответы", closed: "закрыта" };

/** Анкеты: отдельный инструмент, план ASDIC не нужен */
export default async function SurveysPage() {
  const user = await requireUser();
  const list = await db
    .select({
      id: schema.surveys.id,
      title: schema.surveys.title,
      status: schema.surveys.status,
      updatedAt: schema.surveys.updatedAt,
      done: sql<number>`(select count(*) from survey_responses r where r.survey_id = ${schema.surveys.id} and r.status = 'completed')`.mapWith(Number),
    })
    .from(schema.surveys)
    .where(eq(schema.surveys.ownerId, user.id))
    .orderBy(desc(schema.surveys.updatedAt));
  const can = await canCreateSurvey(user);
  return (
    <>
      <TopBar userName={user.name} />
      <main className="mx-auto grid max-w-5xl gap-10 px-4 py-10 md:px-6">
        <section>
          <h1>Анкеты</h1>
          <p className="prose-w mt-2">
            Сбор реальных данных без рекламы и внешних форм: ИИ собирает вопросы по методикам ASDIC, участники отвечают по ссылке, а здесь живая сводка, графики, тёплые контакты и выгрузка в PDF и Excel. План для анкеты не нужен; результаты можно перенести в него позже.
          </p>
          <div className="mt-6 grid gap-3">
            {list.length === 0 && <p>Анкет пока нет. Создайте первую ниже.</p>}
            {list.map((s) => (
              <Link key={s.id} href={`/surveys/${s.id}/results`} className="card flex flex-wrap items-center justify-between gap-4 p-4 hover:border-[#444]">
                <div>
                  <div className="text-head">{s.title}</div>
                  <div className="cap">
                    {STATUS[s.status]} · ответов {s.done}
                  </div>
                </div>
                <span className="cap">{fmtDate(s.updatedAt)}</span>
              </Link>
            ))}
          </div>
        </section>
        <section className="grid gap-4">
          <h2>Новая анкета</h2>
          {can ? (
            <NewSurveyForm action={createSurvey} cost={fmtCredits(estimate("survey_build"))} />
          ) : (
            <p className="card p-5">
              На тарифе {tierOf(user.tier).name} можно {tierOf(user.tier).maxSurveys} анкет(ы). <Link href="/billing" className="link">Тарифы</Link>
            </p>
          )}
        </section>
      </main>
    </>
  );
}
