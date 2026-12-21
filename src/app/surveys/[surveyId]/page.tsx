import { requireSurvey } from "@/lib/surveys/data";
import { deleteSurvey, rotateShare, saveSurvey } from "@/app/surveys/actions";
import { SurveyEditor } from "@/components/survey/SurveyEditor";
import { CopyLink } from "@/components/survey/CopyLink";
import { appUrl } from "@/lib/surveys/mail";
import { ASDIC } from "@/method/asdic";
import { i18n } from "@/i18n/server";
import { makeT } from "@/i18n/core";
import { SURVEYS } from "@/i18n/dict/surveys";
import { METHOD } from "@/i18n/dict/method";

export default async function SurveyEditPage({ params, searchParams }: PageProps<"/surveys/[surveyId]">) {
  const { surveyId } = await params;
  const sp = await searchParams;
  const { survey } = await requireSurvey(surveyId);
  const { t, lang } = await i18n(SURVEYS);
  const tm = makeT(lang, METHOD);
  const base = await appUrl();
  const levels = ASDIC.stages.flatMap((st) => st.sections.map((s) => ({ key: s.key, label: `${tm(st.titleRu ?? st.title)} · ${tm(s.title)}` })));
  return (
    <div className="grid grid-cols-1 gap-6">
      {sp.err === "empty" && <p className="note-err">{t("Добавьте хотя бы один вопрос, чтобы запустить анкету.")}</p>}
      <section className="card card-p grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="grid grid-cols-1 content-start gap-1.5">
          <span className="lbl">{t("Ссылка для участников")}</span>
          <span className="text-[14px]">{survey.status === "live" ? t("Отправьте в мессенджер или через вкладку «Отправка».") : t("Начнёт принимать ответы после запуска сбора.")}</span>
          <CopyLink url={`${base}/s/${survey.token}`} />
        </div>
        <div className="grid grid-cols-1 content-start gap-1.5">
          <span className="lbl">{t("Ссылка для заказчика")}</span>
          <span className="text-[14px]">{t("Результаты только для чтения, без личных данных участников.")}</span>
          <div className="flex flex-wrap items-center gap-2">
            <CopyLink url={`${base}/r/${survey.shareToken}`} />
            <form action={rotateShare.bind(null, surveyId)}>
              <button className="btn btn-ghost btn-sm">{t("Сменить ссылку")}</button>
            </form>
          </div>
        </div>
      </section>
      <SurveyEditor action={saveSurvey.bind(null, surveyId)} title={survey.title} intro={survey.intro} thanks={survey.thanks} questions={survey.questions} scoring={survey.scoring} levels={levels} />
      <details className="card card-p">
        <summary className="cursor-pointer text-head">{t("Вводные анкеты")}</summary>
        <dl className="mt-4 grid grid-cols-1 gap-4 text-[14.5px]">
          <div>
            <dt className="lbl">{t("Кто клиент и ниша")}</dt>
            <dd dir="auto">{survey.client}</dd>
          </div>
          <div>
            <dt className="lbl">{t("Зачем опрос")}</dt>
            <dd dir="auto">{survey.purpose}</dd>
          </div>
          <div>
            <dt className="lbl">{t("Кому адресован")}</dt>
            <dd dir="auto">{survey.audience}</dd>
          </div>
          {survey.extra && (
            <div>
              <dt className="lbl">{t("Дополнительно")}</dt>
              <dd dir="auto">{survey.extra}</dd>
            </div>
          )}
        </dl>
        <form action={deleteSurvey.bind(null, surveyId)} className="mt-5">
          <button className="btn btn-ghost btn-sm">{t("Удалить анкету вместе с ответами")}</button>
        </form>
      </details>
    </div>
  );
}
