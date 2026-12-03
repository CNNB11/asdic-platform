import Link from "next/link";
import { TopBar } from "@/components/TopBar";
import { requireSurvey } from "@/lib/surveys/data";
import { setSurveyStatus } from "@/app/surveys/actions";
import { SurveyTabs } from "@/components/survey/SurveyTabs";

const STATUS: Record<string, string> = { draft: "Черновик", live: "Принимает ответы", closed: "Закрыта" };

export default async function SurveyLayout({ children, params }: LayoutProps<"/surveys/[surveyId]">) {
  const { surveyId } = await params;
  const { user, survey } = await requireSurvey(surveyId);
  const base = `/surveys/${surveyId}`;
  return (
    <>
      <TopBar userName={user.name}>
        <Link href="/surveys" className="cap hover:text-head">
          ← Анкеты
        </Link>
      </TopBar>
      <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 md:px-6">
        <header className="grid gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <span className={`chip ${survey.status === "live" ? "border-green text-head" : ""}`}>
              {survey.status === "live" && <i className="dot dot-green" style={{ borderRadius: 99 }} />}
              {STATUS[survey.status]}
            </span>
            <span className="cap">{survey.kind === "brief" ? "Бриф заказчика" : "Опрос покупателей"}</span>
          </div>
          <h1 className="text-[32px] leading-10">{survey.title}</h1>
          <div className="flex flex-wrap items-center gap-2">
            {survey.status !== "live" ? (
              <form action={setSurveyStatus.bind(null, surveyId, "live")}>
                <button className="btn btn-primary">{survey.status === "closed" ? "Открыть снова" : "Запустить анкету"}</button>
              </form>
            ) : (
              <form action={setSurveyStatus.bind(null, surveyId, "closed")}>
                <button className="btn">Закрыть приём ответов</button>
              </form>
            )}
            <a href={`/s/${survey.token}?preview=1`} target="_blank" className="btn btn-ghost">
              Предпросмотр
            </a>
          </div>
          <SurveyTabs base={base} />
        </header>
        {children}
      </div>
    </>
  );
}
