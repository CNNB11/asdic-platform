import Link from "next/link";
import { notFound } from "next/navigation";
import { requirePlan } from "@/lib/access";
import { planItems, planSummaries } from "@/lib/data";
import { itemTitle } from "@/method";
import { EMPTY_SUMMARY, summaryMissing } from "@/lib/summary";
import { draftStageSummary, deleteStageSummary, saveStageSummary, unsignStageSummary } from "@/app/actions";
import { SummaryForm } from "@/components/SummaryForm";
import { SummaryView } from "@/components/StageSummary";
import { Cost } from "@/components/Cost";
import { PendingNote, Submit } from "@/components/Submit";
import { fmtDate } from "@/components/ui";
import { estimate } from "@/lib/billing/tiers";
import { i18n } from "@/i18n/server";
import { makeT } from "@/i18n/core";
import { trSection } from "@/i18n/method";
import { PLAN } from "@/i18n/dict/plan";
import { RECORD } from "@/i18n/dict/record";
import { REVIEW } from "@/i18n/dict/review";
import { METHOD } from "@/i18n/dict/method";

/** Вывод этапа: страница, с которой этап открывается в документе. Черновик пишет человек или ИИ, подписывает человек. */
export default async function StageSummaryPage({ params, searchParams }: PageProps<"/plans/[planId]/[stageKey]/summary">) {
  const { planId, stageKey } = await params;
  const sp = await searchParams;
  const { user, method } = await requirePlan(planId);
  const idx = method.stages.findIndex((s) => s.key === stageKey);
  if (idx < 0) notFound();
  const stage = method.stages[idx];
  const letter = "ASDIC"[idx] ?? stage.num;
  const { t, lang } = await i18n(REVIEW, RECORD, PLAN);
  const tm = makeT(lang, METHOD);
  const name = stage.titleRu ? tm(stage.titleRu) : stage.title;
  const back = `/plans/${planId}/${stageKey}`;
  const sum = (await planSummaries(planId)).find((x) => x.stageKey === stageKey);
  const keys = new Map(stage.sections.map((s) => [s.key, s]));
  const settled = (await planItems(planId)).filter((i) => keys.has(i.sectionKey) && i.reviewStatus !== "unreviewed");
  const signed = sum?.status === "signed";
  const data = sum?.data ?? EMPTY_SUMMARY;
  const missing = sum ? summaryMissing(data, t) : [];
  const sep = lang === "ar" ? "، " : ", ";

  return (
    <div className="max-w-6xl">
      <header className="grid grid-cols-1 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <i className={`dot dot-red ${signed ? "is-done" : ""}`} aria-hidden="true" />
            <span className={`lbl ${signed ? "" : "redc"}`}>
              {signed ? t("Подписано") : t("Подписываете вы")} · {t("этап")} <bdi>{letter}</bdi>
            </span>
          </div>
          <Link href={back} className="btn btn-ghost btn-sm">
            {t("Назад к этапу")}
          </Link>
        </div>
        <h1>{t("Вывод этапа «{name}»", { name })}</h1>
        <p className="prose-w">
          {t("Первая страница этапа в документе: один вывод, три цифры, один график и три задачи. Её читают те, кто не дойдёт до записей, поэтому в ней только то, что уже проверено.")} {t("Вопрос этапа:")} {tm(stage.question)}
        </p>
        {sp.ai === "ok" && (
          <p className="banner max-w-3xl">
            <i className="dot dot-yellow" aria-hidden="true" />
            <span>{t("ИИ собрал черновик по проверенным записям этапа. Сверьте каждую цифру, исполнителя и срок с записями, поправьте формулировки и подпишите.")}</span>
          </p>
        )}
        {sp.ai === "few" && <p className="note-warn max-w-3xl">{t("На этапе меньше двух проверенных записей: ИИ не из чего делать вывод. Кредиты не списаны.")}</p>}
        {sp.ai === "error" && <p className="note-err max-w-3xl">{t("ИИ не ответил. Кредиты не списаны: попробуйте ещё раз или напишите вывод сами.")}</p>}
        {sp.saved && <p className="note-ok max-w-3xl">{t("Черновик сохранён. В документ он попадёт после подписи.")}</p>}
      </header>

      {signed && sum ? (
        <div className="dcg">
          <div className="draft-ok min-w-0 !p-6">
            <SummaryView d={data} t={t} lang={lang} />
          </div>
          <aside className="dcg-side">
            <div className="card card-p sign-card is-signed grid gap-3">
              <span className="lbl">{t("Подпись")}</span>
              <h3 dir="auto">{sum.signedBy}</h3>
              <p className="cap">{t("Подписано {date}. Вывод стоит на первой странице этапа в документах, собранных после этой даты.", { date: fmtDate(sum.signedAt, lang) })}</p>
              {missing.length > 0 && <p className="cap">{t("В выводе {list}: страница получится короче.", { list: missing.join(sep) })}</p>}
              <form action={unsignStageSummary.bind(null, planId, stageKey)}>
                <button className="btn w-full">{t("Изменить вывод")}</button>
              </form>
              <p className="cap">{t("Правка снимает подпись: после неё вывод нужно подписать заново.")}</p>
            </div>
          </aside>
        </div>
      ) : (
        <SummaryForm
          action={saveStageSummary.bind(null, planId, stageKey)}
          data={data}
          signerName={user.name}
          cancelHref={back}
          aiDraft={!!sum && sum.origin === "ai"}
          aside={
            <>
              <div className="card card-p grid gap-3">
                <span className="lbl">{t("Черновик от ИИ")}</span>
                <p className="cap">
                  {t("ИИ читает только проверенные и подписанные записи этого этапа: сейчас их {n}.", { n: settled.length })} {sum ? t("Новый черновик заменит текущий текст в форме.") : t("Он заполнит форму, а вы поправите и подпишете.")}
                </p>
                {settled.length >= 2 ? (
                  <form action={draftStageSummary.bind(null, planId, stageKey)} className="grid gap-2">
                    <Submit className="btn w-full" pending={t("ИИ пишет…")}>
                      {sum ? t("Переписать черновик") : t("Сделать черновик")} · {t("{n} кр.", { n: estimate("stage_summary") })}
                    </Submit>
                    <PendingNote text={t("Читаю записи этапа. Обычно до полуминуты.")} />
                    <Cost kind="stage_summary" />
                  </form>
                ) : (
                  <p className="cap">{t("Нужны хотя бы две проверенные записи. Пока вывод можно написать только вручную.")}</p>
                )}
              </div>
              {settled.length > 0 && (
                <div className="card card-p">
                  <span className="lbl">{t("Проверенные записи этапа")}</span>
                  <ul className="lvs" style={{ marginBottom: 0 }}>
                    {settled.slice(0, 8).map((i) => (
                      <li key={i.id}>
                        <i className={`dot dot-${keys.get(i.sectionKey)!.mode} is-done`} aria-hidden="true" />
                        <Link href={`/plans/${planId}/items/${i.id}`} className="link min-w-0 truncate" dir="auto">
                          {itemTitle(trSection(keys.get(i.sectionKey)!, lang), i.values)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {settled.length > 8 && <p className="cap mt-2">{t("И ещё {n}.", { n: settled.length - 8 })}</p>}
                </div>
              )}
              {sum && (
                <form action={deleteStageSummary.bind(null, planId, stageKey)}>
                  <button className="link cap">{t("Удалить черновик")}</button>
                </form>
              )}
            </>
          }
        />
      )}
    </div>
  );
}
