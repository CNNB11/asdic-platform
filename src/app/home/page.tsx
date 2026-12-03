import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { planClosures, planItems } from "@/lib/data";
import { planProgress } from "@/lib/progress";
import { getMethod, methodForDepth } from "@/method";
import { tierOf } from "@/lib/billing/tiers";
import { PLATFORM_NAME } from "@/lib/platform";
import { TopBar } from "@/components/TopBar";
import { TOOL_THEME, ToolCover, type ToolKey } from "@/components/ToolCovers";
import { Asdic, fmtDate } from "@/components/ui";

export const metadata: Metadata = { title: `Главная · ${PLATFORM_NAME}` };

const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10, m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};

/** Главный экран после входа: «продолжить, где остановились» и плитки инструментов. Каждый инструмент работает сам и вместе с ASDIC™. */
export default async function HomePage() {
  const user = await requireUser();
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const surveys = await db.select().from(schema.surveys).where(eq(schema.surveys.ownerId, user.id)).orderBy(desc(schema.surveys.updatedAt));
  const planIds = plans.map((p) => p.id);
  const surveyIds = surveys.map((s) => s.id);
  const [{ n: answers }] = surveyIds.length
    ? await db.select({ n: count() }).from(schema.surveyResponses).where(and(inArray(schema.surveyResponses.surveyId, surveyIds), isNotNull(schema.surveyResponses.completedAt)))
    : [{ n: 0 }];
  const [{ n: boards }] = planIds.length ? await db.select({ n: count() }).from(schema.visuals).where(inArray(schema.visuals.planId, planIds)) : [{ n: 0 }];

  // Последний план: текущий этап и сколько записей ждут проверки
  const last = plans[0];
  let lastInfo: { stage: string; stageKey: string; done: string[]; toReview: number } | null = null;
  if (last) {
    const items = await planItems(last.id);
    const prog = planProgress(methodForDepth(getMethod(last.methodKey), last.depth), items, await planClosures(last.id));
    lastInfo = {
      stage: prog.current.stage.title,
      stageKey: prog.current.stage.key,
      done: prog.stages.filter((s) => s.closure).map((s) => s.stage.key),
      toReview: items.filter((i) => i.reviewStatus === "unreviewed").length,
    };
  }
  const lastSurvey = surveys[0];
  const continueSurvey = lastSurvey && (!last || lastSurvey.updatedAt > last.updatedAt);
  const tier = tierOf(user.tier);
  const recent = [
    ...plans.slice(0, 3).map((p) => ({ at: p.updatedAt, title: `План «${p.title}»`, kind: "Стратегия", href: `/plans/${p.id}` })),
    ...surveys.slice(0, 3).map((s) => ({ at: s.updatedAt, title: `Анкета «${s.title}»`, kind: "Анкеты", href: `/surveys/${s.id}` })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 4);
  const stageKeys = ["analysis", "strategy", "design", "interaction", "control"];

  return (
    <>
      <TopBar userName={user.name} />
      <main className="mx-auto grid max-w-6xl gap-7 px-4 py-8 md:px-6 md:py-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-[30px] leading-[36px]">Что делаем сегодня?</h1>
          <span className="cap">Инструменты работают по отдельности и вместе, результаты попадают в план</span>
        </div>

        {continueSurvey ? (
          <Continue title={`Продолжить: анкета «${lastSurvey.title}»`} sub={`${answers} ${plural(answers, "ответ", "ответа", "ответов")} · обновлено ${fmtDate(lastSurvey.updatedAt)}`} href={`/surveys/${lastSurvey.id}`} />
        ) : last && lastInfo ? (
          <Continue
            title={`Продолжить: план «${last.title}»`}
            sub={`Этап ${lastInfo.stage}${lastInfo.toReview ? ` · ${lastInfo.toReview} ${plural(lastInfo.toReview, "запись ждёт", "записи ждут", "записей ждут")} проверки` : ""}`}
            href={`/plans/${last.id}/${lastInfo.stageKey}`}
          />
        ) : (
          <Continue title="С чего начать?" sub="Пройдите тест готовности стратегии за 3 минуты: он покажет, с какого этапа начать." href="/test" cta="Пройти тест" />
        )}

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          <Tile
            main
            tool="asdic"
            name={<Asdic />}
            desc="Путь из точки A в точку B: анализ, стратегия, дизайн, каналы и контроль. На выходе документ для команды."
            href="/plans"
            foot={
              <>
                {lastInfo ? (
                  <span className="flex gap-1.5">
                    {stageKeys.map((k, i) => (
                      <span key={k} className={`stage-pip ${lastInfo.done.includes(k) ? "done" : k === lastInfo.stageKey ? "cur" : ""}`}>
                        {"ASDIC"[i]}
                      </span>
                    ))}
                  </span>
                ) : (
                  <span>Планов пока нет</span>
                )}
                <span>
                  <b>{plans.length}</b> {plural(plans.length, "план", "плана", "планов")}
                </span>
              </>
            }
          />
          <Tile
            tool="surveys"
            name="Анкеты"
            desc="Опрос клиентов или бриф по ссылке, без рекламы. Кабинет результатов, ответы одной кнопкой уходят в план."
            href="/surveys"
            foot={
              <>
                <span>
                  <b>{surveys.length}</b> {plural(surveys.length, "анкета", "анкеты", "анкет")} · {answers} {plural(answers, "ответ", "ответа", "ответов")}
                </span>
                <span>рассылки внутри</span>
              </>
            }
          />
          <Tile
            tool="calc"
            name="Калькулятор цели"
            desc="Цель по доходу к сроку: сколько продаж и заявок нужно в месяц и в день, и реально ли это."
            href="/calc"
            foot={
              <>
                <span>Бесплатно</span>
                <span>сохраняется в план</span>
              </>
            }
          />
          <Tile
            tool="visuals"
            name="Визуалы"
            desc="Бренд-борд: палитры, шрифт, знак и макеты. Пока делается внутри плана, на этапе Design."
            href={last ? `/plans/${last.id}/design` : "/plans"}
            foot={
              <>
                <span>
                  <b>{boards}</b> {plural(boards, "макет", "макета", "макетов")}
                </span>
                <span className="lock">в плане</span>
              </>
            }
          />
          <Tile
            tool="content"
            name="Контент-план"
            desc="Каналы и темы на 90 дней. Пока внутри плана: этап Interaction, глубокая стратегия."
            href={last ? `/plans/${last.id}/interaction` : "/plans"}
            foot={
              <>
                <span>Отдельный инструмент скоро</span>
                <span className="lock">в плане</span>
              </>
            }
          />
          <Tile tool="laws" name="Законы" desc="Поиск по законам КСА и РФ со ссылкой на статью." soon foot={<span>Сообщим, когда откроется</span>} />
          <Tile
            wide
            tool="consultant"
            name="Кабинет консультанта"
            desc="Клиенты в одном месте: у каждого свои планы и анкеты. Клиент подписывает красные решения по ссылке."
            soon={tier.key !== "consultant"}
            href={tier.key === "consultant" ? "/plans" : "/billing"}
            foot={
              <>
                <span>{tier.key === "consultant" ? "Ваш тариф, раздел «Клиенты» скоро" : "Для агентств и консультантов"}</span>
                <span className="lock">Тариф Консультант</span>
              </>
            }
          />
        </div>

        {recent.length > 0 && (
          <section className="grid gap-1">
            <span className="cap mb-1">Последнее</span>
            {recent.map((r) => (
              <Link key={r.href} href={r.href} className="grid grid-cols-[110px_minmax(0,1fr)_auto] gap-3 border-t border-line py-2.5 text-[15px] hover:text-head">
                <span className="cap">{fmtDate(r.at)}</span>
                <span className="truncate text-head">{r.title}</span>
                <span className="cap">{r.kind}</span>
              </Link>
            ))}
          </section>
        )}
      </main>
    </>
  );
}

function Continue({ title, sub, href, cta = "Открыть" }: { title: string; sub: string; href: string; cta?: string }) {
  return (
    <div className="grid items-center gap-3 rounded-[12px] border border-[#3a1a1c] bg-[#140a0b] px-5 py-4 sm:grid-cols-[minmax(0,1fr)_auto]">
      <div className="min-w-0">
        <div className="text-[17px] text-head">{title}</div>
        <div className="text-[14px] text-[#c9c9c6]">{sub}</div>
      </div>
      <Link href={href} className="btn border-red bg-red text-white hover:bg-red">
        {cta} →
      </Link>
    </div>
  );
}

function Tile(p: { tool: ToolKey; name: React.ReactNode; desc: string; href?: string; foot: React.ReactNode; main?: boolean; wide?: boolean; soon?: boolean }) {
  const t = TOOL_THEME[p.tool];
  const cls = `tile ${p.main || p.wide ? "lg:col-span-2" : ""} ${p.soon ? "tile-soon" : ""}`;
  const body = (
    <>
      <ToolCover tool={p.tool} tall={p.main} />
      <span className="tile-body" style={{ ["--tool" as string]: t.accent }}>
        <span className="tile-kicker">
          {t.kicker}
          {p.soon && <span className="soon-chip">скоро</span>}
        </span>
        <span className="text-[20px] leading-[26px] text-head">{p.name}</span>
        <span className="text-[14px] text-[#c2c2bf]">{p.desc}</span>
        <span className="tile-foot">{p.foot}</span>
      </span>
    </>
  );
  return p.href ? (
    <Link href={p.href} className={cls} style={{ ["--tool" as string]: t.accent }}>
      {body}
    </Link>
  ) : (
    <div className={cls} style={{ ["--tool" as string]: t.accent }}>
      {body}
    </div>
  );
}
