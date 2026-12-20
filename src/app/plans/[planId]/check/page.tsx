import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePlan } from "@/lib/access";
import { fixConflict, keepConflict, markConflictFixed, startConsistency } from "@/app/actions";
import type { Conflict, ConsistencyResult } from "@/lib/ai/ops";
import { Submit, PendingNote } from "@/components/Submit";
import { fmtDate } from "@/components/ui";
import { Side, describe } from "@/components/ConflictParts";
import { estimate, fmtCredits } from "@/lib/billing/tiers";

const SEV = { high: "Красный вопрос", medium: "Заметно", low: "Мелочь" };
const KIND = { contradiction: "Противоречие", fact: "Факт не подтверждён", relevance: "Не про эту компанию" };
const SEV_CLS = { high: "text-red-text border-red/60", medium: "text-amber-text border-amber/60", low: "text-muted border-line" };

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
  return (
    <div className="grid max-w-4xl gap-6">
      {stage ? (
        <div>
          <Link href={`/plans/${planId}/${stage.key}#check`} className="cap link">
            ← {stage.title} · {stage.titleRu}
          </Link>
          <h1 className="mt-2">Проверка фактов и противоречий: {stage.titleRu}</h1>
          <p className="prose-w mt-2">
            Красные вопросы — ошибки, на которых будет построена стратегия. Их решает и подписывает человек. Остальные можно исправить автоматически, вручную или оставить с пояснением. Этап закроется, когда все вопросы будут решены.
          </p>
          {sp.signed && <p className="card mt-4 border-green/50 px-4 py-3 text-head">Решение подписано и сохранено в журнале этапа.</p>}
        </div>
      ) : (
      <div>
        <h1>Противоречия в плане</h1>
        <p className="prose-w mt-2">
          ИИ сверяет записи всех этапов между собой: цифры расчёта и целей, сроки и горизонт, бюджет, сегменты. Нажмите на противоречие, чтобы увидеть обе записи и исправить его автоматически, вручную или оставить с пояснением.
        </p>
      </div>
      )}
      {!stage && <form action={startConsistency.bind(null, planId)} className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <span>
          <span className="text-head">{op ? "Проверить ещё раз" : "Проверить план"}</span>
          <span className="cap block">
            {fmtCredits(estimate("critique"))}
            {op ? ` · последняя проверка ${fmtDate(op.createdAt)}` : ""}
          </span>
        </span>
        <span>
          <Submit pending="Проверяю…">Найти противоречия</Submit>
          <PendingNote text="ИИ читает весь план, это около минуты" />
        </span>
      </form>}
      {op?.status === "failed" && <p className="card border-red/50 px-4 py-3">{op.error}</p>}
      {r && (
        <>
          <p className="text-head">{r.summary}</p>
          {open.length === 0 && <p className="card px-4 py-3">Открытых противоречий нет.</p>}
          <ul className="grid gap-3">
            {open.map((c) => {
              const a = ref(c.a);
              const b = ref(c.b);
              const fx = c.fix ? ref({ ...c.fix, value: "" }) : null;
              const pid = `c_${c.id}`;
              if (c.severity === "high")
                return (
                  <li key={c.id}>
                    <Link href={`/plans/${planId}/decide/${op!.id}/${c.id}`} className="card grid w-full gap-1.5 border border-red/70 p-4 text-left hover:bg-panel-2">
                      <span className="flex flex-wrap items-start gap-3">
                        <span className="chip shrink-0 text-red-text">{SEV.high}</span>
                        {c.kind && <span className="chip shrink-0">{KIND[c.kind]}</span>}
                        <span className="text-head">{c.title}</span>
                      </span>
                      <span className="cap">
                        {a.where} ↔ {b.where} · решить и подписать →
                      </span>
                    </Link>
                  </li>
                );
              return (
                <li key={c.id}>
                  <button type="button" popoverTarget={pid} className={`card grid w-full gap-1.5 border p-4 text-left hover:bg-panel-2 ${SEV_CLS[c.severity]}`}>
                    <span className="flex items-start gap-3">
                      <span className="chip shrink-0">{SEV[c.severity]}</span>
                      {c.kind && <span className="chip shrink-0">{KIND[c.kind]}</span>}
                      <span className="text-head">{c.title}</span>
                    </span>
                    <span className="cap">
                      {a.where} ↔ {b.where} · нажмите, чтобы исправить →
                    </span>
                  </button>
                  <div id={pid} popover="auto" className="m-auto max-h-[90vh] w-[min(44rem,calc(100vw-2rem))] overflow-y-auto rounded-xl border border-line bg-panel p-6 text-text shadow-2xl backdrop:bg-black/60">
                    <div className="flex items-start justify-between gap-4">
                      <h3>{c.title}</h3>
                      <button type="button" popoverTarget={pid} popoverTargetAction="hide" className="cap hover:text-head">
                        Закрыть
                      </button>
                    </div>
                    <p className="mt-2">{c.why}</p>
                    <div className="mt-4 grid gap-3 md:grid-cols-2">
                      <Side x={a} />
                      <Side x={b} />
                    </div>
                    <div className="mt-5 grid gap-4">
                      {c.fix && fx && (
                        <form action={fixConflict.bind(null, planId, op!.id, c.id)} className="grid gap-2 rounded-lg border border-green/40 p-4">
                          <span className="text-head">Исправить автоматически</span>
                          <span className="cap">
                            {fx.where}: {fx.label}. {c.fix.rationale}
                          </span>
                          <textarea name="value" defaultValue={c.fix.proposed} className="field" rows={2} />
                          <span className="cap">Можно поправить значение перед сохранением. Зависимые расчёты пересчитаются.{fx.red ? " Это подписанное решение: сохраняя, вы подписываете его заново." : ""}</span>
                          <div>
                            <Submit className="btn btn-primary">Исправить</Submit>
                          </div>
                        </form>
                      )}
                      <div className="flex flex-wrap items-center gap-3">
                        {[a, b]
                          .filter((x) => x.editHref)
                          .map((x) => (
                            <Link key={x.editHref} href={x.editHref!} className="btn">
                              Исправить вручную: {x.where}
                            </Link>
                          ))}
                        <form action={markConflictFixed.bind(null, planId, op!.id, c.id)}>
                          <Submit className="btn btn-ghost" pending="…">
                            Уже исправил
                          </Submit>
                        </form>
                      </div>
                      <form action={keepConflict.bind(null, planId, op!.id, c.id)} className="grid gap-2">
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
                </li>
              );
            })}
          </ul>
          {done.length > 0 && (
            <details>
              <summary className="cap cursor-pointer">Решено: {done.length}</summary>
              <ul className="mt-2 grid gap-1 text-sm">
                {done.map((c) => (
                  <li key={c.id}>
                    <span className="text-head">{c.title}</span> <span className="cap">· {c.status === "fixed" ? "исправлено" : "оставлено"} · {c.note}</span>
                    {c.signed && <span className="cap text-red-text"> · подписал(а) {c.signed.by}, {fmtDate(c.signed.at)}</span>}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}

