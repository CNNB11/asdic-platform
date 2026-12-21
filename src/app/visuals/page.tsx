import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { fmtDate } from "@/components/ui";
import { PLATFORM_NAME } from "@/lib/platform";
import { i18n } from "@/i18n/server";
import { TOOLS } from "@/i18n/dict/tools";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(TOOLS);
  return { title: `${t("Визуалы")} · ${PLATFORM_NAME}` };
}

const KIND: Record<string, string> = { moodboard: "Бренд-борд", concept: "Концепт бренда", ad: "Рекламный креатив", social: "Пост или обложка", site: "Первый экран сайта" };
const VERDICT: Record<string, string> = { new: "Ждёт решения", accepted: "Принято", base: "Основа для дизайнера", rejected: "Отклонено" };
const RATIO: Record<string, string> = { "1:1": "1 / 1", "4:5": "4 / 5", "9:16": "9 / 16", "16:9": "16 / 9" };

/** Визуалы: все бренд-борды и макеты из планов на одном экране. Сами визуалы делаются внутри плана, на этапе «Дизайн». */
export default async function VisualsPage() {
  const user = await requireUser();
  const { t, tn, lang } = await i18n(TOOLS);
  const plans = await db.select({ id: schema.plans.id, title: schema.plans.title, client: schema.plans.client }).from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const ids = plans.map((p) => p.id);
  const concepts = ids.length ? await db.select().from(schema.items).where(and(inArray(schema.items.planId, ids), eq(schema.items.sectionKey, "visuals"))).orderBy(desc(schema.items.updatedAt)) : [];
  const brand = ids.length ? await db.select().from(schema.items).where(and(inArray(schema.items.planId, ids), eq(schema.items.sectionKey, "brand"))) : [];
  const pics = ids.length
    ? await db
        .select({ id: schema.visuals.id, planId: schema.visuals.planId, itemId: schema.visuals.itemId, mime: schema.visuals.mime, aspect: schema.visuals.aspect, verdict: schema.visuals.verdict, createdAt: schema.visuals.createdAt })
        .from(schema.visuals)
        .where(inArray(schema.visuals.planId, ids))
        .orderBy(desc(schema.visuals.createdAt))
    : [];
  const withWork = plans.filter((p) => concepts.some((c) => c.planId === p.id) || brand.some((b) => b.planId === p.id));
  const start = plans[0] ? `/plans/${plans[0].id}/design#visuals` : "/start";
  const waiting = pics.filter((v) => v.verdict === "new").length;

  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <b>{t("Визуалы")}</b>
          <span className="mut num">{pics.length}</span>
        </div>
      </TopBar>
      <main className="page grid grid-cols-1 gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid grid-cols-1 gap-3">
            <span className="lbl">{t("Бренд-борды и макеты")}</span>
            <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">{t("Визуалы")}</h1>
            <p className="prose-w">
              {t("Палитра, шрифт, знак и макеты под ваши каналы. Визуал опирается на утверждённые записи плана: сегмент, позиционирование и большую идею. Поэтому он делается внутри плана, на этапе «Дизайн», а здесь собрано всё готовое.")}
            </p>
          </div>
          <Link href={start} className="btn btn-primary">
            {plans.length ? t("Сделать визуал в плане") : t("Начать с плана")}
          </Link>
        </div>

        {waiting > 0 && (
          <div className="banner">
            <span className="dot dot-yellow" />
            <span>
              {tn(waiting, "{n} вариант ждёт вашего решения: принять, взять как основу для дизайнера или отклонить.|{n} варианта ждут вашего решения: принять, взять как основу для дизайнера или отклонить.|{n} вариантов ждут вашего решения: принять, взять как основу для дизайнера или отклонить.")}
            </span>
          </div>
        )}

        {withWork.length === 0 ? (
          <div className="empty">
            <span className="text-head">{t("Визуалов пока нет")}</span>
            <span className="prose-w">
              {plans.length
                ? t("Откройте в плане уровень «Визуальные концепции»: бриф соберётся из утверждённых записей, а ИИ сверстает бренд-борд или макет. Цену вы увидите до запуска.")
                : t("Сначала нужен план: без сегмента и позиционирования визуал получится случайным.")}
            </span>
            <Link href={start} className="btn">
              {plans.length ? t("Открыть «Визуальные концепции»") : t("Создать план")}
            </Link>
          </div>
        ) : (
          withWork.map((p) => {
            const cs = concepts.filter((c) => c.planId === p.id);
            const bs = brand.filter((b) => b.planId === p.id);
            return (
              <section key={p.id} className="grid grid-cols-1 gap-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="text-[22px] leading-[28px]" dir="auto">
                    {p.title}
                    {p.client ? <span className="mut"> · <bdi>{p.client}</bdi></span> : null}
                  </h2>
                  <Link href={`/plans/${p.id}/design#visuals`} className="link text-[14.5px]">
                    {t("Открыть в плане")}
                  </Link>
                </div>
                <div className="dcg">
                  <div className="grid grid-cols-1 gap-4">
                    {cs.length === 0 && <div className="empty">{t("В этом плане выбран бренд, но визуальных концепций ещё нет.")}</div>}
                    {cs.map((c) => {
                      const mine = pics.filter((v) => v.itemId === c.id);
                      return (
                        <div key={c.id} className="card card-p grid grid-cols-1 gap-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                              <span className="lbl">{t(KIND[String(c.values.kind)] ?? "Визуал")}</span>
                              <h3 className="mt-1 text-head" dir="auto">{String(c.values.name || t("Без названия"))}</h3>
                            </div>
                            <Link href={`/plans/${p.id}/items/${c.id}#visuals`} className="btn btn-sm">
                              {mine.length ? t("Открыть и решить") : t("Сверстать")}
                            </Link>
                          </div>
                          {mine.length === 0 ? (
                            <p className="text-text">{t("Бриф готов, вариантов пока нет.")}</p>
                          ) : (
                            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                              {mine.slice(0, 8).map((v) => (
                                <li key={v.id} className={`grid grid-cols-1 content-start gap-2 ${v.verdict === "rejected" ? "opacity-50" : ""}`}>
                                  <Link href={`/plans/${p.id}/items/${c.id}#visuals`} className="block overflow-hidden rounded-[10px] border border-line bg-panel-2" style={{ aspectRatio: v.mime === "text/html" ? "4 / 3" : (RATIO[v.aspect] ?? "1 / 1") }}>
                                    {v.mime === "text/html" ? (
                                      <span className="grid h-full place-items-center p-3 text-center text-[14px] text-text">{t("Бренд-борд · откроется целиком")}</span>
                                    ) : (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img src={`/api/plans/${p.id}/visuals/${v.id}`} alt={t("Вариант от {date}", { date: fmtDate(v.createdAt, lang) })} loading="lazy" className="h-full w-full object-cover" />
                                    )}
                                  </Link>
                                  <span className={`chip w-fit ${v.verdict === "accepted" || v.verdict === "base" ? "chip-ok" : ""}`}>{VERDICT[v.verdict] ? t(VERDICT[v.verdict]) : v.verdict}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          {mine.length > 8 && <span className="cap">{t("Показаны последние 8 из {n}.", { n: mine.length })}</span>}
                        </div>
                      );
                    })}
                  </div>
                  <aside className="dcg-side grid grid-cols-1 content-start gap-4">
                    <div className="card card-p">
                      <span className="lbl">{t("Бренд в плане")}</span>
                      {bs.length === 0 ? (
                        <p className="mt-2 text-text">{t("Палитра и шрифт ещё не выбраны. Их можно взять прямо с бренд-борда: у каждого варианта есть кнопка «Взять в план».")}</p>
                      ) : (
                        <ul className="lvs !mb-0">
                          {bs.slice(0, 8).map((b) => (
                            <li key={b.id}>
                              <Link href={`/plans/${p.id}/items/${b.id}`} className="min-w-0 truncate hover:text-head" dir="auto">
                                {String(b.values.name || t("Элемент"))}
                              </Link>
                              <em>{b.reviewStatus === "approved" || b.reviewStatus === "signed" ? t("принято") : t("черновик")}</em>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </aside>
                </div>
              </section>
            );
          })
        )}
      </main>
    </>
  );
}
