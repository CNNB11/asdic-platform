import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePlan } from "@/lib/access";
import { signConflict } from "@/app/actions";
import type { ConsistencyResult } from "@/lib/ai/ops";
import { Side, describe } from "@/components/ConflictParts";
import { DecisionForm } from "@/components/DecisionForm";
import { EvidenceList, fmtDate } from "@/components/ui";

const KIND = { contradiction: "Противоречие", fact: "Факт не подтверждён", relevance: "Не про эту компанию" };

/** Экран решения по красному вопросу проверки: обе стороны, цитаты, исход и подпись человека */
export default async function DecidePage({ params }: PageProps<"/plans/[planId]/decide/[opId]/[conflictId]">) {
  const { planId, opId, conflictId } = await params;
  const { user, plan, method } = await requirePlan(planId);
  const [op] = await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, opId), eq(schema.aiOps.planId, planId), eq(schema.aiOps.kind, "consistency")));
  const c = (op?.result as ConsistencyResult | undefined)?.conflicts.find((x) => x.id === conflictId);
  if (!op || !c) notFound();
  const items = await db.select().from(schema.items).where(eq(schema.items.planId, planId));
  const a = describe(method, plan, items, c.a);
  const b = describe(method, plan, items, c.b);
  const same = c.a.itemId === c.b.itemId && c.a.field === c.b.field;
  const ids = [c.a.itemId, c.b.itemId].filter((x) => x !== "plan");
  const cits = ids.length
    ? await db
        .select({ c: schema.citations, title: schema.sources.title, url: schema.sources.url })
        .from(schema.citations)
        .innerJoin(schema.sources, eq(schema.sources.id, schema.citations.sourceId))
        .where(inArray(schema.citations.itemId, ids))
    : [];
  const ev = cits.map(({ c: x, title, url }) => ({ sourceTitle: title, quote: x.quote, pageStatus: x.pageStatus, url }));
  const fx = c.fix ? describe(method, plan, items, { ...c.fix, value: "" }) : null;
  return (
    <div className="grid max-w-4xl gap-6">
      <div>
        <Link href={`/plans/${planId}/check?op=${op.id}`} className="cap link">
          ← Все вопросы проверки
        </Link>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="chip text-red-text">Красный вопрос: решает человек</span>
          {c.kind && <span className="chip">{KIND[c.kind]}</span>}
        </div>
        <h1 className="mt-2">{c.title}</h1>
        <p className="prose-w mt-3">{c.why}</p>
      </div>
      <div className={`grid gap-3 ${same ? "" : "md:grid-cols-2"}`}>
        <Side x={a} />
        {!same && <Side x={b} />}
      </div>
      {ev.length > 0 && (
        <section className="card p-5">
          <h3>Цитаты, на которых держатся записи</h3>
          <EvidenceList ev={ev} />
        </section>
      )}
      {ids.length > 0 && ev.length === 0 && <p className="card border-amber/60 px-4 py-3">У этих записей нет ни одной цитаты: это предположения.</p>}
      {c.status !== "open" ? (
        <p className="card px-4 py-3">
          Решено: {c.note}
          {c.signed ? ` Подписал(а) ${c.signed.by}, ${fmtDate(c.signed.at)}.` : ""}
        </p>
      ) : (
        <DecisionForm
          action={signConflict.bind(null, planId, op.id, c.id)}
          signerName={user.name}
          fix={c.fix && fx ? { where: fx.where, label: fx.label, proposed: c.fix.proposed, rationale: c.fix.rationale } : undefined}
        />
      )}
    </div>
  );
}
