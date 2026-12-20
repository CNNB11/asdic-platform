import { desc, gte, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/admin";
import { TopBar } from "@/components/TopBar";
import { AdminTabs } from "@/components/AdminTabs";
import { fmtDate } from "@/components/ui";

const usd = (n: number) => `$${n.toFixed(n < 1 ? 4 : 2)}`;
const STATUS: Record<string, string> = { applied: "принято", discarded: "отклонено", ready: "ждёт", failed: "ошибка", running: "идёт" };

export default async function AiLogPage({ searchParams }: PageProps<"/admin/ai">) {
  const user = await requireAdmin();
  const sp = await searchParams;
  const days = Math.min(90, Math.max(1, Number(sp.days ?? 7) || 7));
  const since = new Date(Date.now() - days * 864e5);

  const byKind = await db
    .select({
      kind: schema.aiCalls.kind,
      calls: sql<number>`count(*)::int`,
      errors: sql<number>`count(${schema.aiCalls.error})::int`,
      input: sql<number>`coalesce(sum(${schema.aiCalls.inputTokens}),0)::int`,
      output: sql<number>`coalesce(sum(${schema.aiCalls.outputTokens}),0)::int`,
      cacheRead: sql<number>`coalesce(sum(${schema.aiCalls.cacheReadTokens}),0)::int`,
      searches: sql<number>`coalesce(sum(${schema.aiCalls.webSearches}),0)::int`,
      cost: sql<number>`coalesce(sum(${schema.aiCalls.costUsd}::numeric),0)::float`,
      avgMs: sql<number>`coalesce(avg(${schema.aiCalls.durationMs}),0)::int`,
    })
    .from(schema.aiCalls)
    .where(gte(schema.aiCalls.createdAt, since))
    .groupBy(schema.aiCalls.kind);

  const outcomes = await db
    .select({ kind: schema.aiOps.kind, status: schema.aiOps.status, n: sql<number>`count(*)::int` })
    .from(schema.aiOps)
    .where(gte(schema.aiOps.createdAt, since))
    .groupBy(schema.aiOps.kind, schema.aiOps.status);

  const calls = await db.select().from(schema.aiCalls).where(gte(schema.aiCalls.createdAt, since)).orderBy(desc(schema.aiCalls.createdAt)).limit(200);
  const total = byKind.reduce((a, k) => ({ calls: a.calls + k.calls, cost: a.cost + k.cost, errors: a.errors + k.errors }), { calls: 0, cost: 0, errors: 0 });

  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <span>Управление</span>
          <span className="dim">/</span>
          <b className="truncate">Журнал ИИ</b>
        </div>
      </TopBar>
      <main className="page grid grid-cols-1 gap-6">
        <AdminTabs />
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="text-[32px] leading-[38px]">Журнал вызовов ИИ</h1>
          <nav className="seg" aria-label="Период">
            {[1, 7, 30, 90].map((d) => (
              <a key={d} href={`?days=${d}`} aria-current={d === days ? "page" : undefined}>
                {d} дн.
              </a>
            ))}
          </nav>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Stat label="Вызовов" value={String(total.calls)} />
          <Stat label="Стоимость" value={usd(total.cost)} />
          <Stat label="Ошибок" value={`${total.errors}${total.calls ? ` (${Math.round((total.errors / total.calls) * 100)}%)` : ""}`} />
        </div>

        <section className="card overflow-hidden">
          <div className="card-p !pb-2">
            <span className="lbl">По операциям</span>
          </div>
          <div className="tb-wrap px-3">
            <table className="tb !min-w-[980px]">
              <thead>
                <tr>
                  {["Операция", "Вызовов", "Ошибок", "Вход", "Выход", "Из кэша", "Поисков", "Стоимость", "Среднее время", "Итог для человека"].map((h) => (
                    <th key={h}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {byKind.map((k) => (
                  <tr key={k.kind}>
                    <td className="text-head">{k.kind}</td>
                    <td>{k.calls}</td>
                    <td>{k.errors}</td>
                    <td>{k.input.toLocaleString("ru-RU")}</td>
                    <td>{k.output.toLocaleString("ru-RU")}</td>
                    <td>{k.cacheRead.toLocaleString("ru-RU")}</td>
                    <td>{k.searches}</td>
                    <td>{usd(k.cost)}</td>
                    <td>{(k.avgMs / 1000).toFixed(1)} с</td>
                    <td>
                      {outcomes
                        .filter((o) => o.kind === k.kind)
                        .map((o) => `${STATUS[o.status] ?? o.status}: ${o.n}`)
                        .join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-3">
          <span className="lbl">Последние вызовы</span>
          <div className="grid grid-cols-1 gap-2">
            {calls.map((c) => (
              <details key={c.id} className="card px-4 py-3">
                <summary className="flex cursor-pointer flex-wrap items-center gap-x-4 gap-y-1 text-[14px]">
                  <span className="mut w-36">{fmtDate(c.createdAt)}</span>
                  <span className="text-head">{c.kind}</span>
                  <span className="cap">{c.step}</span>
                  <span>{c.model}</span>
                  <span>
                    {c.inputTokens}/{c.outputTokens} ток.
                  </span>
                  <span>{usd(Number(c.costUsd))}</span>
                  <span>{(c.durationMs / 1000).toFixed(1)} с</span>
                  {c.error ? <span className="chip !border-head text-head">ошибка</span> : <span className="cap">{c.stopReason}</span>}
                  <span className="cap">промпт {c.promptVersion}</span>
                </summary>
                {c.error && <p className="note-err mt-3">{c.error}</p>}
                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <pre className="max-h-80 overflow-auto rounded-lg bg-panel-2 p-3 text-xs whitespace-pre-wrap">{c.requestPreview}</pre>
                  <pre className="max-h-80 overflow-auto rounded-lg bg-panel-2 p-3 text-xs whitespace-pre-wrap">{c.responsePreview}</pre>
                </div>
                <p className="cap mt-2">
                  План {c.planId ?? "—"} · операция {c.opId ?? "—"}
                </p>
              </details>
            ))}
            {calls.length === 0 && <div className="empty">За период вызовов нет.</div>}
          </div>
        </section>
      </main>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="card card-p">
      <span className="lbl">{label}</span>
      <span className="kpi mt-2 text-head">{value}</span>
    </div>
  );
}
