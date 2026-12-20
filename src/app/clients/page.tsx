import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { groupClients, plural, workQueue } from "@/lib/queue";
import { tierOf } from "@/lib/billing/tiers";
import { PLATFORM_NAME } from "@/lib/platform";
import { TopBar } from "@/components/TopBar";
import { PathLine, Waits } from "@/components/PlanTable";
import { fmtDate } from "@/components/ui";

export const metadata: Metadata = { title: `Клиенты · ${PLATFORM_NAME}` };

/** Сколько клиентов рассчитан вести тариф консультанта: дальше подсказываем про больший тариф */
const CONSULTANT_CLIENTS = 10;

/** Клиенты консультанта: список, который выдерживает сорок строк. Сначала те, где ждут человека. */
export default async function ClientsPage({ searchParams }: PageProps<"/clients">) {
  const sp = await searchParams;
  const user = await requireUser();
  const tier = tierOf(user.tier);
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const { briefs } = await workQueue(plans, 200);
  const all = groupClients(briefs).sort((a, b) => Number(b.red + b.yellow > 0) - Number(a.red + a.yellow > 0));
  const mine = all.filter((c) => c.red + c.yellow > 0);
  const stale = all.filter((c) => c.lead.idleDays > 14);
  const view = sp.f === "me" ? mine : sp.f === "stale" ? stale : all;
  const q = typeof sp.q === "string" ? sp.q.trim().toLowerCase() : "";
  const rows = q ? view.filter((c) => c.name.toLowerCase().includes(q)) : view;
  const tab = (f: string | null, label: string, n: number) => (
    <Link href={f ? `/clients?f=${f}` : "/clients"} aria-current={(sp.f ?? null) === f ? "page" : undefined}>
      {label} {n}
    </Link>
  );
  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <b>Клиенты</b>
          <span className="mut num">{all.length}</span>
        </div>
      </TopBar>
      <main className="page">
        <div className="flex flex-wrap items-center gap-3">
          <nav className="seg" aria-label="Отбор">
            {tab(null, "Все", all.length)}
            {tab("me", "Ждут меня", mine.length)}
            {tab("stale", "Без движения", stale.length)}
          </nav>
          <span className="flex-1" />
          <form className="flex gap-2">
            {typeof sp.f === "string" && <input type="hidden" name="f" value={sp.f} />}
            <input name="q" defaultValue={q} className="field" style={{ minHeight: 36, width: 220, padding: "6px 12px" }} placeholder="Найти клиента" aria-label="Найти клиента" />
          </form>
          <Link href="/plans#new" className="btn btn-primary btn-sm">
            Новый клиент
          </Link>
        </div>
        {rows.length === 0 ? (
          <div className="empty mt-6">
            <span>{all.length ? "Никого не нашлось" : "Клиентов пока нет"}</span>
            <span className="text-[14.5px]">{all.length ? "Измените отбор или строку поиска." : "Клиент появится здесь, когда вы создадите для него первый план."}</span>
            {!all.length && (
              <Link href="/plans#new" className="btn btn-primary">
                Создать план клиенту
              </Link>
            )}
          </div>
        ) : (
          <div className="tb-wrap mt-4">
            <table className="tb tb-stack">
              <thead>
                <tr>
                  <th>Клиент</th>
                  <th style={{ width: "28%" }}>Путь</th>
                  <th>Ждёт</th>
                  <th className="n">Планов</th>
                  <th className="n">Изменён</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => (
                  <tr key={c.name}>
                    <td className="max-w-[300px]">
                      <Link href={`/clients/${encodeURIComponent(c.name)}`} className="block truncate hover:underline" title={c.name}>
                        {c.name}
                      </Link>
                      <div className="mut truncate text-[14px]">
                        этап {c.lead.letter} · {c.lead.stageTitle}
                      </div>
                    </td>
                    <td className="wide">
                      <PathLine b={c.lead} />
                    </td>
                    <td>
                      <Waits red={c.red} yellow={c.yellow} />
                    </td>
                    <td className="n" data-l="Планов">{c.plans.length}</td>
                    <td className="n mut">{fmtDate(c.lead.plan.updatedAt)}</td>
                    <td className="n end">
                      <Link href={`/clients/${encodeURIComponent(c.name)}`} className="btn btn-sm">
                        Открыть
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="mut mt-4 flex flex-wrap gap-2 text-[14px]">
          <span>
            Показано {rows.length} из {all.length} {plural(all.length, "клиента", "клиентов", "клиентов")}
          </span>
          <span className="flex-1" />
          {tier.key === "consultant" && all.length > CONSULTANT_CLIENTS && (
            <span>Тариф Консультант рассчитан на {CONSULTANT_CLIENTS} клиентов. Для большего числа готовится тариф Агентство.</span>
          )}
          {tier.key !== "consultant" && (
            <Link href="/billing" className="link">
              Кабинет клиентов входит в тариф Консультант
            </Link>
          )}
        </div>
      </main>
    </>
  );
}
