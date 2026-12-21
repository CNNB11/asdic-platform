import Link from "next/link";
import { and, count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { TopBar } from "@/components/TopBar";
import { requireSurvey } from "@/lib/surveys/data";
import { setSurveyStatus } from "@/app/surveys/actions";
import { SurveyTabs } from "@/components/survey/SurveyTabs";
import { i18n } from "@/i18n/server";
import { SURVEYS } from "@/i18n/dict/surveys";

const STATUS: Record<string, string> = { draft: "Черновик", live: "Идёт сбор", closed: "Закрыта" };

export default async function SurveyLayout({ children, params }: LayoutProps<"/surveys/[surveyId]">) {
  const { surveyId } = await params;
  const { user, survey } = await requireSurvey(surveyId);
  const { t } = await i18n(SURVEYS);
  const base = `/surveys/${surveyId}`;
  const [[{ done }], [{ sent }]] = await Promise.all([
    db.select({ done: count() }).from(schema.surveyResponses).where(and(eq(schema.surveyResponses.surveyId, surveyId), eq(schema.surveyResponses.status, "completed"))),
    db.select({ sent: count() }).from(schema.surveyRecipients).where(eq(schema.surveyRecipients.surveyId, surveyId)),
  ]);
  const asked = survey.questions.filter((q) => q.type !== "info").length;
  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <Link href="/surveys">{t("Анкеты")}</Link>
          <span className="dim">/</span>
          <b className="truncate" dir="auto">{survey.title}</b>
        </div>
      </TopBar>
      <div className="page grid grid-cols-1 gap-6">
        <header className="grid grid-cols-1 gap-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="cap flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className={`chip ${survey.status === "live" ? "chip-ok" : ""}`}>
                  {t(STATUS[survey.status])}
                </span>
                <span>
                  {survey.kind === "brief" ? t("Бриф заказчика") : t("Опрос покупателей")} · {t("вопросов {n}", { n: asked })}
                </span>
              </div>
              <h1 className="mt-3 text-[28px] leading-[1.15] md:text-[34px]" dir="auto">{survey.title}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a href={`/s/${survey.token}?preview=1`} target="_blank" className="btn btn-sm">
                {t("Посмотреть как участник")}
              </a>
              {survey.status !== "live" ? (
                <form action={setSurveyStatus.bind(null, surveyId, "live")}>
                  <button className="btn btn-sm">{survey.status === "closed" ? t("Открыть сбор снова") : t("Запустить сбор")}</button>
                </form>
              ) : (
                <form action={setSurveyStatus.bind(null, surveyId, "closed")}>
                  <button className="btn btn-ghost btn-sm">{t("Закрыть сбор")}</button>
                </form>
              )}
            </div>
          </div>
          <SurveyTabs base={base} counts={{ questions: asked, sent, done }} />
        </header>
        {children}
      </div>
    </>
  );
}
