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
  const editable = [a, b].filter((x, i, arr) => x.editHref && arr.findIndex((y) => y.editHref === x.editHref) === i);
  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid grid-cols-1 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <i className={`dot dot-red ${c.status !== "open" ? "is-done" : ""}`} aria-hidden="true" />
            <span className={`lbl ${c.status === "open" ? "redc" : ""}`}>Решение за вами{c.kind ? ` · ${KIND[c.kind]}` : ""}</span>
          </div>
          <Link href={`/plans/${planId}/check?op=${op.id}`} className="btn btn-ghost btn-sm">
            Все вопросы проверки
          </Link>
        </div>
        <h1>{c.title}</h1>
        <p className="prose-w">{c.why}</p>
      </header>
      <div className="dcg">
        <div className="grid grid-cols-1 content-start gap-4">
          <div className={`grid grid-cols-1 gap-3 ${same ? "" : "md:grid-cols-2"}`}>
            <Side x={a} />
            {!same && <Side x={b} />}
          </div>
          {ev.length > 0 && (
            <section className="card card-p">
              <h3>Цитаты, на которых держатся записи</h3>
              <EvidenceList ev={ev} />
            </section>
          )}
          {ids.length > 0 && ev.length === 0 && <p className="note-warn">У этих записей нет ни одной цитаты: это предположения.</p>}
          {c.status === "open" && editable.length > 0 && (
            <section className="card card-p">
              <h3>Поправить записи самому</h3>
              <p className="cap mt-1">Откроется запись. После правки вернитесь сюда и подпишите исход «Я исправил записи сам».</p>
              <ul className="lvs" style={{ marginBottom: 0 }}>
                {editable.map((x) => (
                  <li key={x.editHref}>
                    <Link href={x.editHref!} className="link min-w-0 break-words">
                      {x.where}
                    </Link>
                    <em>{x.code}</em>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
        <aside className="dcg-side grid grid-cols-1 content-start gap-4">
          {c.status !== "open" ? (
            <div className="card card-p sign-card is-signed">
              <span className="lbl">Решено</span>
              <p className="mt-2 text-head">{c.note}</p>
              {c.signed && (
                <p className="cap mt-2">
                  Подписал(а) {c.signed.by}, {fmtDate(c.signed.at)}
                </p>
              )}
            </div>
          ) : (
            <DecisionForm
              action={signConflict.bind(null, planId, op.id, c.id)}
              signerName={user.name}
              fix={c.fix && fx ? { where: fx.where, label: fx.label, proposed: c.fix.proposed, rationale: c.fix.rationale } : undefined}
            />
          )}
        </aside>
      </div>
    </div>
  );
}
