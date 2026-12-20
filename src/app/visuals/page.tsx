import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { fmtDate } from "@/components/ui";
import { PLATFORM_NAME } from "@/lib/platform";

export const metadata: Metadata = { title: `Визуалы · ${PLATFORM_NAME}` };

const KIND: Record<string, string> = { moodboard: "Бренд-доска", concept: "Концепт бренда", ad: "Рекламный креатив", social: "Пост или обложка", site: "Первый экран сайта" };
const VERDICT: Record<string, string> = { new: "Ждёт решения", accepted: "Принято", base: "Основа для дизайнера", rejected: "Отклонено" };
const RATIO: Record<string, string> = { "1:1": "1 / 1", "4:5": "4 / 5", "9:16": "9 / 16", "16:9": "16 / 9" };

/** Визуалы: все бренд-доски и макеты из планов на одном экране. Сами визуалы делаются внутри плана, на этапе «Дизайн». */
export default async function VisualsPage() {
  const user = await requireUser();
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
  const start = plans[0] ? `/plans/${plans[0].id}/s/visuals` : "/start";
  const waiting = pics.filter((v) => v.verdict === "new").length;

  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <b>Визуалы</b>
          <span className="mut num">{pics.length}</span>
        </div>
      </TopBar>
      <main className="page grid grid-cols-1 gap-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="grid grid-cols-1 gap-3">
            <span className="lbl">Бренд-доски и макеты</span>
            <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Визуалы</h1>
            <p className="prose-w">
              Палитра, шрифт, знак и макеты под ваши каналы. Визуал опирается на утверждённые записи плана: сегмент, позиционирование и большую идею. Поэтому он делается внутри плана, на этапе «Дизайн», а здесь собрано всё готовое.
            </p>
          </div>
          <Link href={start} className="btn btn-primary">
            {plans.length ? "Сделать визуал в плане" : "Начать с плана"}
          </Link>
        </div>

        {waiting > 0 && (
          <div className="banner">
            <span className="dot dot-yellow" />
            <span>
              {waiting} {waiting === 1 ? "вариант ждёт" : "вариантов ждут"} вашего решения: принять, взять как основу для дизайнера или отклонить.
            </span>
          </div>
        )}

        {withWork.length === 0 ? (
          <div className="empty">
            <span className="text-head">Визуалов пока нет</span>
            <span className="prose-w">
              {plans.length
                ? "Откройте в плане уровень «Визуальные концепции»: бриф соберётся из утверждённых записей, а ИИ сверстает бренд-доску или макет. Цену вы увидите до запуска."
                : "Сначала нужен план: без сегмента и позиционирования визуал получится случайным."}
            </span>
            <Link href={start} className="btn">
              {plans.length ? "Открыть «Визуальные концепции»" : "Создать план"}
            </Link>
          </div>
        ) : (
          withWork.map((p) => {
            const cs = concepts.filter((c) => c.planId === p.id);
            const bs = brand.filter((b) => b.planId === p.id);
            return (
              <section key={p.id} className="grid grid-cols-1 gap-4">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <h2 className="text-[22px] leading-[28px]">
                    {p.title}
                    {p.client ? <span className="mut"> · {p.client}</span> : null}
                  </h2>
                  <Link href={`/plans/${p.id}/s/visuals`} className="link text-[14.5px]">
                    Открыть в плане
                  </Link>
                </div>
                <div className="dcg">
                  <div className="grid grid-cols-1 gap-4">
                    {cs.length === 0 && <div className="empty">В этом плане выбран бренд, но визуальных концепций ещё нет.</div>}
                    {cs.map((c) => {
                      const mine = pics.filter((v) => v.itemId === c.id);
                      return (
                        <div key={c.id} className="card card-p grid grid-cols-1 gap-4">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="min-w-0">
                              <span className="lbl">{KIND[String(c.values.kind)] ?? "Визуал"}</span>
                              <h3 className="mt-1 text-head">{String(c.values.name || "Без названия")}</h3>
                            </div>
                            <Link href={`/plans/${p.id}/items/${c.id}#visuals`} className="btn btn-sm">
                              {mine.length ? "Открыть и решить" : "Сверстать"}
                            </Link>
                          </div>
                          {mine.length === 0 ? (
                            <p className="text-text">Бриф готов, вариантов пока нет.</p>
                          ) : (
                            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                              {mine.slice(0, 8).map((v) => (
                                <li key={v.id} className={`grid grid-cols-1 content-start gap-2 ${v.verdict === "rejected" ? "opacity-50" : ""}`}>
                                  <Link href={`/plans/${p.id}/items/${c.id}#visuals`} className="block overflow-hidden rounded-[10px] border border-line bg-panel-2" style={{ aspectRatio: v.mime === "text/html" ? "4 / 3" : (RATIO[v.aspect] ?? "1 / 1") }}>
                                    {v.mime === "text/html" ? (
                                      <span className="grid h-full place-items-center p-3 text-center text-[14px] text-text">Бренд-доска · откроется целиком</span>
                                    ) : (
                                      // eslint-disable-next-line @next/next/no-img-element
                                      <img src={`/api/plans/${p.id}/visuals/${v.id}`} alt={`Вариант от ${fmtDate(v.createdAt)}`} loading="lazy" className="h-full w-full object-cover" />
                                    )}
                                  </Link>
                                  <span className={`chip w-fit ${v.verdict === "accepted" || v.verdict === "base" ? "chip-ok" : ""}`}>{VERDICT[v.verdict] ?? v.verdict}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                          {mine.length > 8 && <span className="cap">Показаны последние 8 из {mine.length}.</span>}
                        </div>
                      );
                    })}
                  </div>
                  <aside className="dcg-side grid grid-cols-1 content-start gap-4">
                    <div className="card card-p">
                      <span className="lbl">Бренд в плане</span>
                      {bs.length === 0 ? (
                        <p className="mt-2 text-text">Палитра и шрифт ещё не выбраны. Их можно взять прямо с бренд-доски: у каждого варианта есть кнопка «Взять в план».</p>
                      ) : (
                        <ul className="lvs !mb-0">
                          {bs.slice(0, 8).map((b) => (
                            <li key={b.id}>
                              <Link href={`/plans/${p.id}/items/${b.id}`} className="min-w-0 truncate hover:text-head">
                                {String(b.values.name || "Элемент")}
                              </Link>
                              <em>{b.reviewStatus === "approved" || b.reviewStatus === "signed" ? "принято" : "черновик"}</em>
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
