/* eslint-disable @next/next/no-img-element -- статичные картинки из public, оптимизатор не нужен */
import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { ChatVsAsdic } from "@/components/ChatVsAsdic";
import { Asdic } from "@/components/ui";
import { SIGNUP_CREDITS, TIERS, estimate } from "@/lib/billing/tiers";
import { PLATFORM_MAKER, PLATFORM_NAME } from "@/lib/platform";
import { ASDIC } from "@/method/asdic";
import { Globe } from "@/components/Globe";
import { AsdicLockup } from "@/components/Mark";

/** Три дорожки: консультанты первыми, но владелец и отдел маркетинга покупают сами */
const ROUTES = [
  { k: "Основной путь", t: "Я консультант", d: "Веду несколько клиентов, отправляю им анкеты, собираю стратегию и подписываю решения вместе с клиентом.", cta: "Открыть кабинет", tier: "тариф Консультант", href: "/signup?as=consultant", main: true },
  { k: "Сам для себя", t: "Для своего бизнеса", d: "Собираю стратегию своей компании шаг за шагом. Плачу только за то, что делает ИИ.", cta: "Начать свой план", tier: "тариф Pro", href: "/signup?as=owner" },
  { k: "Компания", t: "Для отдела маркетинга", d: "Команда, роли и общий запас кредитов. Понятно, кто готовит, а кто подписывает.", cta: "Подключить команду", tier: "тариф Команда", href: "/signup?as=team" },
];

export const metadata: Metadata = {
  title: "ASDIC™ · стратегия бизнеса, которая не забывает ни одного шага",
  description:
    "Чат-бот рисует пиксели, ASDIC™ собирает картину. Пять этапов от точки A до точки B: ИИ делает черновую работу, каждый шаг сверяется со всем планом, ключевые решения подписываете вы.",
};

const PROOFS = [
  {
    t: "Ничего не забывается",
    d: "Точка A, цели, подписанные решения и источники хранятся в плане. Каждый новый запрос к ИИ получает их целиком, а не по памяти разговора.",
  },
  {
    t: "Каждый шаг проверен",
    d: "Цитаты сверяются с текстом источника, непроверяемые отбрасываются. Перед итогом ИИ ищет противоречия между записями: цифры, сроки, сегменты.",
  },
  {
    t: "Решения подписывает человек",
    d: "Светофор делит задачи по цене ошибки. Зелёное и жёлтое ИИ делает сам или под проверкой, красное решаете вы, и в плане остаётся, кто и почему выбрал.",
    red: true,
  },
];

const STAGES = [
  { num: "01", t: "Analysis", ru: "Анализ", q: "Где мы сейчас?", get: "Рынок, клиенты, конкуренты, проблемы ниши и главное узкое место бизнеса.", when: "День 1" },
  { num: "02", t: "Strategy", ru: "Стратегия", q: "Куда идём?", get: "Цель с числом и датой, расчёт заявок и продаж, сегменты, позиционирование, бюджет.", when: "Неделя 1" },
  { num: "03", t: "Design", ru: "Дизайн", q: "Какой формы?", get: "Предложение, бренд-борд с палитрами и шрифтом, опыт клиента, большая идея.", when: "Неделя 2" },
  { num: "04", t: "Interaction", ru: "Взаимодействие", q: "Как дойти до клиента?", get: "Путь клиента, каналы «нужен, позже, не нужен», план действий с ответственными.", when: "Месяц 1" },
  { num: "05", t: "Control", ru: "Контроль", q: "Идём ли к цели?", get: "Сверка факта с целью раз в неделю, месяц или квартал, отклонения и новый круг.", when: "Каждый месяц" },
];

const TOOLS: { t: string; d: string; price: string; href?: string; cta?: string; soon?: boolean; img?: string }[] = [
  { t: "Тест готовности стратегии", d: "10 вопросов и оценка по пяти этапам: где у вас пробел и с чего начать.", price: "Бесплатно, без регистрации", href: "/test", cta: "Пройти тест" },
  { t: "Светофор решений", d: "Четыре вопроса о задаче: что можно поручить ИИ, а что должен решать человек.", price: "Бесплатно, без регистрации", href: "/classify", cta: "Открыть" },
  { t: "Калькулятор цели", d: "Желаемая выручка к дате превращается в заявки и продажи в месяц и в день, с оценкой, реальна ли цель.", price: "Бесплатно, без регистрации", href: "/calc", cta: "Посчитать" },
  { t: "Бренд-борд", d: "Знак, три палитры с объяснением (ваша, по трендам и против конкурентов), шрифт, пример применения.", price: `≈ ${estimate("image")} кредита`, href: "/signup", cta: "Начать план", img: "/home/brand-board.webp" },
  { t: "Каналы и контент-план", d: "Какие каналы нужны сейчас, какие позже, а какие не нужны вовсе, и контент-план на 90 дней.", price: `от ${estimate("draft_sources")} кредитов`, href: "/signup", cta: "Начать план", img: "/home/channels.webp" },
  { t: "Анкеты", d: "Опрос клиентов или бриф по ссылке, без рекламы. Кабинет результатов с графиками, ответы одной кнопкой уходят в план.", price: "1 анкета бесплатно", href: "/signup?next=%2Fsurveys", cta: "Создать анкету" },
];

const TIER_FOR: Record<string, string> = {
  free: "Попробовать",
  pro: "Для своего бизнеса",
  team: "Для отдела маркетинга",
  consultant: "Для консультантов",
};
const TIER_ROUTE: Record<string, string> = { free: "owner", pro: "owner", team: "team", consultant: "consultant" };

const FAQ = [
  {
    q: "Чем это лучше, чем спросить ChatGPT или Claude напрямую?",
    a: "Чат отвечает на последний вопрос. ASDIC ведёт по методике из пяти этапов, хранит всё, что уже решено, и даёт ИИ каждый раз точное задание с полным контекстом плана. Поэтому шаги не противоречат друг другу, а пропущенный шаг видно сразу.",
  },
  {
    q: "Какой ИИ внутри?",
    a: "Модели Claude от Anthropic. На тестах качество анализа было заметно выше, чем у дешёвых моделей. Полный список сервисов, которые обрабатывают данные, есть на странице «Доверие».",
  },
  {
    q: "Сколько времени уходит на стратегию?",
    a: "Анализ можно собрать за день, стратегию за неделю. Дальше всё зависит от того, как быстро вы принимаете красные решения: ИИ их не принимает за вас.",
  },
  {
    q: "Что будет с моими данными?",
    a: "План открыт только вашему аккаунту. Мы не обучаем на ваших данных модели, и по условиям Anthropic данные из API тоже не идут в обучение. Подробности на странице «Доверие».",
  },
  {
    q: "Что такое кредиты?",
    a: `Каждая операция ИИ стоит фиксированное число кредитов, цена видна до запуска. При регистрации дают ${SIGNUP_CREDITS} кредитов, тариф пополняет их каждый месяц. Полный план обходится примерно в 200–350 кредитов.`,
  },
  {
    q: "Подходит ли это консультантам и агентствам?",
    a: "Да. Тариф «Консультант» рассчитан на работу с несколькими клиентами: вы готовите варианты, а красные решения подписывает собственник бизнеса.",
  },
];

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Первый экран: платформа, глобус и три дорожки */}
        <section className="pub-hero">
          <Globe variant="site" />
          <div className="pub-x">
            <div className="lbl">
              {PLATFORM_NAME}
              {PLATFORM_MAKER ? ` by ${PLATFORM_MAKER}` : ""} · 6 инструментов · ASDIC™ {ASDIC.version}
            </div>
            <h1>
              Авторские
              <br />
              бизнес-системы.
            </h1>
            <div className="pub-sub">Knowledge-led. AI-assisted.</div>
            <p>ИИ собирает, считает и предлагает. Решения, от которых зависит бизнес, остаются за человеком.</p>
            <div className="flex flex-wrap items-center gap-2.5">
              <Link href="/signup" className="btn btn-primary btn-lg">
                Начать бесплатно
              </Link>
              <Link href="/test" className="btn btn-lg">
                Тест готовности <small>3 мин</small>
              </Link>
            </div>
            <p className="cap">{SIGNUP_CREDITS} кредитов на старте, карта не нужна.</p>
          </div>
        </section>
        <section className="mx-auto grid max-w-6xl gap-3.5 px-4 pb-14 md:grid-cols-3 md:px-6">
          {ROUTES.map((r) => (
            <div key={r.t} className={`route ${r.main ? "route-main" : ""}`}>
              <div className="lbl" style={r.main ? { color: "var(--head)" } : undefined}>
                {r.k}
              </div>
              <h2 className="text-[24px]">{r.t}</h2>
              <p>{r.d}</p>
              <div className="flex flex-col items-start gap-3">
                <Link href={r.href} className="btn">
                  {r.cta}
                </Link>
                <span className="lbl">{r.tier}</span>
              </div>
            </div>
          ))}
        </section>

        {/* Главный инструмент */}
        <section className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:px-6 md:py-20">
            <div className="grid max-w-4xl gap-5">
              <AsdicLockup size={30} />
              <h2 className="text-[34px] leading-[1.05] md:text-[56px]">
                Чат-бот рисует пиксели.
                <br />
                <Asdic /> собирает картину.
              </h2>
              <p className="prose-w mut text-[18px] leading-[27px]">
                Пять этапов от точки A, где бизнес сейчас, до точки B, куда вы хотите прийти. ИИ делает черновую работу, каждый шаг сверяется со всем планом, а ключевые решения подписываете вы.
              </p>
            </div>
            <div className="card min-w-0 overflow-hidden p-2 md:p-3">
              <img src="/home/pages.webp" alt="Страницы готовой стратегии в четырёх темах оформления: титул, стратегия на одной странице, цифры цели, дорожная карта" className="w-full rounded-[8px]" />
            </div>
          </div>
        </section>

        {/* Почему не просто чат */}
        <section id="why" className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:px-6 md:py-20">
            <div className="grid max-w-3xl gap-3">
              <span className="cap">Почему не просто чат</span>
              <h2 className="md:text-[40px] md:leading-[46px]">Стратегия состоит из десятков решений, которые должны сходиться</h2>
              <p className="prose-w">Чат хорошо отвечает на один вопрос. Стратегию он собирает по кусочку, и к концу разговора первые куски теряются.</p>
            </div>
            <ChatVsAsdic />
            <div className="grid gap-4 md:grid-cols-3">
              {PROOFS.map((p) => (
                <div key={p.t} className="card grid content-start gap-3 p-5 md:p-6">
                  <i className="dot" style={{ background: p.red ? "var(--red)" : "var(--head)" }} />
                  <h3>{p.t}</h3>
                  <p>{p.d}</p>
                </div>
              ))}
            </div>
            <div className="grid items-center gap-6 md:grid-cols-[1fr_1.2fr]">
              <div className="grid gap-3">
                <span className="cap">Так выглядит проверка</span>
                <h3>ИИ сам находит, где план спорит сам с собой</h3>
                <p>
                  Пример из демо-плана: контрольная точка ждёт 10 новых клиентов к 31 марта, а реклама стартует только 1 марта. Платформа показывает обе записи и предлагает исправление. Принять его или оставить как есть с объяснением решаете вы.
                </p>
              </div>
              <div className="card min-w-0 overflow-hidden p-2">
                <img src="/home/contradiction.webp" alt="Окно найденного противоречия между контрольной точкой и датой старта рекламы" className="w-full rounded-[8px]" loading="lazy" />
              </div>
            </div>
          </div>
        </section>

        {/* Как это работает */}
        <section id="how" className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:px-6 md:py-20">
            <div className="grid max-w-3xl gap-3">
              <span className="cap">Как это работает</span>
              <h2 className="md:text-[40px] md:leading-[46px]">Пять этапов, и вы всегда знаете следующий шаг</h2>
              <p className="prose-w">
                Каждый этап отвечает на один вопрос и закрывается только после проверки. Внутри этапа задачи окрашены светофором:{" "}
                <span className="whitespace-nowrap"><i className="dot dot-green" /> ИИ делает сам,</span>{" "}
                <span className="whitespace-nowrap"><i className="dot dot-yellow" /> ИИ делает, вы проверяете,</span>{" "}
                <span className="whitespace-nowrap"><i className="dot dot-red" /> решаете вы.</span>
              </p>
            </div>
            <ol className="grid gap-3 md:grid-cols-5">
              {STAGES.map((s) => (
                <li key={s.num} className="card grid content-start gap-3 p-5">
                  <div className="flex items-center justify-between">
                    <span className="cap">{s.num}</span>
                    <span className="chip">{s.when}</span>
                  </div>
                  <div>
                    <h3>{s.t}</h3>
                    <span className="cap">{s.ru}</span>
                  </div>
                  <p className="text-head">{s.q}</p>
                  <p className="text-[14px] leading-[21px]">{s.get}</p>
                </li>
              ))}
            </ol>
            <div className="grid items-center gap-6 md:grid-cols-[1.2fr_1fr]">
              <div className="card min-w-0 overflow-hidden p-2">
                <img src="/home/control.webp" alt="Экран Контроля: факт против цели по трём показателям" className="w-full rounded-[8px]" loading="lazy" />
              </div>
              <div className="grid gap-3">
                <span className="cap">Control</span>
                <h3>Стратегия не ложится в стол</h3>
                <p>
                  Когда стратегия утверждена, платформа напоминает о сверке, показывает, где вы должны быть к этой дате, и насколько отстаёте или опережаете. Отклонение видно в первый же месяц, а не в конце года.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Пример */}
        <section id="example" className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 md:grid-cols-[1fr_1.3fr] md:px-6 md:py-20">
            <div className="grid content-start gap-4">
              <span className="cap">Пример результата</span>
              <h2 className="md:text-[40px] md:leading-[46px]">Стратегия, которую не стыдно показать совету директоров</h2>
              <p>
                Демо-компания «Зерно», обжарщик кофе: рост с 48 до 90 млн ₽ через выход в Поволжье. Стратегия на одной странице, цели с цифрами, дорожная карта, SWOT, каналы и контрольные точки. Компания вымышленная, документ собран в платформе целиком.
              </p>
              <div className="flex flex-wrap gap-3">
                <a href="/primer/zerno-strategiya.html" target="_blank" className="btn btn-primary">Открыть пример</a>
                <a href="/primer/zerno-strategiya.pdf" target="_blank" className="btn">Скачать PDF</a>
              </div>
              <p className="cap">Выгрузка в PDF, Word, Markdown и веб-страницу, четыре темы оформления, ваш логотип на титуле.</p>
            </div>
            <a href="/primer/zerno-strategiya.html" target="_blank" className="card block min-w-0 overflow-hidden p-2 hover:border-line-2">
              <img src="/home/pages-dark.webp" alt="Страницы примера стратегии «Зерно: рост 2027» в тёмной теме" className="w-full rounded-[8px]" loading="lazy" />
            </a>
          </div>
        </section>

        {/* Инструменты */}
        <section id="tools" className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:px-6 md:py-20">
            <div className="grid max-w-3xl gap-3">
              <span className="cap">Инструменты</span>
              <h2 className="md:text-[40px] md:leading-[46px]">Можно начать с одной задачи</h2>
              <p className="prose-w">Каждый инструмент решает одну задачу за минуты, а его результат становится частью вашего плана.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {TOOLS.map((t) => (
                <div key={t.t} className={`card grid min-w-0 grid-cols-1 content-start gap-3 overflow-hidden p-5 ${t.soon ? "opacity-70" : ""}`}>
                  {t.img && (
                    <div className="-mx-5 -mt-5 mb-1 h-36 overflow-hidden border-b border-line">
                      <img src={t.img} alt="" className="block h-full w-full object-cover object-top" />
                    </div>
                  )}
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="text-[19px] leading-[26px]">{t.t}</h3>
                  </div>
                  <p className="text-[15px] leading-[22px]">{t.d}</p>
                  <div className="mt-auto flex items-center justify-between gap-3 pt-2">
                    <span className="cap">{t.price}</span>
                    {t.href && (
                      <Link href={t.href} className="btn">{t.cta}</Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Консультантам */}
        <section className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-6 px-4 py-14 md:grid-cols-[1.4fr_1fr] md:items-center md:px-6">
            <div className="grid gap-3">
              <span className="cap">Консультантам и агентствам</span>
              <h2>Ведите клиентов по одной методике</h2>
              <p className="prose-w">
                Вы готовите анализ и варианты, клиент подписывает красные решения сам. Ответственность за выбор на собственнике, а у вас остаётся проверяемый журнал: кто, когда и почему.
              </p>
            </div>
            <div className="md:justify-self-end">
              <a href="#pricing" className="btn">Тариф «Консультант»</a>
            </div>
          </div>
        </section>

        {/* Доверие */}
        <section className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-14 md:grid-cols-3 md:px-6">
            <div className="grid content-start gap-3">
              <span className="cap">Доверие</span>
              <h2>Мы говорим, кто обрабатывает ваши данные</h2>
              <Link href="/trust" className="link">Страница «Доверие и данные» →</Link>
            </div>
            <div className="card grid content-start gap-2 p-5">
              <h3 className="text-[19px]">ИИ: Claude от Anthropic</h3>
              <p className="text-[15px] leading-[22px]">Названа модель и компания. Данные из API не идут на обучение моделей и удаляются у Anthropic в течение 30 дней.</p>
            </div>
            <div className="card grid content-start gap-2 p-5">
              <h3 className="text-[19px]">Серверы в Германии</h3>
              <p className="text-[15px] leading-[22px]">Платформа и база данных работают во Франкфурте. Оплату принимает Paddle, карты к нам не попадают.</p>
            </div>
          </div>
        </section>

        {/* Тарифы */}
        <section id="pricing" className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 md:px-6 md:py-20">
            <div className="grid max-w-3xl gap-3">
              <span className="cap">Тарифы</span>
              <h2 className="md:text-[40px] md:leading-[46px]">Платите за глубину, а не за доступ</h2>
              <p className="prose-w">Все этапы метода доступны на любом тарифе. Тариф определяет, сколько ИИ-работы в месяц входит в цену. За год платите 10 месяцев.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {TIERS.map((t) => {
                const rec = t.key === "consultant";
                return (
                  <div key={t.key} className="card flex flex-col gap-4 p-5" style={rec ? { borderColor: "var(--head)", boxShadow: "inset 0 0 0 1px var(--head)" } : undefined}>
                    <span className={`lbl ${rec ? "text-head" : ""}`}>{TIER_FOR[t.key]}</span>
                    <h3>{t.name}</h3>
                    <div>
                      <span className="kpi text-head">${t.priceMonth}</span>
                      <span className="cap">в месяц{t.credits ? ` · ${t.credits.toLocaleString("ru-RU")} кредитов` : ""}</span>
                    </div>
                    <ul className="lvs" style={{ margin: 0 }}>
                      {t.features.map((f) => (
                        <li key={f}>{f}</li>
                      ))}
                    </ul>
                    <Link href={`/signup?as=${TIER_ROUTE[t.key]}`} className={`btn mt-auto justify-center ${rec ? "btn-primary btn-plain" : ""}`}>
                      {t.priceMonth ? "Начать с Free" : "Начать бесплатно"}
                    </Link>
                  </div>
                );
              })}
            </div>
            <div className="card card-p min-w-0">
              <h3>Что стоит на готовом документе</h3>
              <div className="tb-wrap mt-4">
                <table className="tb" style={{ minWidth: 620 }}>
                  <thead>
                    <tr>
                      <th>Тариф</th>
                      <th>Знак платформы</th>
                      <th>Знак метода</th>
                      <th>Гриф NDA</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="text-head">Free</td>
                      <td>Водяной знак «Сделано в {PLATFORM_NAME}»</td>
                      <td>«По методу ASDIC™»</td>
                      <td>Нет</td>
                    </tr>
                    <tr>
                      <td className="text-head">Pro, Команда, Консультант</td>
                      <td>Нет</td>
                      <td>«По методу ASDIC™», одна строка в подвале</td>
                      <td>Есть, включён сразу</td>
                    </tr>
                    <tr>
                      <td className="text-head">
                        Агентство · свой бренд <span className="chip ml-1">скоро</span>
                      </td>
                      <td>Нет</td>
                      <td>Нет, только знак агентства</td>
                      <td>Есть, включён сразу</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <p className="cap mt-4">
                Логотип платформы на документ не ставится: документ принадлежит консультанту и его клиенту. Гриф NDA знак метода не убирает, это два разных переключателя.
              </p>
            </div>
          </div>
        </section>

        {/* Вопросы */}
        <section className="border-t border-line">
          <div className="mx-auto grid max-w-6xl gap-8 px-4 py-16 md:grid-cols-[1fr_1.6fr] md:px-6">
            <div className="grid content-start gap-3">
              <span className="cap">Вопросы</span>
              <h2>Частые вопросы</h2>
            </div>
            <div className="grid gap-2">
              {FAQ.map((f) => (
                <details key={f.q} className="card group p-5">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 text-head">
                    {f.q}
                    <span className="text-muted transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Финальный CTA */}
        <section className="border-t border-line">
          <div className="mx-auto grid max-w-6xl justify-items-start gap-5 px-4 py-16 md:px-6 md:py-24">
            <h2 className="max-w-3xl md:text-[40px] md:leading-[46px]">Узнайте, с какого этапа начинать именно вам</h2>
            <p className="prose-w">Десять вопросов, три минуты и оценка по каждому этапу. Результат сразу ведёт в нужное место плана.</p>
            <div className="flex flex-wrap gap-3">
              <Link href="/test" className="btn btn-primary btn-lg">Пройти тест</Link>
              <Link href="/signup" className="btn btn-lg">Начать бесплатно</Link>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
