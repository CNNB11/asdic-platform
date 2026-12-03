import { requireSurvey } from "@/lib/surveys/data";
import { deleteSurvey, rotateShare, saveSurvey } from "@/app/surveys/actions";
import { SurveyEditor } from "@/components/survey/SurveyEditor";
import { CopyLink } from "@/components/survey/CopyLink";
import { appUrl } from "@/lib/surveys/mail";
import { ASDIC } from "@/method/asdic";

export default async function SurveyEditPage({ params, searchParams }: PageProps<"/surveys/[surveyId]">) {
  const { surveyId } = await params;
  const sp = await searchParams;
  const { survey } = await requireSurvey(surveyId);
  const base = await appUrl();
  const levels = ASDIC.stages.flatMap((st) => st.sections.map((s) => ({ key: s.key, label: `${st.title} → ${s.title}` })));
  return (
    <div className="grid gap-6">
      {sp.err === "empty" && <p className="rounded-lg border border-red/50 bg-red/10 px-3 py-2 text-sm text-head">Добавьте хотя бы один вопрос, чтобы запустить анкету.</p>}
      <section className="card grid gap-4 p-5">
        <div className="grid gap-1.5">
          <span className="text-head">Ссылка для участников</span>
          <span className="cap">{survey.status === "live" ? "Отправьте в мессенджер или через вкладку «Рассылка»." : "Начнёт принимать ответы после запуска."}</span>
          <CopyLink url={`${base}/s/${survey.token}`} />
        </div>
        <div className="grid gap-1.5">
          <span className="text-head">Ссылка для заказчика</span>
          <span className="cap">Кабинет результатов только для чтения, без личных данных участников.</span>
          <div className="flex flex-wrap items-center gap-2">
            <CopyLink url={`${base}/r/${survey.shareToken}`} />
            <form action={rotateShare.bind(null, surveyId)}>
              <button className="cap hover:text-head">Сменить ссылку</button>
            </form>
          </div>
        </div>
      </section>
      <SurveyEditor action={saveSurvey.bind(null, surveyId)} title={survey.title} intro={survey.intro} thanks={survey.thanks} questions={survey.questions} scoring={survey.scoring} levels={levels} />
      <details className="card p-5">
        <summary className="cursor-pointer text-head">Вводные анкеты</summary>
        <dl className="mt-3 grid gap-3 text-sm">
          <div>
            <dt className="cap">Кто клиент и ниша</dt>
            <dd>{survey.client}</dd>
          </div>
          <div>
            <dt className="cap">Зачем опрос</dt>
            <dd>{survey.purpose}</dd>
          </div>
          <div>
            <dt className="cap">Кому адресован</dt>
            <dd>{survey.audience}</dd>
          </div>
          {survey.extra && (
            <div>
              <dt className="cap">Дополнительно</dt>
              <dd>{survey.extra}</dd>
            </div>
          )}
        </dl>
        <form action={deleteSurvey.bind(null, surveyId)} className="mt-5">
          <button className="cap text-red hover:underline">Удалить анкету вместе с ответами</button>
        </form>
      </details>
    </div>
  );
}
