import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { parseNum } from "@/lib/num";
import { PLATFORM_NAME } from "@/lib/platform";
import { i18n } from "@/i18n/server";
import { TOOLS } from "@/i18n/dict/tools";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(TOOLS);
  return { title: `${t("Контент")} · ${PLATFORM_NAME}` };
}

const FORMAT: Record<string, string> = { post: "Пост", article: "Статья", video: "Видео", short: "Короткое видео", case: "Кейс", email: "Письмо", webinar: "Вебинар или встреча" };
const WEEKS = 13;
const done = (s: string) => s === "approved" || s === "signed";

/** Контент: план публикаций на 13 недель из планов ASDIC™ на одном экране. Темы собираются внутри плана, на этапе «Взаимодействие». */
export default async function ContentPage({ searchParams }: PageProps<"/content">) {
  const user = await requireUser();
  const { t, tn } = await i18n(TOOLS);
  const sp = await searchParams;
  const plans = await db.select({ id: schema.plans.id, title: schema.plans.title, client: schema.plans.client, depth: schema.plans.depth }).from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const ids = plans.map((p) => p.id);
  const all = ids.length ? await db.select().from(schema.items).where(and(inArray(schema.items.planId, ids), eq(schema.items.sectionKey, "content_plan"))) : [];
  const filled = plans.filter((p) => all.some((i) => i.planId === p.id));
  const plan = filled.find((p) => p.id === sp.plan) ?? filled[0] ?? null;
  const rows = plan
    ? all
        .filter((i) => i.planId === plan.id)
        .map((i) => ({ id: i.id, week: Math.max(1, Math.round(parseNum(i.values.week) ?? 0)), topic: String(i.values.topic ?? ""), channel: String(i.values.channel ?? "").trim() || t("Без канала"), format: String(i.values.format ?? ""), message: String(i.values.message ?? ""), ok: done(i.reviewStatus), ai: i.origin.startsWith("ai") }))
        .sort((a, b) => a.week - b.week)
    : [];
  const weeks = Array.from({ length: Math.max(WEEKS, ...rows.map((r) => r.week)) }, (_, i) => rows.filter((r) => r.week === i + 1));
  const channels = [...new Set(rows.map((r) => r.channel))].map((c) => ({ name: c, n: rows.filter((r) => r.channel === c).length })).sort((a, b) => b.n - a.n);
  const accepted = rows.filter((r) => r.ok).length;
  const start = plans[0] ? `/plans/${plans[0].id}/interaction#content_plan` : "/start";

  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <b>{t("Контент")}</b>
          {plan && <span className="mut hidden truncate sm:inline" dir="auto">{plan.title}</span>}
        </div>
      </TopBar>
      <main className="page grid grid-cols-1 gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid grid-cols-1 gap-3">
            <span className="lbl">{t("План публикаций на 13 недель")}</span>
            <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">{t("Контент")}</h1>
            <p className="prose-w">
              {t("Одна главная публикация в неделю. Темы идут от проблем ниши, позиционирования и принципов продвижения, поэтому план собирается внутри ASDIC™, на этапе «Взаимодействие», а здесь его удобно читать целиком.")}
            </p>
          </div>
          {plan && (
            <Link href={`/plans/${plan.id}/interaction#content_plan`} className="btn btn-primary">
              {t("Открыть в плане")}
            </Link>
          )}
        </div>

        {filled.length > 1 && (
          <nav className="seg w-fit" aria-label={t("План")}>
            {filled.map((p) => (
              <Link key={p.id} href={`/content?plan=${p.id}`} aria-current={p.id === plan?.id ? "page" : undefined}>
                {p.title}
              </Link>
            ))}
          </nav>
        )}

        {!plan ? (
          <div className="empty">
            <span className="text-head">{t("Контент-плана пока нет")}</span>
            <span className="prose-w">
              {plans.length
                ? t("Он собирается в плане, на уровне «Контент-план на 90 дней». Этот уровень есть в глубокой стратегии: сначала нужны проблемы ниши и позиционирование, иначе темы будут случайными.")
                : t("Сначала нужен план: темы берутся из его записей, а не придумываются с нуля.")}
            </span>
            <Link href={start} className="btn">
              {plans.length ? t("Открыть уровень в плане") : t("Создать план")}
            </Link>
          </div>
        ) : (
          <div className="dcg !mt-0">
            <div className="grid grid-cols-1 gap-5">
              <section className="card card-p">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <span className="lbl">{t("Недели")}</span>
                  <span className="text-[14px] text-text">
                    {tn(rows.length, "{n} тема · принято {a}|{n} темы · принято {a}|{n} тем · принято {a}", { a: accepted })}
                  </span>
                </div>
                <div className="ln" style={{ "--v": `${rows.length ? Math.round((accepted / rows.length) * 100) : 0}%` } as React.CSSProperties}>
                  <i />
                </div>
                <ol className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {weeks.map((w, i) => (
                    <li key={i} className={`grid min-h-[92px] grid-cols-1 content-start gap-1.5 rounded-[10px] p-3 ${w.length ? "border border-line bg-panel-2" : "border border-dashed border-line-2"}`}>
                      <span className="lbl">{t("Неделя {n}", { n: i + 1 })}</span>
                      {w.length === 0 ? (
                        <span className="text-[14px] text-muted">{t("пусто")}</span>
                      ) : (
                        w.map((r) => (
                          <Link key={r.id} href={`/plans/${plan.id}/items/${r.id}`} className="text-[14px] leading-[19px] text-head hover:underline" dir="auto">
                            {r.topic || t("Без темы")}
                          </Link>
                        ))
                      )}
                    </li>
                  ))}
                </ol>
              </section>
              <section className="card overflow-hidden">
                <div className="tb-wrap max-sm:px-4">
                  <table className="tb tb-stack">
                    <thead>
                      <tr>
                        <th className="n">{t("Нед.")}</th>
                        <th>{t("Тема")}</th>
                        <th>{t("Канал")}</th>
                        <th>{t("Формат")}</th>
                        <th>{t("Состояние")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map((r) => (
                        <tr key={r.id}>
                          <td className="n" data-l={t("Неделя")}>{r.week}</td>
                          <td className="lead">
                            <Link href={`/plans/${plan.id}/items/${r.id}`} className="text-head hover:underline" dir="auto">
                              {r.topic || t("Без темы")}
                            </Link>
                            {r.message && <span className="mut block max-w-[52ch] text-[14px]" dir="auto">{r.message.slice(0, 140)}</span>}
                          </td>
                          <td dir="auto">{r.channel}</td>
                          <td>{FORMAT[r.format] ? t(FORMAT[r.format]) : "—"}</td>
                          <td>
                            <span className={`chip ${r.ok ? "chip-ok" : r.ai ? "chip-draft" : ""}`}>{r.ok ? t("Принято") : r.ai ? t("Черновик ИИ") : t("Не проверено")}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
            <aside className="dcg-side">
              <div className="card card-p">
                <span className="lbl">{t("Каналы")}</span>
                <ul className="lvs !mb-0">
                  {channels.map((c) => (
                    <li key={c.name}>
                      <span className="min-w-0 truncate" dir="auto">{c.name}</span>
                      <em>
                        {tn(c.n, "{n} тема|{n} темы|{n} тем")}
                      </em>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="card card-p grid grid-cols-1 gap-2">
                <span className="lbl">{t("Как читать")}</span>
                <p className="text-text">{t("Плотная плитка означает неделю с темой, пунктир означает пустую неделю. «Черновик ИИ» предложил ИИ, «Принято» проверил человек.")}</p>
              </div>
            </aside>
          </div>
        )}
      </main>
    </>
  );
}
