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

/** Вывод этапа: страница, с которой этап открывается в документе. Черновик пишет человек или ИИ, подписывает человек. */
export default async function StageSummaryPage({ params, searchParams }: PageProps<"/plans/[planId]/[stageKey]/summary">) {
  const { planId, stageKey } = await params;
  const sp = await searchParams;
  const { user, method } = await requirePlan(planId);
  const idx = method.stages.findIndex((s) => s.key === stageKey);
  if (idx < 0) notFound();
  const stage = method.stages[idx];
  const letter = "ASDIC"[idx] ?? stage.num;
  const name = stage.titleRu ?? stage.title;
  const back = `/plans/${planId}/${stageKey}`;
  const sum = (await planSummaries(planId)).find((x) => x.stageKey === stageKey);
  const keys = new Map(stage.sections.map((s) => [s.key, s]));
  const settled = (await planItems(planId)).filter((i) => keys.has(i.sectionKey) && i.reviewStatus !== "unreviewed");
  const signed = sum?.status === "signed";
  const data = sum?.data ?? EMPTY_SUMMARY;
  const missing = sum ? summaryMissing(data) : [];

  return (
    <div className="max-w-6xl">
      <header className="grid grid-cols-1 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <i className={`dot dot-red ${signed ? "is-done" : ""}`} aria-hidden="true" />
            <span className={`lbl ${signed ? "" : "redc"}`}>
              {signed ? "Подписано" : "Подписываете вы"} · этап {letter}
            </span>
          </div>
          <Link href={back} className="btn btn-ghost btn-sm">
            Назад к этапу
          </Link>
        </div>
        <h1>Вывод этапа «{name}»</h1>
        <p className="prose-w">
          Первая страница этапа в документе: один вывод, три цифры, один график и три задачи. Её читают те, кто не дойдёт до записей, поэтому в ней только то, что уже проверено. Вопрос этапа: {stage.question}
        </p>
        {sp.ai === "ok" && (
          <p className="banner max-w-3xl">
            <i className="dot dot-yellow" aria-hidden="true" />
            <span>ИИ собрал черновик по проверенным записям этапа. Сверьте каждую цифру, исполнителя и срок с записями, поправьте формулировки и подпишите.</span>
          </p>
        )}
        {sp.ai === "few" && <p className="note-warn max-w-3xl">На этапе меньше двух проверенных записей: ИИ не из чего делать вывод. Кредиты не списаны.</p>}
        {sp.ai === "error" && <p className="note-err max-w-3xl">ИИ не ответил. Кредиты не списаны: попробуйте ещё раз или напишите вывод сами.</p>}
        {sp.saved && <p className="note-ok max-w-3xl">Черновик сохранён. В документ он попадёт после подписи.</p>}
      </header>

      {signed && sum ? (
        <div className="dcg">
          <div className="draft-ok min-w-0 !p-6">
            <SummaryView d={data} />
          </div>
          <aside className="dcg-side">
            <div className="card card-p sign-card is-signed grid gap-3">
              <span className="lbl">Подпись</span>
              <h3>{sum.signedBy}</h3>
              <p className="cap">Подписано {fmtDate(sum.signedAt)}. Вывод стоит на первой странице этапа в документах, собранных после этой даты.</p>
              {missing.length > 0 && <p className="cap">В выводе {missing.join(", ")}: страница получится короче.</p>}
              <form action={unsignStageSummary.bind(null, planId, stageKey)}>
                <button className="btn w-full">Изменить вывод</button>
              </form>
              <p className="cap">Правка снимает подпись: после неё вывод нужно подписать заново.</p>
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
                <span className="lbl">Черновик от ИИ</span>
                <p className="cap">
                  ИИ читает только проверенные и подписанные записи этого этапа: сейчас их {settled.length}. {sum ? "Новый черновик заменит текущий текст в форме." : "Он заполнит форму, а вы поправите и подпишете."}
                </p>
                {settled.length >= 2 ? (
                  <form action={draftStageSummary.bind(null, planId, stageKey)} className="grid gap-2">
                    <Submit className="btn w-full" pending="ИИ пишет…">
                      {sum ? "Переписать черновик" : "Сделать черновик"} · {estimate("stage_summary")} кр.
                    </Submit>
                    <PendingNote text="Читаю записи этапа. Обычно до полуминуты." />
                    <Cost kind="stage_summary" />
                  </form>
                ) : (
                  <p className="cap">Нужны хотя бы две проверенные записи. Пока вывод можно написать только вручную.</p>
                )}
              </div>
              {settled.length > 0 && (
                <div className="card card-p">
                  <span className="lbl">Проверенные записи этапа</span>
                  <ul className="lvs" style={{ marginBottom: 0 }}>
                    {settled.slice(0, 8).map((i) => (
                      <li key={i.id}>
                        <i className={`dot dot-${keys.get(i.sectionKey)!.mode} is-done`} aria-hidden="true" />
                        <Link href={`/plans/${planId}/items/${i.id}`} className="link min-w-0 truncate">
                          {itemTitle(keys.get(i.sectionKey)!, i.values)}
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {settled.length > 8 && <p className="cap mt-2">И ещё {settled.length - 8}.</p>}
                </div>
              )}
              {sum && (
                <form action={deleteStageSummary.bind(null, planId, stageKey)}>
                  <button className="link cap">Удалить черновик</button>
                </form>
              )}
            </>
          }
        />
      )}
    </div>
  );
}
