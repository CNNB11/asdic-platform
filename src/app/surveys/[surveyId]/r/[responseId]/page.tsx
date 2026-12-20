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
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] lg:items-start">
      <section className="card card-p grid grid-cols-1 gap-4">
        <Link href={`/surveys/${surveyId}/results#contacts`} className="link w-fit text-[14px]">
          Все контакты
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip chip-ok">
            {HEAT_LABEL[h.heat]} <span className="num dim">{h.points}</span>
          </span>
          {callReady(survey.questions, r.answers) && <span className="chip">готов к звонку</span>}
          <span className="text-[13.5px]">
            {r.status === "completed" ? `закончил ${fmtDate(r.completedAt)}` : `не закончил, начал ${fmtDate(r.startedAt)}`}
          </span>
        </div>
        <h2>{c.name || c.company || recip?.name || "Участник без имени"}</h2>
        <div className="text-[14.5px]">{[c.company || recip?.company, c.email || recip?.email, c.phone].filter(Boolean).join(" · ")}</div>
        <div>
          <div className="lbl">Почему {HEAT_LABEL[h.heat].toLowerCase()}</div>
          {h.reasons.length ? (
            <ul className="lvs" style={{ marginBottom: 0 }}>
              {h.reasons.map((x, i) => (
                <li key={i}>
                  <span className="min-w-0">{x.text}</span>
                  <em className="num">+{x.points}</em>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-[14.5px]">Ни один ответ не дал баллов.</p>
          )}
        </div>
        <form action={setContact.bind(null, surveyId, responseId)} className="grid grid-cols-1 gap-3 border-t border-line pt-4">
          <label className="grid gap-1.5">
            <span className="lbl">Работа с контактом</span>
            <select name="status" defaultValue={r.contactStatus} className="field">
              <option value="new">Новый</option>
              <option value="in_work">В работе</option>
              <option value="done">Готово</option>
              <option value="skip">Не звонить</option>
            </select>
          </label>
          <label className="grid gap-1.5">
            <span className="lbl">Заметка</span>
            <input name="note" defaultValue={r.note} className="field" />
          </label>
          <Submit className="btn w-fit">Сохранить</Submit>
        </form>
        <form action={deleteResponse.bind(null, surveyId, responseId)} className="border-t border-line pt-4">
          <button className="btn btn-ghost btn-sm">Удалить эту анкету из ответов</button>
        </form>
      </section>
      <section className="card card-p grid grid-cols-1 gap-4">
        <h3>Ответы</h3>
        <dl className="grid grid-cols-1 gap-4">
          {responseLines(survey.questions, r.answers).map(({ q, text }) => (
            <div key={q.id}>
              <dt className="text-[14px]">{q.text}</dt>
              <dd className={`mt-0.5 whitespace-pre-wrap ${text ? "text-head" : "dim"}`}>{text || "нет ответа"}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
