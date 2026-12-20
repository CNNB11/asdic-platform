import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { ROLES } from "@/method/asdic";
import { PLATFORM_NAME } from "@/lib/platform";

export const metadata: Metadata = { title: `Команда · ${PLATFORM_NAME}` };

/** Команда: роли по всем планам на одном экране. Видно, в каком плане на роль назначены действия, а человека нет. */
export default async function TeamOverviewPage() {
  const user = await requireUser();
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const ids = plans.map((p) => p.id);
  const actions = ids.length ? await db.select({ planId: schema.items.planId, values: schema.items.values }).from(schema.items).where(and(inArray(schema.items.planId, ids), eq(schema.items.sectionKey, "action_plan"))) : [];
  const rows = plans.map((p) => {
    const team = p.team ?? [];
    const roles = [...ROLES.map((r) => ({ key: r.value, label: r.label })), ...team.filter((r) => r.key.startsWith("custom_")).map((r) => ({ key: r.key, label: r.label }))];
    const mine = actions.filter((a) => a.planId === p.id);
    const have = roles.filter((r) => team.find((t) => t.key === r.key)?.status === "have");
    const gaps = roles.filter((r) => mine.some((a) => a.values.owner === r.key) && team.find((t) => t.key === r.key)?.status !== "have");
    return { p, total: roles.length, have: have.length, gaps, marked: roles.filter((r) => team.find((t) => t.key === r.key)?.status).length };
  });
  const gapsAll = rows.reduce((n, r) => n + r.gaps.length, 0);
  const unmarked = rows.filter((r) => r.marked === 0).length;

  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <b>Команда</b>
        </div>
      </TopBar>
      <main className="page grid grid-cols-1 gap-6">
        <div className="grid grid-cols-1 gap-3">
          <span className="lbl">Роли по всем планам</span>
          <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Команда</h1>
          <p className="prose-w">
            Действия плана назначаются на роль, а не на имя. Здесь видно, в каком плане на роль уже назначены действия, а закрыть её некем. Сами роли отмечаются внутри плана.
          </p>
        </div>

        {plans.length === 0 ? (
          <div className="empty">
            <span className="text-head">Планов пока нет</span>
            <span className="prose-w">Команда собирается под план: сначала создайте его.</span>
            <Link href="/start" className="btn">
              Создать план
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="card card-p">
                <span className="lbl">Планов</span>
                <b className="kpi mt-2 text-head">{plans.length}</b>
                <span className="text-[14px] text-text">в вашем кабинете</span>
              </div>
              <div className="card card-p">
                <span className="lbl">Ролей не хватает</span>
                <b className="kpi mt-2 text-head">{gapsAll}</b>
                <span className="text-[14px] text-text">{gapsAll ? "на них уже назначены действия" : "дыр под действия планов нет"}</span>
              </div>
              <div className="card card-p">
                <span className="lbl">Команда не отмечена</span>
                <b className="kpi mt-2 text-head">{unmarked}</b>
                <span className="text-[14px] text-text">{unmarked === 1 ? "план без ответа о ролях" : "планов без ответа о ролях"}</span>
              </div>
            </div>
            <section className="card overflow-hidden">
              <div className="tb-wrap px-3">
                <table className="tb tb-stack">
                  <thead>
                    <tr>
                      <th>План</th>
                      <th>Роли есть</th>
                      <th>Не хватает под действия</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.p.id}>
                        <td>
                          <Link href={`/plans/${r.p.id}`} className="text-head hover:underline">
                            {r.p.title}
                          </Link>
                          {r.p.client ? <span className="mut block text-[14px]">{r.p.client}</span> : null}
                        </td>
                        <td className="wide" data-l="Роли есть">
                          <span className="num text-head">
                            {r.have} из {r.total}
                          </span>
                          <div className="ln" style={{ "--v": `${r.total ? Math.round((r.have / r.total) * 100) : 0}%` } as React.CSSProperties}>
                            <i />
                          </div>
                        </td>
                        <td data-l="Не хватает">{r.marked === 0 ? <span className="mut">роли ещё не отмечены</span> : r.gaps.length ? r.gaps.map((g) => g.label).join(", ") : <span className="mut">всё закрыто</span>}</td>
                        <td className="n end">
                          <Link href={`/plans/${r.p.id}/team`} className="btn btn-sm">
                            Команда плана
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}
        <p className="cap">Приглашать коллег в кабинет и делить доступ по планам пока нельзя: кабинет ведёт один человек.</p>
      </main>
    </>
  );
}
