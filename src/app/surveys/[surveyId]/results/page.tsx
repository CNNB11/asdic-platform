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
import { i18n } from "@/i18n/server";
import { SURVEYS } from "@/i18n/dict/surveys";

const CONTACT: Record<string, string> = { new: "новый", in_work: "в работе", done: "готово", skip: "не звонить" };

export default async function ResultsPage({ params, searchParams }: PageProps<"/surveys/[surveyId]/results">) {
  const { surveyId } = await params;
  const sp = await searchParams;
  const { survey } = await requireSurvey(surveyId);
  const { t, lang } = await i18n(SURVEYS);
  const credits = (n: number) => (lang === "ru" ? fmtCredits(n) : t("{n} кр.", { n }));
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
      {sp.err && <p className="note-err">{sp.err === "noanswers" ? t("Пока нет ни одной законченной анкеты: выводам не на чем строиться.") : String(sp.err)}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <span className="lbl me-1">{filters.length ? t("Выгрузить с фильтром") : t("Выгрузить")}</span>
        <a className="btn btn-sm" href={exp("pdf")}>
          {t("PDF с графиками")}
        </a>
        <a className="btn btn-sm" href={exp("html")}>
          HTML
        </a>
        <a className="btn btn-sm" href={exp("xlsx")}>
          {t("Таблица ответов")}
        </a>
        <span className="flex-1" />
        <Link href={`/surveys/${surveyId}/plan`} className="btn btn-primary btn-sm">
          {t("Перенести в план")}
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
        t={t}
        lang={lang}
        insightsAction={
          <div className="flex flex-wrap items-center gap-2">
            <form action={runInsights.bind(null, surveyId)} className="flex flex-wrap items-center gap-2">
              <Submit className="btn btn-sm" pending={t("ИИ читает ответы…")}>
                {survey.insights ? t("Обновить выводы") : t("Получить выводы ИИ")} · {credits(estimate("survey_insights"))}
              </Submit>
              <PendingNote text={t("Около минуты")} />
            </form>
            {survey.insights?.gaps.length ? (
              <form action={followUpSurvey.bind(null, surveyId)}>
                <Submit className="btn btn-ghost btn-sm" pending={t("Собираю анкету…")}>
                  {t("Анкета по пробелам")}
                </Submit>
              </form>
            ) : null}
          </div>
        }
        acceptAction={
          <form action={acceptInsights.bind(null, surveyId)} className="flex flex-wrap items-center gap-3">
            <Submit className="btn btn-sm" pending={t("Сохраняю…")}>
              {t("Принять выводы")}
            </Submit>
            <span className="text-[13.5px]">{t("Пока выводы не приняты, они помечены как черновик ИИ.")}</span>
          </form>
        }
      />

      <section className="card card-p grid grid-cols-1 gap-4" id="contacts">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h3>{t("Тёплые контакты")}</h3>
          <span className="num text-[14px]">
            {t("горячих {a} · тёплых {b} · холодных {c}", { a: counts.hot, b: counts.warm, c: counts.cold })}
          </span>
        </div>
        <p className="prose-w text-[14px]">{t("Горячесть считается по баллам за ответы, правила стоят во вкладке «Вопросы». Своей CRM здесь нет: тёплые и горячие уходят в вашу CRM файлом импорта.")}</p>
        <div className="flex flex-wrap items-center gap-2">
          <span className="lbl me-1">{t("Файл для CRM")}</span>
          <a className="btn btn-sm" href={exp("amocrm")}>
            amoCRM
          </a>
          <a className="btn btn-sm" href={exp("bitrix24")}>
            {t("Битрикс24")}
          </a>
          <a className="btn btn-sm" href={exp("hubspot")}>
            HubSpot
          </a>
        </div>
        {warm.length === 0 ? (
          <p className="dim text-[14.5px]">{t("Пока нет тёплых и горячих контактов.")}</p>
        ) : (
          <div className="tb-wrap">
            <table className="tb tb-stack">
              <thead>
                <tr>
                  <th>{t("Контакт")}</th>
                  <th>{t("Горячесть")}</th>
                  <th>{t("За что баллы")}</th>
                  <th>{t("Работа")}</th>
                  <th className="n">{t("Ответил")}</th>
                </tr>
              </thead>
              <tbody>
                {warm.slice(0, 100).map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/surveys/${surveyId}/r/${c.id}`} className="text-head hover:underline">
                        {c.name || c.company || c.email || t("Без контакта")}
                      </Link>
                      {c.company && c.name ? <div className="mut text-[13.5px]" dir="auto">{c.company}</div> : null}
                    </td>
                    <td>
                      <span className={`chip ${c.heat === "hot" ? "chip-ok" : ""}`} style={c.heat === "hot" ? { borderColor: "var(--head)" } : undefined}>
                        {t(HEAT_LABEL[c.heat])} <span className="num dim">{c.points}</span>
                      </span>
                      {c.callReady && <div className="mt-1 text-[13.5px] text-head">{t("готов к звонку")}</div>}
                    </td>
                    <td className="wide text-[14px]" data-l={t("За что баллы")}>{c.reasons.slice(0, 3).map((r) => `${r.text} (+${r.points})`).join("; ") || t("нет баллов")}</td>
                    <td className="text-[14px]" data-l={t("Работа")}>{t(CONTACT[c.status])}</td>
                    <td className="n mut">
                      {fmtDate(c.at, lang)}
                      {!c.completed && <div className="text-[13.5px]">{t("не закончил")}</div>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <details>
          <summary className="cursor-pointer text-[14.5px]">{t("Все участники ({n})", { n: list.length })}</summary>
          <ul className="mt-2 grid grid-cols-1 gap-1 text-[14px]">
            {list.map((c) => (
              <li key={c.id}>
                <Link href={`/surveys/${surveyId}/r/${c.id}`} className="link">
                  {t(HEAT_LABEL[c.heat])} · {t("{n} б.", { n: c.points })} · <bdi>{c.name || c.company || t("аноним")}</bdi> · {fmtDate(c.at, lang)}
                  {!c.completed && t(" · не закончил")}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      </section>
    </div>
  );
}
