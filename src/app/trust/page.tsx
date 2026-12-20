import type { Metadata } from "next";
import Link from "next/link";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { Asdic } from "@/components/ui";

export const metadata: Metadata = {
  title: "Доверие и данные · ASDIC™",
  description: "Какой ИИ работает в ASDIC™, кто обрабатывает данные, где они хранятся, что уже есть и чего пока нет.",
};

const SUBPROCESSORS = [
  {
    name: "Anthropic PBC",
    where: "США",
    what: "ИИ: модели Claude пишут черновики, варианты решений, критику, ищут в интернете и проверяют противоречия.",
    data: "Текст плана, нужный для конкретной операции: точки A и B, записи этапов, выдержки из загруженных источников.",
    link: "https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-commercial-api-data",
  },
  {
    name: "Render Services, Inc.",
    where: "серверы во Франкфурте, Германия",
    what: "Хостинг платформы и база данных Postgres, в которой лежат планы, файлы и результаты теста.",
    data: "Все данные аккаунта и планов.",
    link: "https://render.com/privacy",
  },
  {
    name: "Paddle.com Market Ltd",
    where: "Великобритания",
    what: "Оплата подписки и кредитов. Paddle продаёт от своего имени и платит налоги (merchant of record).",
    data: "Почта, страна, данные карты. Карты к нам не попадают, мы видим только статус подписки.",
    link: "https://www.paddle.com/legal/privacy",
  },
  {
    name: "Google LLC (Google Fonts)",
    where: "США",
    what: "Шрифты в визуальных концепциях и бренд-бордах. Браузер загружает их, когда вы открываете визуал.",
    data: "Только технические данные браузера (IP-адрес) при загрузке шрифта. Содержимое плана не передаётся.",
    link: "https://developers.google.com/fonts/faq/privacy",
  },
];

const HAVE = [
  "Названы модель и компания, которая её предоставляет.",
  "Каждая цитата ИИ сверяется с текстом источника, непроверяемые отбрасываются.",
  "Светофор: красные решения принимает и подписывает человек, в плане остаются имя, дата и причина.",
  "История правок каждой записи и журнал всех вызовов ИИ с моделью и стоимостью.",
  "Поиск противоречий между записями плана перед итогом.",
  "Пароли хранятся только в виде хеша, соединение шифруется (HTTPS).",
  "Визуалы открываются в песочнице, скрипты из них вырезаются.",
  "Оплата через Paddle: данные карт к нам не попадают.",
];

const NOT_YET = [
  "Двухфакторный вход.",
  "Выбор страны хранения данных. Сейчас все данные хранятся в Германии; контур с хранением в России и отдельное хранение для Саудовской Аравии в планах.",
  "Удаление аккаунта и выгрузка всех данных одной кнопкой. Пока это делается по запросу.",
  "Сертификаты SOC 2 и ISO 27001.",
  "Типовой договор обработки данных (DPA) для компаний.",
  "Арабская и английская версии этой страницы.",
];

const SIGNS = [
  { cls: "dot-red", t: "Решает человек", d: "Цели, позиционирование, бюджет, бренд, запуск. ИИ готовит варианты с доводами за и против и не выбирает. Под решением остаются имя, дата и причина." },
  { cls: "dot-yellow", t: "ИИ делает, человек проверяет", d: "Расчёты, описания клиентов, планы каналов. Пока человек не принял, это черновик в пунктирной рамке." },
  { cls: "dot-green", t: "ИИ делает сам", d: "Сводки, сценарии, сверка цифр между уровнями. Всё можно открыть и поправить." },
];

const CLIENT_QA = [
  { q: "Кто видит мои данные?", a: "Вы и те, кого вы пригласили в план. Администраторы платформы видят журнал вызовов ИИ: операцию, модель и стоимость." },
  { q: "Учится ли ИИ на моих ответах?", a: "Нет. Данные плана не используются для обучения моделей, ни нами, ни Anthropic." },
  { q: "Откуда ИИ берёт факты?", a: "Из записей плана и загруженных источников. Каждая цитата сверяется с текстом источника, а при поиске в интернете у факта стоит ссылка." },
  { q: "Сколько стоит действие ИИ?", a: "Цена в кредитах написана на кнопке до нажатия. Рядом всегда есть «Сделаю сам» за 0." },
  { q: "Можно ли забрать всё с собой?", a: "Документ выгружается в PDF, Word, Markdown и веб-страницу. Выгрузка всех данных аккаунта пока делается по запросу." },
];

const SECTIONS = [
  { id: "signs", t: "Что делает ИИ и что решает человек" },
  { id: "ai", t: "Какой ИИ мы используем" },
  { id: "data", t: "Какие данные мы храним" },
  { id: "subprocessors", t: "Субподрядчики" },
  { id: "status", t: "Что есть и чего пока нет" },
  { id: "limits", t: "Чем ASDIC не является" },
];

export default function TrustPage() {
  const contact = process.env.CONTACT_EMAIL;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-6xl gap-10 px-4 py-10 md:grid-cols-[220px_1fr] md:px-6 md:py-16">
        <aside className="md:sticky md:top-24 md:self-start">
          <span className="lbl">На этой странице</span>
          <nav className="mt-3 grid gap-2 text-[15px] max-md:gap-0">
            {SECTIONS.map((s) => (
              <a key={s.id} href={`#${s.id}`} className="hover:text-head max-md:py-2.5">{s.t}</a>
            ))}
          </nav>
        </aside>
        <div className="grid max-w-3xl gap-12">
          <div className="grid gap-3">
            <span className="cap">Доверие и данные · обновлено 3 декабря 2026</span>
            <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Кто и как обрабатывает ваши данные</h1>
            <p>
              Стратегия бизнеса содержит цифры и планы, которые не хочется показывать посторонним. Поэтому здесь честно: какой ИИ работает в <Asdic />, кому уходят данные, что уже сделано и чего пока нет.
            </p>
          </div>

          <section id="signs" className="grid scroll-mt-24 gap-4">
            <h2>Что делает ИИ и что решает человек</h2>
            <p>Три знака объяснены один раз и дальше работают по всей платформе. Их отличает не только цвет, но и форма.</p>
            <div className="grid gap-3 md:grid-cols-3">
              {SIGNS.map((x) => (
                <div key={x.t} className="card grid content-start gap-3 p-5">
                  <i className={`dot ${x.cls}`} style={{ width: 14, height: 14 }} />
                  <h3 className="text-[19px] leading-[26px]">{x.t}</h3>
                  <p className="text-[15px] leading-[22px]">{x.d}</p>
                </div>
              ))}
            </div>
            <div className="card min-w-0 p-2">
              <div className="tb-wrap max-sm:px-2">
                <table className="tb tb-stack" style={{ minWidth: 520 }}>
                  <thead>
                    <tr>
                      <th>Вопрос клиента</th>
                      <th>Ответ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {CLIENT_QA.map((x) => (
                      <tr key={x.q}>
                        <td className="text-head">{x.q}</td>
                        <td className="wide">{x.a}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <section id="ai" className="grid scroll-mt-24 gap-3">
            <h2>Какой ИИ мы используем</h2>
            <p>
              Все текстовые операции делают модели <span className="text-head">Claude</span> компании <span className="text-head">Anthropic</span> через их API: сложные решения и бренд-борды делает старшая модель, рутинные черновики и описания файлов делают более быстрые модели того же семейства. Какая модель отработала каждый запрос, записано в журнале ИИ.
            </p>
            <p>
              По условиям Anthropic для коммерческого API запросы и ответы не используются для обучения моделей и удаляются с их серверов в течение 30 дней. Исключения: запросы, помеченные системами безопасности Anthropic как нарушающие правила использования, и требования закона.{" "}
              <a className="link" href="https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-commercial-api-data" target="_blank" rel="noreferrer">Условия Anthropic</a>
            </p>
            <p>Сами мы на ваших данных модели не обучаем.</p>
          </section>

          <section id="data" className="grid scroll-mt-24 gap-3">
            <h2>Какие данные мы храним</h2>
            <ul className="grid gap-2">
              <li>— <span className="text-head">Аккаунт:</span> имя, почта, хеш пароля, тариф и остаток кредитов.</li>
              <li>— <span className="text-head">Планы:</span> записи этапов, история правок, подписанные решения, загруженные файлы и визуалы. План открыт только вашему аккаунту.</li>
              <li>— <span className="text-head">Журнал ИИ:</span> какая операция, модель, сколько токенов и сколько стоила. Его видят администраторы платформы, чтобы разбирать ошибки и считать кредиты.</li>
              <li>
                — <span className="text-head">Тест готовности:</span> почта, ответы и результат. Почту мы просим, чтобы сохранить результат и перенести его в ваш план после регистрации. Письма о стратегии и инструментах отправляем только тем, кто отдельно на это согласился, и не чаще раза в месяц.
              </li>
            </ul>
            <p>
              Чтобы удалить аккаунт, данные теста или выгрузить всё, что мы о вас храним,{" "}
              {contact ? (
                <>
                  напишите на <a className="link" href={`mailto:${contact}`}>{contact}</a> с почты аккаунта.
                </>
              ) : (
                "напишите нам с почты аккаунта."
              )}{" "}
              Мы ответим в течение 30 дней.
            </p>
          </section>

          <section id="subprocessors" className="grid scroll-mt-24 gap-4">
            <h2>Субподрядчики</h2>
            <p>Компании, которые обрабатывают данные по нашему поручению. Если список изменится, мы обновим эту страницу до того, как подключим новую компанию.</p>
            <div className="grid gap-3">
              {SUBPROCESSORS.map((s) => (
                <div key={s.name} className="card grid gap-2 p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h3 className="text-[19px] leading-[26px]">{s.name}</h3>
                    <span className="cap">{s.where}</span>
                  </div>
                  <p className="text-[15px] leading-[22px]">{s.what}</p>
                  <p className="text-[15px] leading-[22px]">
                    <span className="text-head">Какие данные:</span> {s.data}
                  </p>
                  <a className="link cap" href={s.link} target="_blank" rel="noreferrer">Политика конфиденциальности</a>
                </div>
              ))}
            </div>
            <p className="cap">
              Генераторы картинок YandexART и OpenAI подключены в коде, но по умолчанию выключены. Если мы их включим, они появятся в этом списке.
            </p>
          </section>

          <section id="status" className="grid scroll-mt-24 gap-4">
            <h2>Что есть и чего пока нет</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="card grid content-start gap-3 p-5">
                <h3 className="text-[19px]">Уже работает</h3>
                <ul className="grid gap-2 text-[15px] leading-[22px]">
                  {HAVE.map((x) => (
                    <li key={x} className="flex gap-2.5">
                      <i className="dot dot-green mt-2" />
                      <span>{x}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="card grid content-start gap-3 p-5">
                <h3 className="text-[19px]">Пока нет</h3>
                <ul className="grid gap-2 text-[15px] leading-[22px]">
                  {NOT_YET.map((x) => (
                    <li key={x} className="flex gap-2.5">
                      <i className="dot dot-done mt-2" />
                      <span>{x}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section id="limits" className="grid scroll-mt-24 gap-3">
            <h2>Чем ASDIC не является</h2>
            <p>
              <Asdic /> — инструмент для планирования. Он не заменяет юридическую, налоговую, финансовую или медицинскую консультацию. ИИ может ошибаться: поэтому записи, сделанные ИИ, помечены до проверки человеком, а решения с высокой ценой ошибки принимаете вы.
            </p>
            <div>
              <Link href="/signup" className="btn btn-primary">Начать бесплатно</Link>
            </div>
          </section>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
