import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { workQueue, type PlanBrief } from "@/lib/queue";
import { draftKind, estimate, tierOf } from "@/lib/billing/tiers";
import { profileGaps } from "@/lib/profile";
import { ASDIC } from "@/method/asdic";
import { PLATFORM_MAKER, PLATFORM_NAME } from "@/lib/platform";
import { TopBar } from "@/components/TopBar";
import { Globe } from "@/components/Globe";
import { Mark } from "@/components/Mark";
import { fmtDate } from "@/components/ui";
import { dateLocale, makeT, type T } from "@/i18n/core";
import { i18n } from "@/i18n/server";
import { CABINET } from "@/i18n/dict/cabinet";
import { METHOD } from "@/i18n/dict/method";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(CABINET);
  return { title: `${t("Главная")} · ${PLATFORM_NAME}` };
}

/** Сколько дел показываем в очереди на главной: остальные открываются в плане */
const QUEUE_SHOWN = 5;

interface Tool {
  key: string;
  name: React.ReactNode;
  cover: string;
  kicker: string;
  version: string;
  desc: string;
  facts: [string, string][];
  /** В какие этапы ASDIC™ инструмент отдаёт результат: индексы букв A S D I C */
  feeds: number[];
  foot: string;
  action?: { label: string; href: string };
  mine?: boolean;
  soon?: boolean;
  /** Доля пути на обложке, 0..100 */
  progress?: number;
}

/** Главный экран после входа: сначала то, что ждёт человека, затем планы и инструменты. */
export default async function HomePage() {
  const user = await requireUser();
  const { t, tn, lang, L } = await i18n(CABINET);
  // Названия этапов и уровней метода переводим отдельным словарём: «Клиенты» там уровень анализа, а не раздел кабинета
  const tm = makeT(lang, METHOD);
  const tier = tierOf(user.tier);
  const consultant = tier.key === "consultant";
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const surveys = await db.select().from(schema.surveys).where(eq(schema.surveys.ownerId, user.id)).orderBy(desc(schema.surveys.updatedAt));
  const planIds = plans.map((p) => p.id);
  const surveyIds = surveys.map((s) => s.id);
  const [{ n: answers }] = surveyIds.length
    ? await db.select({ n: count() }).from(schema.surveyResponses).where(and(inArray(schema.surveyResponses.surveyId, surveyIds), isNotNull(schema.surveyResponses.completedAt)))
    : [{ n: 0 }];
  const [{ n: boards }] = planIds.length ? await db.select({ n: count() }).from(schema.visuals).where(inArray(schema.visuals.planId, planIds)) : [{ n: 0 }];

  const [{ n: sources }] = planIds.length ? await db.select({ n: count() }).from(schema.sources).where(inArray(schema.sources.planId, planIds)) : [{ n: 0 }];
  const [{ n: accepted }] = planIds.length ? await db.select({ n: count() }).from(schema.items).where(and(inArray(schema.items.planId, planIds), inArray(schema.items.reviewStatus, ["approved", "signed"]))) : [{ n: 0 }];

  const { queue, briefs } = await workQueue(plans);
  const last = briefs[0];
  // Первый запуск: четыре шага до первой принятой записи. Пропадает, когда все пройдены или планов уже несколько.
  const first = plans[plans.length - 1];
  const firstHref = first ? `/plans/${first.id}` : "/plans#new";
  const drafts = Math.floor(user.creditsExtra / estimate(draftKind(false, false)));
  const guide = [
    { done: plans.length > 0, title: t("Создайте план"), hint: t("Две минуты: компания, где бизнес сейчас и куда хотите прийти."), href: "/plans#new", cta: t("Создать план") },
    { done: !!first && profileGaps(first).length === 0, title: t("Расскажите о компании"), hint: t("Пять коротких ответов. Без них ИИ не пишет черновики, чтобы ничего не додумывать."), href: `${firstHref}/profile`, cta: t("Заполнить профиль") },
    { done: sources > 0 || surveys.length > 0, title: t("Дайте материалы"), hint: t("Файл, ссылка, заметка или анкета клиентам. ИИ опирается на них и показывает цитату к каждому выводу."), href: `${firstHref}/sources`, cta: t("Добавить материалы") },
    { done: accepted > 0, title: t("Примите первую запись"), hint: t("ИИ готовит черновик уровня, вы проверяете и принимаете. Решения с красным знаком подписываете сами."), href: first ? `${firstHref}/${ASDIC.stages[0].key}` : "/plans#new", cta: t("Открыть этап «{stage}»", { stage: tm(ASDIC.stages[0].titleRu ?? ASDIC.stages[0].title) }) },
  ];
  const guideDone = guide.filter((g) => g.done).length;
  const guideNext = guide.findIndex((g) => !g.done);
  const showGuide = plans.length <= 1 && guideNext >= 0;
  // Пока нет профиля или материалов, красное решение в очереди преждевременно: первым идёт шаг из подсказки
  const welcome = showGuide && plans.length === 1 && guideNext < guide.length - 1 ? guide[guideNext] : null;
  const stepsLeft = guide.length - guideDone;
  const planCount = tn(plans.length, "{n} план|{n} плана|{n} планов");
  const today = new Date().toLocaleDateString(dateLocale(lang), { weekday: "long", day: "numeric", month: "long" });
  const recent = [
    ...plans.slice(0, 3).map((p) => ({ at: p.updatedAt, title: t("План «{title}»", { title: p.title }), kind: t("Стратегия"), href: `/plans/${p.id}` })),
    ...surveys.slice(0, 3).map((s) => ({ at: s.updatedAt, title: t("Анкета «{title}»", { title: s.title }), kind: t("Анкеты"), href: `/surveys/${s.id}` })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 4);

  const tools: Tool[] = [
    {
      key: "asdic",
      name: (
        <>
          <Mark size={44} />
          <span dir="ltr">
            ASDIC<sup className="align-top text-[0.4em]">™</sup>
          </span>
        </>
      ),
      cover: "#000",
      kicker: t("Стратегия"),
      version: t("метод {v}", { v: ASDIC.version.split(".").slice(0, 2).join(".") }),
      desc: t("Стратегия из точки A в точку B за пять этапов. На выходе документ для команды."),
      facts: [
        [t("2–6 ч"), t("на план")],
        ["5", t("этапов")],
        [String(plans.length), tn(plans.length, "план|плана|планов")],
      ],
      feeds: [0, 1, 2, 3, 4],
      foot: last ? t("{who} · этап {letter}", { who: last.who, letter: last.letter }) : t("Планов пока нет"),
      action: last ? { label: t("Продолжить"), href: `/plans/${last.plan.id}/${last.stageKey}` } : { label: t("Начать план"), href: "/plans#new" },
      mine: plans.length > 0,
      progress: last?.percent,
    },
    {
      key: "surveys",
      name: t("Анкеты"),
      cover: "linear-gradient(140deg,#5b7bff,#3148e0)",
      kicker: t("Сбор данных"),
      version: "v1.0",
      desc: t("Опрос клиентов или бриф по ссылке. Ответы одной кнопкой уходят в план."),
      facts: [
        [t("5 мин"), t("собрать")],
        [String(answers), tn(answers, "ответ|ответа|ответов")],
        [String(surveys.length), tn(surveys.length, "анкета|анкеты|анкет")],
      ],
      feeds: [0],
      foot: surveys.length ? t("Последняя: {title}", { title: surveys[0].title }) : t("Анкет пока нет"),
      action: { label: surveys.length ? t("Открыть") : t("Создать анкету"), href: "/surveys" },
      mine: surveys.length > 0,
    },
    {
      key: "calc",
      name: t("Калькулятор"),
      cover: "linear-gradient(140deg,#a27bff,#6d3fe0)",
      kicker: t("Цифры цели"),
      version: "v1.2",
      desc: t("Цель по выручке превращается в клиентов и заявки в день."),
      facts: [
        [t("2 мин"), t("расчёт")],
        [t("0 кр."), t("бесплатно")],
        [t("без"), t("регистрации")],
      ],
      feeds: [1],
      foot: t("Работает и без плана"),
      action: { label: t("Посчитать"), href: "/calc" },
    },
    {
      key: "visuals",
      name: t("Визуалы"),
      cover: "linear-gradient(140deg,#ff6fb1,#d9357f)",
      kicker: t("Бренд"),
      version: "v0.8",
      desc: t("Бренд-борд: палитры против конкурентов, шрифт и концепции."),
      facts: [
        [t("15 мин"), t("доска")],
        ["3", t("палитры")],
        [String(boards), tn(boards, "макет|макета|макетов")],
      ],
      feeds: [2],
      foot: t("Делается внутри плана, на этапе D"),
      action: { label: t("Открыть"), href: "/visuals" },
      mine: boards > 0,
    },
    {
      key: "content",
      name: t("Контент"),
      cover: "linear-gradient(140deg,#35d0ec,#0e93b4)",
      kicker: t("Контент"),
      version: "v0.6",
      desc: t("Каналы и темы на 90 дней с готовыми заданиями для текстов."),
      facts: [
        [t("20 мин"), t("план")],
        ["90", t("дней")],
        ["I", t("этап")],
      ],
      feeds: [3],
      foot: t("Делается внутри плана, на этапе I"),
      action: { label: t("Открыть"), href: "/content" },
    },
    {
      key: "laws",
      name: t("Законы"),
      cover: "var(--panel-2)",
      kicker: t("Право"),
      version: t("скоро"),
      desc: t("Поиск по законам о рекламе. Ответ только со ссылкой на статью."),
      facts: [
        ["2", t("рынка")],
        ["100%", t("со ссылкой")],
        ["2027", t("год")],
      ],
      feeds: [3],
      foot: t("Сообщим, когда откроется"),
      soon: true,
    },
  ];

  return (
    <>
      <TopBar userName={user.name}>
        <b>{t("Главная")}</b>
      </TopBar>
      <main className="page">
        <section className="card hero">
          <Globe variant="home" />
          <div className="hero-x">
            <div className="lbl">{today}</div>
            {welcome ? (
              <>
                <h1 className="mt-2.5">{tn(stepsLeft, "До первой записи {n} шаг|До первой записи {n} шага|До первой записи {n} шагов")}</h1>
                <p className="mut mt-3 max-w-[46ch]">{t("Сейчас шаг {n}: {step}. {hint}", { n: guideNext + 1, step: welcome.title.toLowerCase(), hint: welcome.hint })}</p>
              </>
            ) : queue.length > 0 ? (
              <>
                <h1 className="mt-2.5">{tn(queue.length, "Вас ждёт {n} дело|Вас ждут {n} дела|Вас ждут {n} дел")}</h1>
                <ul className="queue">
                  {queue.slice(0, QUEUE_SHOWN).map((q) => (
                    <li key={q.href + q.title}>
                      <span className={`dot ${q.kind === "decide" ? "dot-red" : "dot-yellow"}`} />
                      <span className="t">{tm(q.title)}</span>
                      <em>{q.who}</em>
                      <Link href={q.href} className={`btn btn-sm ${q.kind === "decide" ? "btn-red" : ""}`}>
                        {q.kind === "decide" ? t("Решить") : t("Проверить")}
                      </Link>
                    </li>
                  ))}
                </ul>
                {queue.length > QUEUE_SHOWN && (
                  <p className="mut mt-3 text-[14px]">{t("И ещё {n}: они откроются в самих планах.", { n: queue.length - QUEUE_SHOWN })}</p>
                )}
              </>
            ) : plans.length > 0 ? (
              <>
                <h1 className="mt-2.5">{t("Сейчас вас ничего не ждёт")}</h1>
                <p className="mut mt-3 max-w-[44ch]">{t("Решения подписаны, черновики проверены. Можно продолжить план или посмотреть готовый документ.")}</p>
              </>
            ) : (
              <>
                <h1 className="mt-2.5">{t("Авторские бизнес-системы.")}</h1>
                <p className="mut mt-3 max-w-[44ch]">
                  <bdi>Knowledge-led. AI-assisted.</bdi> {t("Начните с плана: он проведёт компанию из точки A в точку B за пять этапов.")}
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <Link href="/plans#new" className="btn btn-primary">
                    {t("Начать план")}
                  </Link>
                  <Link href={L("/test")} className="btn">
                    {t("Тест готовности, 3 минуты")}
                  </Link>
                </div>
              </>
            )}
          </div>
          {last && (
            <div className="hero-c">
              <span className="cnt">
                <span>{t("{who} · этап {n}", { who: last.who, n: last.stageNum })}</span>
                <span>{t("из {n}", { n: String(last.stagesTotal).padStart(2, "0") })}</span>
              </span>
              <Link href={welcome ? welcome.href : `/plans/${last.plan.id}/${last.stageKey}`} className="btn btn-primary">
                {welcome ? welcome.cta : t("Продолжить план")}
              </Link>
            </div>
          )}
        </section>

        {showGuide && (
          <section className="card card-p mt-6" id="start">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2>{t("С чего начать")}</h2>
              <span className="lbl">{t("шаг {n} из {m}", { n: guideNext + 1, m: guide.length })}</span>
            </div>
            <div className="ln max-w-md" style={{ ["--v" as string]: `${Math.round((guideDone / guide.length) * 100)}%` }}>
              <i />
            </div>
            <ol className="queue">
              {guide.map((g, i) => (
                <li key={g.title} className={g.done ? "opacity-60" : ""}>
                  <span className="num mut w-[22px] shrink-0">{String(i + 1).padStart(2, "0")}</span>
                  <span className={`min-w-0 ${g.done || i !== guideNext ? "flex-1" : "flex-[1_1_220px]"}`}>
                    <span className="block text-head">{g.title}</span>
                    {!g.done && <span className="mut block text-[14px] leading-[1.4]">{g.hint}</span>}
                  </span>
                  {g.done ? (
                    <span className="chip chip-ok">{t("готово")}</span>
                  ) : i === guideNext ? (
                    <Link href={g.href} className="btn btn-sm max-sm:ms-[34px] max-sm:me-auto">
                      {g.cta}
                    </Link>
                  ) : null}
                </li>
              ))}
            </ol>
            {!user.tier || user.tier === "free" ? (
              <p className="cap mt-3">
                {tn(
                  drafts,
                  "На счёте {credits}: этого хватит примерно на {n} черновик по вашим материалам. Писать записи вручную можно без кредитов.|На счёте {credits}: этого хватит примерно на {n} черновика по вашим материалам. Писать записи вручную можно без кредитов.|На счёте {credits}: этого хватит примерно на {n} черновиков по вашим материалам. Писать записи вручную можно без кредитов.",
                  { credits: tn(user.creditsExtra, "{n} кредит|{n} кредита|{n} кредитов") },
                )}
              </p>
            ) : null}
          </section>
        )}

        <div className="sect">
          <h2>{consultant ? t("Клиенты") : t("Мои планы")}</h2>
          <span className="mut">
            {!plans.length ? t("пока пусто") : tier.maxPlans != null ? t("{plans} из {n} в тарифе", { plans: planCount, n: tier.maxPlans }) : planCount}
          </span>
          <span className="flex-1" />
          {plans.length > 0 && (
            <Link href={consultant ? "/clients" : "/plans"} className="link text-[14px]">
              {consultant ? t("Все клиенты") : t("Все планы")}
            </Link>
          )}
        </div>
        <div className="grid-cards mt-3">
          {briefs.slice(0, 3).map((b) => (
            <PlanCard key={b.plan.id} b={b} t={t} />
          ))}
          <Link href="/plans#new" className="empty min-h-[124px] hover:text-head">
            {consultant ? t("Новый клиент") : t("Новый план")}
          </Link>
        </div>

        <div className="sect" id="tools">
          <h2>{t("Инструменты")}</h2>
          <span className="mut">{t("работают вместе и по отдельности")}</span>
        </div>
        <div className="tcs mt-3">
          {tools.map((tool, i) => (
            <article key={tool.key} className={`tc ${tool.soon ? "tc-soon" : ""}`} style={{ ["--k" as string]: tool.cover, ["--pr" as string]: `${tool.progress ?? 0}%` }}>
              <div className="tc-cover">
                {tool.soon ? <span className="tc-bg">{t("Скоро")}</span> : tool.mine ? <span className="tc-bg">{t("Ваш")}</span> : null}
                <span className="tc-no">{String(i + 1).padStart(2, "0")}</span>
                {tool.name}
              </div>
              <div className="tc-body">
                <div className="tc-kk">
                  <span>{tool.kicker}</span>
                  <span>
                    {PLATFORM_MAKER || PLATFORM_NAME} · {tool.version}
                  </span>
                </div>
                <p>{tool.desc}</p>
                <div className="tc-fx">
                  {tool.facts.map(([big, small]) => (
                    <div key={big + small}>
                      <b>{big}</b>
                      <span>{small}</span>
                    </div>
                  ))}
                </div>
                <div className="tc-fd">
                  <span>{t("Даёт в ASDIC")}</span>
                  {/* Буквы складываются в имя метода, поэтому идут слева направо на любом языке */}
                  <span dir="ltr">
                    {"ASDIC".split("").map((c, j) => (
                      <i key={j} className={tool.feeds.includes(j) ? "on" : ""}>
                        {c}
                      </i>
                    ))}
                  </span>
                </div>
                <div className="tc-ft">
                  <span className="min-w-0 truncate">{tool.foot}</span>
                  {tool.action && (
                    <Link href={tool.action.href} className="btn btn-sm">
                      {tool.action.label}
                    </Link>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>

        {recent.length > 0 && (
          <>
            <div className="sect">
              <h2>{t("Последнее")}</h2>
            </div>
            <div className="list-rows mt-3">
              {recent.map((r) => (
                <Link key={r.href} href={r.href} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[130px_minmax(0,1fr)_auto]">
                  <span className="dim hidden text-[14px] sm:block">{fmtDate(r.at, lang)}</span>
                  <span className="truncate">{r.title}</span>
                  <span className="lbl">{r.kind}</span>
                </Link>
              ))}
            </div>
          </>
        )}
      </main>
    </>
  );
}

/** Карточка плана: тонкая линия пути со шкалой A S D I C и то, что ждёт человека. */
function PlanCard({ b, t }: { b: PlanBrief; t: T }) {
  return (
    <Link href={`/plans/${b.plan.id}`} className="card card-p block hover:border-line-2">
      <h3 className="truncate" dir="auto">
        {b.who}
      </h3>
      <div className="ln" dir="ltr" style={{ ["--v" as string]: `${b.percent}%` }}>
        <i />
        <div className="tk tk-5">
          {"ASDIC".split("").map((c) => (
            <span key={c} className={c === b.letter ? "on" : ""}>
              {c}
            </span>
          ))}
        </div>
      </div>
      <div className="mut flex items-center gap-2 text-[14px]">
        <span>{t("Этап {letter} · {p}%", { letter: b.letter, p: b.stagePercent })}</span>
        <span className="flex-1" />
        {b.red > 0 && (
          <>
            <span className="dot dot-red" />
            {b.red}
          </>
        )}
        {b.yellow > 0 && (
          <>
            <span className="dot dot-yellow" />
            {b.yellow}
          </>
        )}
      </div>
    </Link>
  );
}
