import Link from "next/link";
import { requireSurvey, loadRecipients, loadResponses } from "@/lib/surveys/data";
import { acceptInsights, followUpSurvey, importResponsesFile, runInsights } from "@/app/surveys/actions";
import { ImportResponsesForm } from "@/components/survey/Forms";
import { Dashboard } from "@/components/survey/Dashboard";
import { Submit, PendingNote } from "@/components/Submit";
import { HEAT_LABEL } from "@/lib/surveys/logic";
import { applyFilters, contacts, parseFilters } from "@/lib/surveys/stats";
import { estimate, fmtCredits } from "@/lib/billing/tiers";
import { fmtDate } from "@/components/ui";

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
    <div className="grid grid-cols-1 gap-6">
      {sp.err && <p className="note-err">{sp.err === "noanswers" ? "Пока нет ни одной законченной анкеты: выводам не на чем строиться." : String(sp.err)}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <span className="lbl mr-1">Выгрузить{filters.length ? " с фильтром" : ""}</span>
        <a className="btn btn-sm" href={exp("pdf")}>
          PDF с графиками
        </a>
        <a className="btn btn-sm" href={exp("html")}>
          HTML
        </a>
        <a className="btn btn-sm" href={exp("xlsx")}>
          Таблица ответов
        </a>
        <span className="flex-1" />
        <Link href={`/surveys/${surveyId}/plan`} className="btn btn-primary btn-sm">
          Перенести в план
        </Link>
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
            <form action={runInsights.bind(null, surveyId)} className="flex flex-wrap items-center gap-2">
              <Submit className="btn btn-sm" pending="ИИ читает ответы…">
                {survey.insights ? "Обновить выводы" : "Получить выводы ИИ"} · {fmtCredits(estimate("survey_insights"))}
              </Submit>
              <PendingNote text="Около минуты" />
            </form>
            {survey.insights?.gaps.length ? (
              <form action={followUpSurvey.bind(null, surveyId)}>
                <Submit className="btn btn-ghost btn-sm" pending="Собираю анкету…">
                  Анкета по пробелам
                </Submit>
              </form>
            ) : null}
          </div>
        }
        acceptAction={
          <form action={acceptInsights.bind(null, surveyId)} className="flex flex-wrap items-center gap-3">
            <Submit className="btn btn-sm" pending="Сохраняю…">
              Принять выводы
            </Submit>
            <span className="text-[13.5px]">Пока выводы не приняты, они помечены как черновик ИИ.</span>
          </form>
        }
      />

      <section className="card card-p grid grid-cols-1 gap-4" id="contacts">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h3>Тёплые контакты</h3>
          <span className="num text-[14px]">
            горячих {counts.hot} · тёплых {counts.warm} · холодных {counts.cold}
          </span>
        </div>
        <p className="prose-w text-[14px]">Горячесть считается по баллам за ответы, правила стоят во вкладке «Вопросы». Своей CRM здесь нет: тёплые и горячие уходят в вашу CRM файлом импорта.</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="lbl mr-1">Файл для CRM</span>
          <a className="btn btn-sm" href={exp("amocrm")}>
            amoCRM
          </a>
          <a className="btn btn-sm" href={exp("bitrix24")}>
            Битрикс24
          </a>
          <a className="btn btn-sm" href={exp("hubspot")}>
            HubSpot
          </a>
        </div>
        {warm.length === 0 ? (
          <p className="dim text-[14.5px]">Пока нет тёплых и горячих контактов.</p>
        ) : (
          <div className="tb-wrap">
            <table className="tb tb-stack">
              <thead>
                <tr>
                  <th>Контакт</th>
                  <th>Горячесть</th>
                  <th>За что баллы</th>
                  <th>Работа</th>
                  <th className="n">Ответил</th>
                </tr>
              </thead>
              <tbody>
                {warm.slice(0, 100).map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/surveys/${surveyId}/r/${c.id}`} className="text-head hover:underline">
                        {c.name || c.company || c.email || "Без контакта"}
                      </Link>
                      {c.company && c.name ? <div className="mut text-[13.5px]">{c.company}</div> : null}
                    </td>
                    <td>
                      <span className={`chip ${c.heat === "hot" ? "chip-ok" : ""}`} style={c.heat === "hot" ? { borderColor: "var(--head)" } : undefined}>
                        {HEAT_LABEL[c.heat]} <span className="num dim">{c.points}</span>
                      </span>
                      {c.callReady && <div className="mt-1 text-[13.5px] text-head">готов к звонку</div>}
                    </td>
                    <td className="wide text-[14px]" data-l="За что баллы">{c.reasons.slice(0, 3).map((r) => `${r.text} (+${r.points})`).join("; ") || "нет баллов"}</td>
                    <td className="text-[14px]" data-l="Работа">{CONTACT[c.status]}</td>
                    <td className="n mut">
                      {fmtDate(c.at)}
                      {!c.completed && <div className="text-[13.5px]">не закончил</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <details>
          <summary className="cursor-pointer text-[14.5px]">Все участники ({list.length})</summary>
          <ul className="mt-2 grid grid-cols-1 gap-1 text-[14px]">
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
