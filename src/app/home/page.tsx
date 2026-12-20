import type { Metadata } from "next";
import Link from "next/link";
import { and, count, desc, eq, inArray, isNotNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { plural, workQueue, type PlanBrief } from "@/lib/queue";
import { draftKind, estimate, tierOf } from "@/lib/billing/tiers";
import { profileGaps } from "@/lib/profile";
import { ASDIC } from "@/method/asdic";
import { PLATFORM_MAKER, PLATFORM_NAME } from "@/lib/platform";
import { TopBar } from "@/components/TopBar";
import { Globe } from "@/components/Globe";
import { Mark } from "@/components/Mark";
import { fmtDate } from "@/components/ui";

export const metadata: Metadata = { title: `Главная · ${PLATFORM_NAME}` };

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
    { done: plans.length > 0, title: "Создайте план", hint: "Две минуты: компания, где бизнес сейчас и куда хотите прийти.", href: "/plans#new", cta: "Создать план" },
    { done: !!first && profileGaps(first).length === 0, title: "Расскажите о компании", hint: "Пять коротких ответов. Без них ИИ не пишет черновики, чтобы ничего не додумывать.", href: `${firstHref}/profile`, cta: "Заполнить профиль" },
    { done: sources > 0 || surveys.length > 0, title: "Дайте материалы", hint: "Файл, ссылка, заметка или анкета клиентам. ИИ опирается на них и показывает цитату к каждому выводу.", href: `${firstHref}/sources`, cta: "Добавить материалы" },
    { done: accepted > 0, title: "Примите первую запись", hint: "ИИ готовит черновик уровня, вы проверяете и принимаете. Решения с красным знаком подписываете сами.", href: first ? `${firstHref}/${ASDIC.stages[0].key}` : "/plans#new", cta: "Открыть этап «Анализ»" },
  ];
  const guideDone = guide.filter((g) => g.done).length;
  const guideNext = guide.findIndex((g) => !g.done);
  const showGuide = plans.length <= 1 && guideNext >= 0;
  // Пока нет профиля или материалов, красное решение в очереди преждевременно: первым идёт шаг из подсказки
  const welcome = showGuide && plans.length === 1 && guideNext < guide.length - 1 ? guide[guideNext] : null;
  const stepsLeft = guide.length - guideDone;
  const today = new Date().toLocaleDateString("ru-RU", { weekday: "long", day: "numeric", month: "long" });
  const recent = [
    ...plans.slice(0, 3).map((p) => ({ at: p.updatedAt, title: `План «${p.title}»`, kind: "Стратегия", href: `/plans/${p.id}` })),
    ...surveys.slice(0, 3).map((s) => ({ at: s.updatedAt, title: `Анкета «${s.title}»`, kind: "Анкеты", href: `/surveys/${s.id}` })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 4);

  const tools: Tool[] = [
    {
      key: "asdic",
      name: (
        <>
          <Mark size={44} />
          <span>
            ASDIC<sup className="align-top text-[0.4em]">™</sup>
          </span>
        </>
      ),
      cover: "#000",
      kicker: "Стратегия",
      version: `метод ${ASDIC.version.split(".").slice(0, 2).join(".")}`,
      desc: "Стратегия из точки A в точку B за пять этапов. На выходе документ для команды.",
      facts: [
        ["2–6 ч", "на план"],
        ["5", "этапов"],
        [String(plans.length), plural(plans.length, "план", "плана", "планов")],
      ],
      feeds: [0, 1, 2, 3, 4],
      foot: last ? `${last.who} · этап ${last.letter}` : "Планов пока нет",
      action: last ? { label: "Продолжить", href: `/plans/${last.plan.id}/${last.stageKey}` } : { label: "Начать план", href: "/plans#new" },
      mine: plans.length > 0,
      progress: last?.percent,
    },
    {
      key: "surveys",
      name: "Анкеты",
      cover: "linear-gradient(140deg,#5b7bff,#3148e0)",
      kicker: "Сбор данных",
      version: "v1.0",
      desc: "Опрос клиентов или бриф по ссылке. Ответы одной кнопкой уходят в план.",
      facts: [
        ["5 мин", "собрать"],
        [String(answers), plural(answers, "ответ", "ответа", "ответов")],
        [String(surveys.length), plural(surveys.length, "анкета", "анкеты", "анкет")],
      ],
      feeds: [0],
      foot: surveys.length ? `Последняя: ${surveys[0].title}` : "Анкет пока нет",
      action: { label: surveys.length ? "Открыть" : "Создать анкету", href: "/surveys" },
      mine: surveys.length > 0,
    },
    {
      key: "calc",
      name: "Калькулятор",
      cover: "linear-gradient(140deg,#a27bff,#6d3fe0)",
      kicker: "Цифры цели",
      version: "v1.2",
      desc: "Цель по выручке превращается в клиентов и заявки в день.",
      facts: [
        ["2 мин", "расчёт"],
        ["0 кр.", "бесплатно"],
        ["без", "регистрации"],
      ],
      feeds: [1],
      foot: "Работает и без плана",
      action: { label: "Посчитать", href: "/calc" },
    },
    {
      key: "visuals",
      name: "Визуалы",
      cover: "linear-gradient(140deg,#ff6fb1,#d9357f)",
      kicker: "Бренд",
      version: "v0.8",
      desc: "Бренд-борд: палитры против конкурентов, шрифт и концепции.",
      facts: [
        ["15 мин", "доска"],
        ["3", "палитры"],
        [String(boards), plural(boards, "макет", "макета", "макетов")],
      ],
      feeds: [2],
      foot: "Делается внутри плана, на этапе D",
      action: { label: "Открыть", href: "/visuals" },
      mine: boards > 0,
    },
    {
      key: "content",
      name: "Контент",
      cover: "linear-gradient(140deg,#35d0ec,#0e93b4)",
      kicker: "Контент",
      version: "v0.6",
      desc: "Каналы и темы на 90 дней с готовыми заданиями для текстов.",
      facts: [
        ["20 мин", "план"],
        ["90", "дней"],
        ["I", "этап"],
      ],
      feeds: [3],
      foot: "Делается внутри плана, на этапе I",
      action: { label: "Открыть", href: "/content" },
    },
    {
      key: "laws",
      name: "Законы",
      cover: "var(--panel-2)",
      kicker: "Право",
      version: "скоро",
      desc: "Поиск по законам о рекламе. Ответ только со ссылкой на статью.",
      facts: [
        ["2", "рынка"],
        ["100%", "со ссылкой"],
        ["2027", "год"],
      ],
      feeds: [3],
      foot: "Сообщим, когда откроется",
      soon: true,
    },
  ];

  return (
    <>
      <TopBar userName={user.name}>
        <b>Главная</b>
      </TopBar>
      <main className="page">
        <section className="card hero">
          <Globe variant="home" />
          <div className="hero-x">
            <div className="lbl">{today}</div>
            {welcome ? (
              <>
                <h1 className="mt-2.5">
                  До первой записи {stepsLeft} {plural(stepsLeft, "шаг", "шага", "шагов")}
                </h1>
                <p className="mut mt-3 max-w-[46ch]">
                  Сейчас шаг {guideNext + 1}: {welcome.title.toLowerCase()}. {welcome.hint}
                </p>
              </>
            ) : queue.length > 0 ? (
              <>
                <h1 className="mt-2.5">
                  Вас {plural(queue.length, "ждёт", "ждут", "ждут")} {queue.length} {plural(queue.length, "дело", "дела", "дел")}
                </h1>
                <ul className="queue">
                  {queue.slice(0, QUEUE_SHOWN).map((q) => (
                    <li key={q.href + q.title}>
                      <span className={`dot ${q.kind === "decide" ? "dot-red" : "dot-yellow"}`} />
                      <span className="t">{q.title}</span>
                      <em>{q.who}</em>
                      <Link href={q.href} className={`btn btn-sm ${q.kind === "decide" ? "btn-red" : ""}`}>
                        {q.kind === "decide" ? "Решить" : "Проверить"}
                      </Link>
                    </li>
                  ))}
                </ul>
                {queue.length > QUEUE_SHOWN && (
                  <p className="mut mt-3 text-[14px]">
                    И ещё {queue.length - QUEUE_SHOWN}: они откроются в самих планах.
                  </p>
                )}
              </>
            ) : plans.length > 0 ? (
              <>
                <h1 className="mt-2.5">Сейчас вас ничего не ждёт</h1>
                <p className="mut mt-3 max-w-[44ch]">Решения подписаны, черновики проверены. Можно продолжить план или посмотреть готовый документ.</p>
              </>
            ) : (
              <>
                <h1 className="mt-2.5">Авторские бизнес-системы.</h1>
                <p className="mut mt-3 max-w-[44ch]">
                  Knowledge-led. AI-assisted. Начните с плана: он проведёт компанию из точки A в точку B за пять этапов.
                </p>
                <div className="mt-5 flex flex-wrap gap-2.5">
                  <Link href="/plans#new" className="btn btn-primary">
                    Начать план
                  </Link>
                  <Link href="/test" className="btn">
                    Тест готовности, 3 минуты
                  </Link>
                </div>
              </>
            )}
          </div>
          {last && (
            <div className="hero-c">
              <span className="cnt">
                <span>
                  {last.who} · этап {last.stageNum}
                </span>
                <span>из {String(last.stagesTotal).padStart(2, "0")}</span>
              </span>
              <Link href={welcome ? welcome.href : `/plans/${last.plan.id}/${last.stageKey}`} className="btn btn-primary">
                {welcome ? welcome.cta : "Продолжить план"}
              </Link>
            </div>
          )}
        </section>

        {showGuide && (
          <section className="card card-p mt-6" id="start">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2>С чего начать</h2>
              <span className="lbl">
                шаг {guideNext + 1} из {guide.length}
              </span>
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
                    <span className="chip chip-ok">готово</span>
                  ) : i === guideNext ? (
                    <Link href={g.href} className="btn btn-sm max-sm:ml-[34px] max-sm:mr-auto">
                      {g.cta}
                    </Link>
                  ) : null}
                </li>
              ))}
            </ol>
            {!user.tier || user.tier === "free" ? (
              <p className="cap mt-3">
                На счёте {user.creditsExtra} кредитов: этого хватит примерно на {drafts} {plural(drafts, "черновик", "черновика", "черновиков")} по вашим материалам. Писать записи вручную можно без кредитов.
              </p>
            ) : null}
          </section>
        )}

        <div className="sect">
          <h2>{consultant ? "Клиенты" : "Мои планы"}</h2>
          <span className="mut">
            {plans.length ? `${plans.length} ${plural(plans.length, "план", "плана", "планов")}` : "пока пусто"}
            {tier.maxPlans != null ? ` из ${tier.maxPlans} в тарифе` : ""}
          </span>
          <span className="flex-1" />
          {plans.length > 0 && (
            <Link href={consultant ? "/clients" : "/plans"} className="link text-[14px]">
              {consultant ? "Все клиенты" : "Все планы"}
            </Link>
          )}
        </div>
        <div className="grid-cards mt-3">
          {briefs.slice(0, 3).map((b) => (
            <PlanCard key={b.plan.id} b={b} />
          ))}
          <Link href="/plans#new" className="empty min-h-[124px] hover:text-head">
            {consultant ? "Новый клиент" : "Новый план"}
          </Link>
        </div>

        <div className="sect" id="tools">
          <h2>Инструменты</h2>
          <span className="mut">работают вместе и по отдельности</span>
        </div>
        <div className="tcs mt-3">
          {tools.map((t, i) => (
            <article key={t.key} className={`tc ${t.soon ? "tc-soon" : ""}`} style={{ ["--k" as string]: t.cover, ["--pr" as string]: `${t.progress ?? 0}%` }}>
              <div className="tc-cover">
                {t.soon ? <span className="tc-bg">Скоро</span> : t.mine ? <span className="tc-bg">Ваш</span> : null}
                <span className="tc-no">{String(i + 1).padStart(2, "0")}</span>
                {t.name}
              </div>
              <div className="tc-body">
                <div className="tc-kk">
                  <span>{t.kicker}</span>
                  <span>
                    {PLATFORM_MAKER || PLATFORM_NAME} · {t.version}
                  </span>
                </div>
                <p>{t.desc}</p>
                <div className="tc-fx">
                  {t.facts.map(([big, small]) => (
                    <div key={big + small}>
                      <b>{big}</b>
                      <span>{small}</span>
                    </div>
                  ))}
                </div>
                <div className="tc-fd">
                  <span>Даёт в ASDIC</span>
                  {"ASDIC".split("").map((c, j) => (
                    <i key={j} className={t.feeds.includes(j) ? "on" : ""}>
                      {c}
                    </i>
                  ))}
                </div>
                <div className="tc-ft">
                  <span className="min-w-0 truncate">{t.foot}</span>
                  {t.action && (
                    <Link href={t.action.href} className="btn btn-sm">
                      {t.action.label}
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
              <h2>Последнее</h2>
            </div>
            <div className="list-rows mt-3">
              {recent.map((r) => (
                <Link key={r.href} href={r.href} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[130px_minmax(0,1fr)_auto]">
                  <span className="dim hidden text-[14px] sm:block">{fmtDate(r.at)}</span>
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
function PlanCard({ b }: { b: PlanBrief }) {
  return (
    <Link href={`/plans/${b.plan.id}`} className="card card-p block hover:border-line-2">
      <h3 className="truncate">{b.who}</h3>
      <div className="ln" style={{ ["--v" as string]: `${b.percent}%` }}>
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
        <span>
          Этап {b.letter} · {b.stagePercent}%
        </span>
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
