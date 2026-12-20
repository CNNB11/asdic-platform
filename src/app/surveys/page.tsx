import type { Metadata } from "next";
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
import { PLATFORM_NAME } from "@/lib/platform";

export const metadata: Metadata = { title: `Анкеты · ${PLATFORM_NAME}` };

const STATUS: Record<string, string> = { draft: "черновик", live: "идёт сбор", closed: "закрыта" };

/** Анкеты: отдельный инструмент, план ASDIC не нужен */
export default async function SurveysPage() {
  const user = await requireUser();
  const list = await db
    .select({
      id: schema.surveys.id,
      title: schema.surveys.title,
      client: schema.surveys.client,
      kind: schema.surveys.kind,
      status: schema.surveys.status,
      updatedAt: schema.surveys.updatedAt,
      // Имя таблицы пишем явно: внутри подзапроса голый "id" относился бы к ответам, и счёт всегда был бы нулём
      done: sql<number>`(select count(*) from survey_responses r where r.survey_id = "surveys"."id" and r.status = 'completed')`.mapWith(Number),
      invited: sql<number>`(select count(*) from survey_recipients p where p.survey_id = "surveys"."id")`.mapWith(Number),
    })
    .from(schema.surveys)
    .where(eq(schema.surveys.ownerId, user.id))
    .orderBy(desc(schema.surveys.updatedAt));
  const can = await canCreateSurvey(user);
  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <b>Анкеты</b>
          <span className="mut num">{list.length}</span>
        </div>
      </TopBar>
      <main className="page grid grid-cols-1 gap-8">
        <section className="grid grid-cols-1 gap-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1>Анкеты</h1>
              <p className="prose-w mt-2">Вопросы собираются по методу ASDIC™, участники отвечают по ссылке без регистрации. Здесь сводка, графики и тёплые контакты; ответы можно перенести в план.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href="#templates" className="btn btn-sm">
                Из шаблона
              </a>
              <a href="#new" className="btn btn-primary btn-sm">
                Новая анкета
              </a>
            </div>
          </div>
          {list.length === 0 ? (
            <div className="empty">
              <b className="text-head">Анкет пока нет</b>
              <span>Соберите первую по трём вводным или возьмите шаблон ниже.</span>
              <Link href="/demo/anketa" className="link">
                Посмотреть пример с готовыми результатами
              </Link>
            </div>
          ) : (
            <div className="card tb-wrap" style={{ padding: "6px 14px" }}>
              <table className="tb tb-stack">
                <thead>
                  <tr>
                    <th>Анкета</th>
                    <th>Состояние</th>
                    <th className="n">Ответы</th>
                    <th className="n">Изменена</th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((s) => (
                    <tr key={s.id}>
                      <td>
                        <Link href={s.status === "draft" ? `/surveys/${s.id}` : `/surveys/${s.id}/results`} className="text-head hover:underline">
                          {s.title}
                        </Link>
                        <div className="mut text-[13.5px]">{[s.kind === "brief" ? "Бриф заказчика" : "Опрос покупателей", s.client.slice(0, 60)].filter(Boolean).join(" · ")}</div>
                      </td>
                      <td>
                        <span className={`chip ${s.status === "live" ? "chip-ok" : ""}`}>{STATUS[s.status]}</span>
                      </td>
                      <td className={`n ${s.done ? "" : "mut"}`} data-l="Ответы">{s.status === "draft" ? "не отправлена" : s.invited ? `${s.done} из ${s.invited}` : s.done}</td>
                      <td className="n mut">{fmtDate(s.updatedAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
        <section className="grid grid-cols-1 gap-4" id="new">
          <h2>Новая анкета</h2>
          {can ? (
            <NewSurveyForm action={createSurvey} cost={fmtCredits(estimate("survey_build"))} />
          ) : (
            <p className="banner">
              <span>
                На тарифе «{tierOf(user.tier).name}» анкет может быть не больше {tierOf(user.tier).maxSurveys}. Удалите старую или смените тариф.
              </span>
              <Link href="/billing" className="btn btn-sm">
                Тарифы
              </Link>
            </p>
          )}
        </section>
      </main>
    </>
  );
}
