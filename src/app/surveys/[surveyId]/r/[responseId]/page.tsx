import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { db, schema } from "@/db";
import { requireSurvey } from "@/lib/surveys/data";
import { deleteResponse, setContact } from "@/app/surveys/actions";
import { HEAT_LABEL, callReady, contactOf, heatOf } from "@/lib/surveys/logic";
import { responseLines } from "@/lib/surveys/ai";
import { fmtDate } from "@/components/ui";
import { Submit } from "@/components/Submit";

/** Карточка участника: все ответы, горячесть с причинами, статус контакта и заметка */
export default async function ResponseCard({ params }: PageProps<"/surveys/[surveyId]/r/[responseId]">) {
  const { surveyId, responseId } = await params;
  const { survey } = await requireSurvey(surveyId);
  const [r] = await db.select().from(schema.surveyResponses).where(and(eq(schema.surveyResponses.id, responseId), eq(schema.surveyResponses.surveyId, surveyId)));
  if (!r) notFound();
  const h = heatOf(survey.questions, r.answers, survey.scoring);
  const c = contactOf(survey.questions, r.answers);
  const [recip] = r.recipientId ? await db.select().from(schema.surveyRecipients).where(eq(schema.surveyRecipients.id, r.recipientId)) : [];
  return (
    <div className="grid gap-5">
      <Link href={`/surveys/${surveyId}/results#contacts`} className="cap hover:text-head">
        ← Результаты
      </Link>
      <section className="card grid gap-3 p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="chip text-head">
            {HEAT_LABEL[h.heat]} · {h.points} б.
          </span>
          {callReady(survey.questions, r.answers) && <span className="chip">готов к звонку</span>}
          <span className="cap">
            {r.status === "completed" ? `закончил ${fmtDate(r.completedAt)}` : `не закончил, начал ${fmtDate(r.startedAt)}`}
          </span>
        </div>
        <h2>{c.name || c.company || recip?.name || "Участник без имени"}</h2>
        <div className="cap">{[c.company || recip?.company, c.email || recip?.email, c.phone].filter(Boolean).join(" · ")}</div>
        <div>
          <div className="cap">Почему {HEAT_LABEL[h.heat].toLowerCase()}</div>
          {h.reasons.length ? (
            <ul className="mt-1 grid gap-0.5 text-sm">
              {h.reasons.map((x, i) => (
                <li key={i}>
                  +{x.points} · {x.text}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">Ни один ответ не дал баллов.</p>
          )}
        </div>
        <form action={setContact.bind(null, surveyId, responseId)} className="grid gap-3 border-t border-line pt-3 md:grid-cols-[180px_1fr_auto] md:items-end">
          <label className="grid gap-1.5">
            <span className="cap">Статус контакта</span>
            <select name="status" defaultValue={r.contactStatus} className="field">
              <option value="new">Новый</option>
              <option value="in_work">В работе</option>
              <option value="done">Готово</option>
              <option value="skip">Не звонить</option>
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="cap">Заметка</span>
            <input name="note" defaultValue={r.note} className="field" />
          </label>
          <Submit className="btn">Сохранить</Submit>
        </form>
      </section>
      <section className="card grid gap-3 p-5">
        <h3>Ответы</h3>
        <dl className="grid gap-3">
          {responseLines(survey.questions, r.answers).map(({ q, text }) => (
            <div key={q.id}>
              <dt className="cap">{q.text}</dt>
              <dd className="whitespace-pre-wrap text-head">{text || "—"}</dd>
            </div>
          ))}
        </dl>
      </section>
      <form action={deleteResponse.bind(null, surveyId, responseId)}>
        <button className="cap text-red-text hover:underline">Удалить эту анкету из результатов</button>
      </form>
    </div>
  );
}
