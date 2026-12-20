import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePlan } from "@/lib/access";
import { fixConflict, keepConflict, markConflictFixed, startConsistency } from "@/app/actions";
import type { Conflict, ConsistencyResult } from "@/lib/ai/ops";
import { Submit, PendingNote } from "@/components/Submit";
import { fmtDate } from "@/components/ui";
import { hasSection, findSection, itemTitle } from "@/method";
import { levelCode } from "@/components/LevelHead";
import { Side, describe } from "@/components/ConflictParts";
import { estimate, fmtCredits } from "@/lib/billing/tiers";

const SEV = { high: "Решение за вами", medium: "Заметно", low: "Мелочь" };
const KIND = { contradiction: "Противоречие", fact: "Факт не подтверждён", relevance: "Не про эту компанию" };

/** Противоречия в плане: каждое открывается окном, где видно обе записи и можно исправить */
export default async function CheckPage({ params, searchParams }: PageProps<"/plans/[planId]/check">) {
  const { planId } = await params;
  const sp = await searchParams;
  const { plan, method } = await requirePlan(planId);
  const [picked] = typeof sp.op === "string" ? await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, sp.op), eq(schema.aiOps.planId, planId), eq(schema.aiOps.kind, "consistency"))) : [];
  const [latest] = await db
    .select()
    .from(schema.aiOps)
    .where(and(eq(schema.aiOps.planId, planId), eq(schema.aiOps.kind, "consistency"), eq(schema.aiOps.sectionKey, "consistency")))
    .orderBy(desc(schema.aiOps.createdAt))
    .limit(1);
  const op = picked ?? latest;
  const stageKey = op?.sectionKey.startsWith("stage:") ? op.sectionKey.slice(6) : null;
  const stage = stageKey ? method.stages.find((x) => x.key === stageKey) : null;
  const items = await db.select().from(schema.items).where(eq(schema.items.planId, planId));
  const r = op?.status === "ready" ? (op.result as ConsistencyResult) : null;
  const open = r?.conflicts.filter((c) => c.status === "open") ?? [];
  const done = r?.conflicts.filter((c) => c.status !== "open") ?? [];
  const ref = (x: Conflict["a"]) => describe(method, plan, items, x);
  const red = open.filter((c) => c.severity === "high");
  const drafts = items.filter((i) => i.reviewStatus === "unreviewed" && hasSection(method, i.sectionKey));
  const base = `/plans/${planId}`;
  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid grid-cols-1 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="lbl">{stage ? `Проверка этапа · ${stage.title[0]} ${stage.titleRu}` : "Проверка плана"}</span>
          {stage ? (
            <Link href={`${base}/${stage.key}#check`} className="btn btn-ghost btn-sm">
              Назад к этапу
            </Link>
          ) : (
            op && <span className="cap">последняя сверка {fmtDate(op.createdAt)}</span>
          )}
        </div>
        <h1>{stage ? `Факты и противоречия: ${stage.titleRu}` : "Где план спорит сам с собой"}</h1>
        <p className="prose-w">
          {stage
            ? "ИИ сверяет записи этапа с источниками и между собой. Он не исправляет сам: у каждого вопроса видно обе стороны. Вопросы со знаком «Решение за вами» решает и подписывает человек, остальные можно исправить или оставить с причиной."
            : "ИИ сверяет уровни всех этапов между собой: цифры расчёта и целей, сроки, бюджет, сегменты. Он не исправляет сам: у каждого противоречия видно обе стороны, а решение остаётся за вами."}
        </p>
        {sp.signed && <p className="note-ok">Решение подписано и сохранено в журнале этапа.</p>}
      </header>

      {!stage && (
        <form action={startConsistency.bind(null, planId)} className="card card-p flex flex-wrap items-center justify-between gap-4">
          <span className="min-w-0">
            <span className="block text-head">{op ? "Проверить план ещё раз" : "Проверить план"}</span>
            <span className="cap block">ИИ читает весь план, это около минуты. Сами записи он не меняет.</span>
          </span>
          <span className="flex flex-wrap items-center gap-3">
            <PendingNote text="ИИ читает весь план, это около минуты" />
            <Submit className={op ? "btn" : "btn btn-primary"} pending="Проверяю…">
              {op ? "Проверить ещё раз" : "Найти противоречия"} <small>{fmtCredits(estimate("critique"))}</small>
            </Submit>
          </span>
        </form>
      )}
      {op?.status === "failed" && <p className="note-err">Проверка не выполнена. Кредиты за неё не списаны. {op.error}</p>}

      {r && (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="card card-p">
              <span className="lbl">Противоречия</span>
              <b className="kpi mt-2 text-head">{open.length}</b>
              <span className="cap">{red.length ? `${red.length} ждут вашего решения` : open.length ? "можно исправить или оставить" : "открытых нет"}</span>
            </div>
            <Link href={`${base}/review`} className="card card-p block hover:bg-panel-2">
              <span className="lbl">Черновики без проверки</span>
              <b className="kpi mt-2 text-head">{drafts.length}</b>
              <span className="cap">{drafts.length ? "ИИ написал, человек ещё не принял" : "все записи приняты"}</span>
            </Link>
            <div className="card card-p">
              <span className="lbl">Решено</span>
              <b className="kpi mt-2 text-head">
                {done.length} из {r.conflicts.length}
              </b>
              <span className="cap">с причиной в журнале решений</span>
            </div>
          </div>

          {r.summary && <p className="prose-w text-head">{r.summary}</p>}
          {open.length === 0 && <p className="note-ok">Открытых противоречий нет.</p>}

          <ul className="grid grid-cols-1 gap-3">
            {open.map((c) => {
              const a = ref(c.a);
              const b = ref(c.b);
              const same = c.a.itemId === c.b.itemId && c.a.field === c.b.field;
              const fx = c.fix ? ref({ ...c.fix, value: "" }) : null;
              const pid = `c_${c.id}`;
              const high = c.severity === "high";
              return (
                <li key={c.id} className={`card card-p ${high ? "sign-card" : ""}`}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <i className={`dot ${high ? "dot-red" : "dot-yellow"}`} aria-hidden="true" />
                    <h3 className="min-w-0 flex-1 basis-64">{c.title}</h3>
                    {c.kind && <span className="chip">{KIND[c.kind]}</span>}
                    <span className={`chip ${high ? "chip-wait" : ""}`}>{high ? "Ждёт вашего решения" : SEV[c.severity]}</span>
                  </div>
                  <p className="cap mt-2">{c.why}</p>
                  <div className={`mt-4 grid grid-cols-1 gap-3 ${same ? "" : "md:grid-cols-2"}`}>
                    <Side x={a} />
                    {!same && <Side x={b} />}
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    {high ? (
                      <>
                        <Link href={`${base}/decide/${op!.id}/${c.id}`} className="btn btn-red">
                          Решить
                        </Link>
                        <span className="cap">Вы выберете исход, напишете причину и подпишете своим именем.</span>
                      </>
                    ) : (
                      <>
                        <button type="button" popoverTarget={pid} className="btn">
                          Исправить или оставить
                        </button>
                        {c.fix && <span className="cap">ИИ предложил исправление, применять его или нет, решаете вы.</span>}
                      </>
                    )}
                  </div>
                  {!high && (
                    <div id={pid} popover="auto" className="m-auto max-h-[90vh] w-[min(44rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-line-2 bg-panel p-6 text-text shadow-2xl backdrop:bg-black/60">
                      <div className="flex items-start justify-between gap-4">
                        <h3>{c.title}</h3>
                        <button type="button" popoverTarget={pid} popoverTargetAction="hide" className="btn btn-ghost btn-sm shrink-0">
                          Закрыть
                        </button>
                      </div>
                      <p className="mt-2">{c.why}</p>
                      <div className="mt-5 grid gap-4">
                        {c.fix && fx && (
                          <form action={fixConflict.bind(null, planId, op!.id, c.id)} className="draft grid gap-2">
                            <span className="draft-lb">Исправление от ИИ</span>
                            <span className="cap">
                              {fx.where}: {fx.label}. {c.fix.rationale}
                            </span>
                            <textarea name="value" defaultValue={c.fix.proposed} className="field" rows={2} />
                            <span className="cap">Можно поправить значение перед сохранением. Зависимые расчёты пересчитаются.{fx.red ? " Это подписанное решение: сохраняя, вы подписываете его заново." : ""}</span>
                            <div>
                              <Submit className="btn btn-primary">Применить исправление</Submit>
                            </div>
                          </form>
                        )}
                        <div className="flex flex-wrap items-center gap-3">
                          {[a, b]
                            .filter((x, i, arr) => x.editHref && arr.findIndex((y) => y.editHref === x.editHref) === i)
                            .map((x) => (
                              <Link key={x.editHref} href={x.editHref!} className="btn h-auto min-h-10 max-w-full whitespace-normal py-2 text-left">
                                Исправить вручную: {x.where}
                              </Link>
                            ))}
                          <form action={markConflictFixed.bind(null, planId, op!.id, c.id)}>
                            <Submit className="btn btn-ghost" pending="…">
                              Уже исправил
                            </Submit>
                          </form>
                        </div>
                        <form action={keepConflict.bind(null, planId, op!.id, c.id)} className="grid gap-2 border-t border-line pt-4">
                          <span className="cap">Оставить как есть, если это не ошибка. Причина сохранится в плане.</span>
                          <div className="flex flex-wrap gap-2">
                            <input name="reason" className="field min-w-56 flex-1" placeholder="Почему так и задумано" />
                            <Submit className="btn btn-ghost" pending="…">
                              Оставить
                            </Submit>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {done.length > 0 && (
            <details className="card card-p">
              <summary className="cursor-pointer text-head">Решено: {done.length}</summary>
              <ul className="lvs" style={{ marginBottom: 0 }}>
                {done.map((c) => (
                  <li key={c.id} className="flex-wrap">
                    <i className="dot dot-done" aria-hidden="true" />
                    <span className="min-w-0 flex-1 basis-64">
                      <span className="text-head">{c.title}</span>
                      <span className="cap block">
                        {c.status === "fixed" ? "Исправлено" : "Оставлено"}
                        {c.note ? `: ${c.note}` : ""}
                      </span>
                    </span>
                    {c.signed && (
                      <em>
                        подписал(а) {c.signed.by}, {fmtDate(c.signed.at)}
                      </em>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}

      {drafts.length > 0 && (
        <section className="card card-p">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3>Черновики без проверки</h3>
            <Link href={`${base}/review`} className="btn btn-sm">
              Проверить все
            </Link>
          </div>
          <ul className="lvs" style={{ marginBottom: 0 }}>
            {drafts.slice(0, 6).map((it) => {
              const { stage: st, section } = findSection(method, it.sectionKey);
              return (
                <li key={it.id}>
                  <i className={`dot dot-${section.mode}`} aria-hidden="true" />
                  <Link href={`${base}/items/${it.id}`} className="link min-w-0 truncate">
                    {itemTitle(section, it.values)}
                  </Link>
                  <em>
                    {section.title} · {levelCode(st, section)}
                  </em>
                </li>
              );
            })}
          </ul>
          {drafts.length > 6 && <p className="cap mt-3">И ещё {drafts.length - 6}.</p>}
        </section>
      )}
    </div>
  );
}
