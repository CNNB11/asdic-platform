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
import { ToolGrid } from "@/components/ToolGrid";
import { Asdic, fmtDate } from "@/components/ui";

/** Заголовок баннера. Текст выбирает владелец, здесь одно место для замены. */
const HERO = {
  kicker: PLATFORM_NAME,
  title: ["Авторские", "бизнес-системы."],
  sub: "Знания экспертов, скорость ИИ.",
  // EN (для будущей английской версии): "Precision tools for business." / "Powered by AI. Bound by expertise."
};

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
      <main className="mx-auto grid max-w-[1320px] gap-10 px-4 py-6 md:px-8 md:py-10">
        <section className="home-hero">
          <span className="text-[13px] tracking-[0.02em] text-[#f1d6d8]">{HERO.kicker}</span>
          <h1 className="home-hero-title">
            {HERO.title.map((line) => (
              <span key={line}>{line} </span>
            ))}
          </h1>
          <p className="max-w-[58ch] text-[18px] leading-[28px] text-[#f3e6e7] md:text-[22px] md:leading-[32px]">{HERO.sub}</p>
        </section>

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

        <ToolGrid
          items={[
            {
              key: "asdic",
              search: "ASDIC стратегия план контроль анализ",
              live: true,
              mine: plans.length > 0,
              node: (
                  <Tile
                    tool="asdic"
                    name={<Asdic />}
                    version="метод 0.5"
                    desc="Стратегия из точки A в точку B за пять этапов: анализ, стратегия, дизайн, каналы, контроль. На выходе документ для команды."
                    who="Собственникам, маркетологам и консультантам"
                    tags={["Стратегия", "План", "Контроль"]}
                    status={
                      <>
                        {lastInfo ? (
                          <span className="flex gap-1">
                            {stageKeys.map((k, i) => (
                              <span key={k} className={`stage-pip ${lastInfo.done.includes(k) ? "done" : k === lastInfo.stageKey ? "cur" : ""}`}>
                                {"ASDIC"[i]}
                              </span>
                            ))}
                          </span>
                        ) : null}
                        <span>
                          {plans.length} {plural(plans.length, "план", "плана", "планов")}
                        </span>
                      </>
                    }
                    action={plans.length ? { label: "Продолжить", href: last && lastInfo ? `/plans/${last.id}/${lastInfo.stageKey}` : "/plans" } : { label: "Начать план", href: "/plans" }}
                    more={plans.length ? [{ label: "Новый план", href: "/plans#new" }, { label: "Все планы", href: "/plans" }] : [{ label: "Все планы", href: "/plans" }]}
                  />
              ),
            },
            {
              key: "surveys",
              search: "анкеты опрос бриф рассылка клиенты",
              live: true,
              mine: surveys.length > 0,
              node: (
                  <Tile
                    tool="surveys"
                    name="Анкеты"
                    desc="Опрос клиентов или бриф по ссылке, без рекламы. Кабинет результатов с графиками, ответы одной кнопкой уходят в план."
                    who="Тем, кому нужны данные клиентов, а не догадки"
                    tags={["Опросы", "Рассылка", "Тёплые контакты"]}
                    status={
                      <span>
                        {surveys.length} {plural(surveys.length, "анкета", "анкеты", "анкет")} · {answers} {plural(answers, "ответ", "ответа", "ответов")}
                      </span>
                    }
                    action={surveys.length ? { label: "Открыть", href: "/surveys" } : { label: "Создать анкету", href: "/surveys" }}
                  />
              ),
            },
            {
              key: "calc",
              search: "калькулятор цели продажи заявки доход",
              live: true,
              mine: false,
              node: (
                  <Tile
                    tool="calc"
                    name="Калькулятор цели"
                    desc="Цель по доходу к сроку превращается в продажи и заявки в месяц и в день, с оценкой, реальна ли она."
                    who="Всем, кто ставит цель на год"
                    tags={["Цели", "Продажи", "Бесплатно"]}
                    status={<span>Без регистрации</span>}
                    action={{ label: "Посчитать", href: "/calc" }}
                  />
              ),
            },
            {
              key: "visuals",
              search: "визуалы бренд палитра шрифт логотип макеты",
              live: true,
              mine: boards > 0,
              node: (
                  <Tile
                    tool="visuals"
                    name="Визуалы"
                    desc="Бренд-борд: палитры, шрифт, знак и макеты постов. Пока делается внутри плана, на этапе Design."
                    who="Новым брендам и тем, кто обновляет стиль"
                    tags={["Бренд", "Палитра", "Макеты"]}
                    status={
                      <span>
                        {boards} {plural(boards, "макет", "макета", "макетов")} · в плане
                      </span>
                    }
                    action={{ label: "Открыть в плане", href: last ? `/plans/${last.id}/design` : "/plans" }}
                  />
              ),
            },
            {
              key: "content",
              search: "контент-план контент каналы календарь промпты smm",
              live: true,
              mine: false,
              node: (
                  <Tile
                    tool="content"
                    name="Контент-план"
                    desc="Каналы и темы на 90 дней. Пока внутри плана: этап Interaction в глубокой стратегии."
                    who="Маркетологам и SMM"
                    tags={["Каналы", "Календарь", "Промпты"]}
                    status={<span>Отдельно скоро · в плане</span>}
                    action={{ label: "Открыть в плане", href: last ? `/plans/${last.id}/interaction` : "/plans" }}
                  />
              ),
            },
            {
              key: "laws",
              search: "законы право КСА РФ реклама договор",
              live: false,
              mine: false,
              node: (
                  <Tile
                    tool="laws"
                    name="Законы"
                    soon
                    desc="Поиск по законам КСА и РФ: ответ только со ссылкой на статью, иначе честное «не нашёл»."
                    who="Тем, кто запускает рекламу и договоры в КСА и РФ"
                    tags={["КСА", "РФ", "Право"]}
                    status={<span>Сообщим, когда откроется</span>}
                  />
              ),
            },
            {
              key: "consultant",
              search: "кабинет консультанта клиенты агентство",
              live: tier.key === "consultant",
              mine: tier.key === "consultant",
              node: (
                  <Tile
                    tool="consultant"
                    name="Кабинет консультанта"
                    soon={tier.key !== "consultant"}
                    desc="Клиенты в одном месте: у каждого свои планы и анкеты. Клиент подписывает красные решения по ссылке."
                    who="Агентствам и консультантам"
                    tags={["Клиенты", "Свой логотип"]}
                    status={<span>Тариф Консультант</span>}
                    action={{ label: tier.key === "consultant" ? "Ваш тариф" : "О тарифе", href: "/billing" }}
                  />
              ),
            },
          ]}
        />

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

function Tile(p: {
  tool: ToolKey;
  name: React.ReactNode;
  version?: string;
  desc: string;
  who: string;
  tags: string[];
  status: React.ReactNode;
  action?: { label: string; href: string };
  more?: { label: string; href: string } | { label: string; href: string }[];
  soon?: boolean;
}) {
  const t = TOOL_THEME[p.tool];
  return (
    <article className={`tile ${p.soon ? "tile-soon" : ""}`} style={{ ["--tool" as string]: t.accent }}>
      <ToolCover tool={p.tool} />
      <div className="grid gap-2 px-1.5">
        <div className="flex items-center justify-between gap-2 text-[12px]">
          <span className="tile-kicker">
            {t.kicker}
            {p.soon && <span className="soon-chip">скоро</span>}
          </span>
          <span className="text-[#9a9a96]">{p.version ? `${PLATFORM_NAME} · ${p.version}` : PLATFORM_NAME}</span>
        </div>
        <h3 className="text-[20px] leading-[26px] text-head">{p.name}</h3>
        <p className="text-[14px] text-[#c9c9c6]">{p.desc}</p>
        <p className="text-[13px] text-[#a9a9a5]">
          <span className="text-[#e8e8e8]">Для кого: </span>
          {p.who}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {p.tags.map((tag) => (
            <span key={tag} className="tile-tag">
              {tag}
            </span>
          ))}
        </div>
      </div>
      <div className="tile-status">
        <span className="flex min-w-0 flex-wrap items-center gap-2">{p.status}</span>
        {p.action && (
          <Link href={p.action.href} className="tile-btn">
            {p.action.label}
          </Link>
        )}
      </div>
      {p.more && (
        <div className="flex flex-wrap gap-x-5 gap-y-1">
          {(Array.isArray(p.more) ? p.more : [p.more]).map((m) => (
            <Link key={m.href} href={m.href} className="tile-more">
              {m.label} →
            </Link>
          ))}
        </div>
      )}
    </article>
  );
}
