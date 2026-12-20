import Link from "next/link";
import { requireSurvey, loadRecipients, loadResponses } from "@/lib/surveys/data";
import { followUpSurvey, importResponsesFile, runInsights } from "@/app/surveys/actions";
import { ImportResponsesForm } from "@/components/survey/Forms";
import { Dashboard } from "@/components/survey/Dashboard";
import { Submit, PendingNote } from "@/components/Submit";
import { HEAT_LABEL } from "@/lib/surveys/logic";
import { applyFilters, contacts, parseFilters } from "@/lib/surveys/stats";
import { estimate, fmtCredits } from "@/lib/billing/tiers";
import { fmtDate } from "@/components/ui";

const HEAT_STYLE = { hot: "border-head bg-head text-black", warm: "border-[#888] text-head", cold: "border-line" } as const;
const CONTACT: Record<string, string> = { new: "новый", in_work: "в работе", done: "готово", skip: "не звонить" };

export default async function ResultsPage({ params, searchParams }: PageProps<"/surveys/[surveyId]/results">) {
  const { surveyId } = await params;
  const sp = await searchParams;
  const { survey } = await requireSurvey(surveyId);
  const [rs, recips] = await Promise.all([loadResponses(surveyId), loadRecipients(surveyId)]);
  const filters = parseFilters(sp.f);
  const cmp = typeof sp.cmp === "string" ? sp.cmp : undefined;
  const base = `/surveys/${surveyId}/results`;
  const fq = filters.map((f) => `f=${encodeURIComponent(`${f.q}:${f.v}`)}`).join("&");
  const exp = (fmt: string) => `/api/surveys/${surveyId}/export/${fmt}${fq ? `?${fq}` : ""}`;
  const list = contacts(survey.questions, applyFilters(rs, filters), survey.scoring);
  const warm = list.filter((c) => c.heat !== "cold" || c.callReady);
  const counts = { hot: list.filter((c) => c.heat === "hot").length, warm: list.filter((c) => c.heat === "warm").length, cold: list.filter((c) => c.heat === "cold").length };

  return (
    <div className="grid gap-6">
      {sp.err && (
        <p className="rounded-lg border border-red/50 bg-red/10 px-3 py-2 text-sm text-head">{sp.err === "noanswers" ? "Пока нет ни одной законченной анкеты: выводам не на чем строиться." : String(sp.err)}</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <span className="cap">Выгрузить{filters.length ? " (с фильтром)" : ""}:</span>
        <a className="btn" href={exp("pdf")}>
          PDF с графиками
        </a>
        <a className="btn" href={exp("html")}>
          HTML
        </a>
        <a className="btn" href={exp("xlsx")}>
          Ответы в Excel
        </a>
      </div>

      <ImportResponsesForm action={importResponsesFile.bind(null, surveyId)} defaultOpen={rs.length === 0} />

      <Dashboard
        survey={survey}
        rs={rs}
        recips={recips}
        filters={filters}
        cmp={cmp}
        href={base}
        mode="owner"
        insightsAction={
          <div className="flex flex-wrap items-center gap-2">
            <form action={runInsights.bind(null, surveyId)}>
              <Submit className="btn" pending="ИИ читает ответы…">
                {survey.insights ? "Обновить выводы ИИ" : "Выводы ИИ"} · {fmtCredits(estimate("survey_insights"))}
              </Submit>
              <PendingNote text="Около минуты" />
            </form>
            {survey.insights?.gaps.length ? (
              <form action={followUpSurvey.bind(null, surveyId)}>
                <Submit className="btn btn-ghost" pending="Собираю анкету…">
                  Анкета по пробелам
                </Submit>
              </form>
            ) : null}
          </div>
        }
      />

      <section className="card grid gap-4 p-5" id="contacts">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h3>Тёплые контакты</h3>
          <span className="cap">
            горячих {counts.hot} · тёплых {counts.warm} · холодных {counts.cold}
          </span>
        </div>
        <p className="cap">
          Горячесть считается по баллам за ответы (правила во вкладке «Вопросы»). Своей CRM здесь нет: тёплые и горячие уходят в вашу CRM файлом импорта.
        </p>
        <div className="flex flex-wrap gap-2">
          <a className="btn" href={exp("amocrm")}>
            Для amoCRM
          </a>
          <a className="btn" href={exp("bitrix24")}>
            Для Битрикс24
          </a>
          <a className="btn" href={exp("hubspot")}>
            Для HubSpot
          </a>
        </div>
        {warm.length === 0 ? (
          <p className="cap">Пока нет тёплых и горячих контактов.</p>
        ) : (
          <ul className="grid gap-2">
            {warm.slice(0, 100).map((c) => (
              <li key={c.id}>
                <Link href={`/surveys/${surveyId}/r/${c.id}`} className="card grid gap-1.5 p-3 hover:border-[#444] md:grid-cols-[110px_1fr_auto] md:items-start md:gap-4">
                  <span className={`chip w-fit ${HEAT_STYLE[c.heat]}`}>
                    {c.heat === "hot" ? "●" : c.heat === "warm" ? "◐" : "○"} {HEAT_LABEL[c.heat]} · {c.points}
                  </span>
                  <span className="grid gap-0.5">
                    <span className="text-head">
                      {c.name || c.company || c.email || "Без контакта"}
                      {c.company && c.name ? <span className="cap"> · {c.company}</span> : null}
                      {c.callReady && <span className="cap"> · готов к звонку</span>}
                    </span>
                    <span className="cap">Почему: {c.reasons.slice(0, 3).map((r) => `${r.text} (+${r.points})`).join("; ") || "нет баллов"}</span>
                  </span>
                  <span className="cap">
                    {CONTACT[c.status]} · {fmtDate(c.at)}
                    {!c.completed && " · не закончил"}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        <details>
          <summary className="cap cursor-pointer">Все участники ({list.length})</summary>
          <ul className="mt-2 grid gap-1 text-sm">
            {list.map((c) => (
              <li key={c.id}>
                <Link href={`/surveys/${surveyId}/r/${c.id}`} className="link">
                  {HEAT_LABEL[c.heat]} · {c.points} б. · {c.name || c.company || "аноним"} · {fmtDate(c.at)}
                  {!c.completed && " · не закончил"}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </section>
    </div>
  );
}
