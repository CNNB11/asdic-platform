import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { ROLES } from "@/method/asdic";
import { PLATFORM_NAME } from "@/lib/platform";
import { i18n } from "@/i18n/server";
import { makeT } from "@/i18n/core";
import { MORE } from "@/i18n/dict/more";
import { METHOD } from "@/i18n/dict/method";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(MORE);
  return { title: `${t("Команда")} · ${PLATFORM_NAME}` };
}

/** Команда: роли по всем планам на одном экране. Видно, в каком плане на роль назначены действия, а человека нет. */
export default async function TeamOverviewPage() {
  const user = await requireUser();
  const { t, tn, lang } = await i18n(MORE);
  const tm = makeT(lang, METHOD);
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const ids = plans.map((p) => p.id);
  const actions = ids.length ? await db.select({ planId: schema.items.planId, values: schema.items.values }).from(schema.items).where(and(inArray(schema.items.planId, ids), eq(schema.items.sectionKey, "action_plan"))) : [];
  const rows = plans.map((p) => {
    const team = p.team ?? [];
    const roles = [...ROLES.map((r) => ({ key: r.value, label: tm(r.label) })), ...team.filter((r) => r.key.startsWith("custom_")).map((r) => ({ key: r.key, label: r.label }))];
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
          <b>{t("Команда")}</b>
        </div>
      </TopBar>
      <main className="page grid grid-cols-1 gap-6">
        <div className="grid grid-cols-1 gap-3">
          <span className="lbl">{t("Роли по всем планам")}</span>
          <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">{t("Команда")}</h1>
          <p className="prose-w">
            {t("Действия плана назначаются на роль, а не на имя. Здесь видно, в каком плане на роль уже назначены действия, а закрыть её некем. Сами роли отмечаются внутри плана.")}
          </p>
        </div>

        {plans.length === 0 ? (
          <div className="empty">
            <span className="text-head">{t("Планов пока нет")}</span>
            <span className="prose-w">{t("Команда собирается под план: сначала создайте его.")}</span>
            <Link href="/start" className="btn">
              {t("Создать план")}
            </Link>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div className="card card-p">
                <span className="lbl">{t("Планов")}</span>
                <b className="kpi mt-2 text-head">{plans.length}</b>
                <span className="text-[14px] text-text">{t("в вашем кабинете")}</span>
              </div>
              <div className="card card-p">
                <span className="lbl">{t("Ролей не хватает")}</span>
                <b className="kpi mt-2 text-head">{gapsAll}</b>
                <span className="text-[14px] text-text">{t(gapsAll ? "на них уже назначены действия" : "дыр под действия планов нет")}</span>
              </div>
              <div className="card card-p">
                <span className="lbl">{t("Команда не отмечена")}</span>
                <b className="kpi mt-2 text-head">{unmarked}</b>
                <span className="text-[14px] text-text">{tn(unmarked, "план без ответа о ролях|плана без ответа о ролях|планов без ответа о ролях")}</span>
              </div>
            </div>
            <section className="card overflow-hidden">
              <div className="tb-wrap px-3">
                <table className="tb tb-stack">
                  <thead>
                    <tr>
                      <th>{t("План")}</th>
                      <th>{t("Роли есть")}</th>
                      <th>{t("Не хватает под действия")}</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r) => (
                      <tr key={r.p.id}>
                        <td>
                          <Link href={`/plans/${r.p.id}`} className="text-head hover:underline" dir="auto">
                            {r.p.title}
                          </Link>
                          {r.p.client ? <span className="mut block text-[14px]" dir="auto">{r.p.client}</span> : null}
                        </td>
                        <td className="wide" data-l={t("Роли есть")}>
                          <span className="num text-head">
                            {t("{a} из {b}", { a: r.have, b: r.total })}
                          </span>
                          <div className="ln" style={{ "--v": `${r.total ? Math.round((r.have / r.total) * 100) : 0}%` } as React.CSSProperties}>
                            <i />
                          </div>
                        </td>
                        <td data-l={t("Не хватает")}>{r.marked === 0 ? <span className="mut">{t("роли ещё не отмечены")}</span> : r.gaps.length ? <span dir="auto">{r.gaps.map((g) => g.label).join(lang === "ar" ? "، " : ", ")}</span> : <span className="mut">{t("всё закрыто")}</span>}</td>
                        <td className="n end">
                          <Link href={`/plans/${r.p.id}/team`} className="btn btn-sm">
                            {t("Команда плана")}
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
        <p className="cap">{t("Приглашать коллег в кабинет и делить доступ по планам пока нельзя: кабинет ведёт один человек.")}</p>
      </main>
    </>
  );
}
