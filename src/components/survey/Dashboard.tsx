import Link from "next/link";
import type { SurveyInsights, SurveyQuestion } from "@/db/schema";
import { BarChart, DailyChart } from "./BarChart";
import { MIN_SAMPLE, applyFilters, compareSeries, daily, dropOff, funnel, otherTexts, questionStat, type Filter, type Recip, type Resp } from "@/lib/surveys/stats";

interface Props {
  survey: { title: string; questions: SurveyQuestion[]; insights: SurveyInsights | null; views: number };
  rs: Resp[];
  recips: Recip[];
  filters: Filter[];
  cmp?: string;
  /** Адрес страницы без параметров: для ссылок фильтров */
  href: string;
  /** client: ссылка для заказчика, без личных данных и без кнопок */
  mode: "owner" | "client";
  insightsAction?: React.ReactNode;
  /** Кнопка «Принять выводы» для владельца */
  acceptAction?: React.ReactNode;
}

const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

function qsOf(filters: Filter[], cmp?: string) {
  const p = new URLSearchParams();
  filters.forEach((f) => p.append("f", `${f.q}:${f.v}`));
  if (cmp) p.set("cmp", cmp);
  const s = p.toString();
  return s ? `?${s}` : "";
}

/** Кабинет результатов: воронка, выводы ИИ, фильтры и сравнение сегментов, график на каждый вопрос */
export function Dashboard({ survey, rs, recips, filters, cmp, href, mode, insightsAction, acceptAction }: Props) {
  const qs = survey.questions;
  const done = rs.filter((r) => r.status === "completed");
  const view = applyFilters(done, filters);
  const f = funnel(survey.views, recips, rs);
  const drops = dropOff(qs, rs).slice(0, 3);
  const segQs = qs.filter((q) => q.segment && q.options?.length);
  const cmpQ = segQs.find((q) => q.id === cmp);
  const series = cmpQ ? compareSeries(cmpQ, view) : [{ key: "all", label: filters.length ? "Выборка" : "Все", rs: view }];
  const ins = survey.insights;
  const stages = f.sent
    ? [
        { l: "Отправлено", n: f.sent, base: f.sent },
        { l: "Открыли письмо", n: f.opened, base: f.sent },
        { l: "Начали анкету", n: f.started, base: f.sent },
        { l: "Закончили", n: f.completed, base: f.sent },
      ]
    : [
        { l: "Открыли ссылку", n: f.views, base: f.views },
        { l: "Начали анкету", n: f.started, base: f.views },
        { l: "Закончили", n: f.completed, base: f.views },
      ];
  const toggle = (q: string, v: string) => {
    const on = filters.some((x) => x.q === q && x.v === v);
    return `${href}${qsOf(on ? filters.filter((x) => !(x.q === q && x.v === v)) : [...filters, { q, v }], cmp)}`;
  };

  return (
    <div className="grid grid-cols-1 gap-6">
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stages.map((s, i) => (
          <div key={s.l} className="card card-p">
            <div className="lbl">{s.l}</div>
            <b className="kpi mt-2 font-normal text-head">{s.n}</b>
            {i > 0 ? (
              <>
                <div className="ln" style={{ "--v": `${Math.min(100, pct(s.n, s.base))}%` } as React.CSSProperties}>
                  <i />
                </div>
                <div className="text-[13.5px]">{s.n > s.base ? "часть пришла по общей ссылке" : `${pct(s.n, s.base)}% от «${stages[0].l.toLowerCase()}»`}</div>
              </>
            ) : (
              <div className="mt-3 text-[13.5px]">{f.medianSec != null ? `обычно отвечают за ${Math.max(1, Math.round(f.medianSec / 60))} мин` : "точка отсчёта"}</div>
            )}
          </div>
        ))}
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <section className={ins ? (ins.accepted ? "draft-ok" : mode === "owner" ? "draft" : "card") : "card"} style={{ padding: 22 }}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            {!ins ? <h3>Главные выводы</h3> : ins.accepted ? <div className="lbl">Выводы · проверил(а) {ins.accepted.by}</div> : mode === "owner" ? <div className="draft-lb">Выводы ИИ · не проверены</div> : <div className="lbl">Выводы · подготовлены ИИ</div>}
            {insightsAction}
          </div>
          {!ins ? (
            <p className="mt-3 text-[14.5px]">{mode === "owner" ? "ИИ прочитает все ответы и даст 3–5 выводов с цифрами, сгруппирует текстовые ответы по темам и подскажет, каких данных не хватает. Выводы останутся черновиком, пока вы их не примете." : "Выводы ещё не готовы."}</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-4">
              {ins.warning && <p className="note-warn">{ins.warning}</p>}
              <ol className="grid grid-cols-1 gap-4">
                {ins.findings.map((x, i) => (
                  <li key={i} className="grid grid-cols-[26px_minmax(0,1fr)] gap-x-2">
                    <span className="cap num pt-1">{String(i + 1).padStart(2, "0")}</span>
                    <div>
                      <div className="text-[17px] leading-snug text-head">{x.title}</div>
                      <div className="mt-1 text-[14.5px]">{x.detail}</div>
                      <div className="dim mt-1 text-[13.5px]">на {x.basedOn} ответах</div>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="text-[13.5px]">
                Сводка от {new Date(ins.at).toLocaleDateString("ru-RU")} по {ins.n} анкетам{done.length !== ins.n ? `; с тех пор ответов стало ${done.length}` : ""}.
              </p>
              {mode === "owner" && !ins.accepted && acceptAction}
            </div>
          )}
        </section>

        <div className="grid grid-cols-1 content-start gap-6">
          <section className="card card-p">
            <div className="lbl mb-3">Законченные анкеты по дням</div>
            <DailyChart days={daily(rs)} />
          </section>
          <section className="card card-p">
            <div className="lbl">Где бросают</div>
            {drops.length === 0 ? (
              <p className="mt-2 text-[14.5px]">Незаконченных анкет нет.</p>
            ) : (
              <ul className="lvs" style={{ marginBottom: 0 }}>
                {drops.map((d) => (
                  <li key={d.q.id}>
                    <span className="min-w-0">«{d.q.text}»</span>
                    <em className="num">{d.n}</em>
                  </li>
                ))}
              </ul>
            )}
            {f.unsubscribed > 0 && <p className="mt-2 text-[13.5px]">Отписались: {f.unsubscribed}</p>}
          </section>
          {mode === "owner" && ins && ins.gaps.length > 0 && (
            <section className="card card-p">
              <div className="lbl">Чего не хватает</div>
              <ul className="lvs" style={{ marginBottom: 0 }}>
                {ins.gaps.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      {segQs.length > 0 && (
        <section className="grid grid-cols-1 gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="lbl">Сравнить сегменты</span>
            <Link href={`${href}${qsOf(filters)}`} className={`chip chip-wrap ${!cmpQ ? "chip-ok" : ""}`}>
              нет
            </Link>
            {segQs.map((q) => (
              <Link key={q.id} href={`${href}${qsOf(filters, q.id)}`} className={`chip chip-wrap ${cmpQ?.id === q.id ? "chip-ok" : ""}`}>
                {q.text}
              </Link>
            ))}
          </div>
          <details className="card card-p" open={filters.length > 0}>
            <summary className="cursor-pointer text-head">
              Фильтр{filters.length ? `: ${view.length} из ${done.length} анкет` : ""}
            </summary>
            <div className="mt-3 grid grid-cols-1 gap-3">
              {segQs.map((q) => (
                <div key={q.id} className="grid grid-cols-1 gap-1.5">
                  <span className="text-[14px]">{q.text}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {q.options!.map((o) => {
                      const on = filters.some((x) => x.q === q.id && x.v === o.id);
                      return (
                        <Link key={o.id} href={toggle(q.id, o.id)} className={`chip chip-wrap ${on ? "chip-ok" : ""}`} aria-current={on ? "true" : undefined} scroll={false} style={on ? { borderColor: "var(--head)" } : undefined}>
                          {o.label}
                        </Link>
                      );
                    })}
                  </div>
                </div>
              ))}
              {filters.length > 0 && (
                <Link href={`${href}${qsOf([], cmp)}`} className="link w-fit text-sm">
                  Сбросить фильтр
                </Link>
              )}
            </div>
          </details>
        </section>
      )}

      {view.length > 0 && view.length < MIN_SAMPLE && <p className="note-warn">В выборке меньше {MIN_SAMPLE} анкет: доли ненадёжны.</p>}

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {qs
          .filter((q) => q.type !== "info" && q.type !== "consent" && !q.personal && q.type !== "email" && q.type !== "phone")
          .map((q) => {
            const st = questionStat(q, qs, q.id === cmpQ?.id ? [{ key: "all", label: "Выборка", rs: view }] : series);
            const themes = ins?.themes[q.id];
            const others = q.other && mode === "owner" ? otherTexts(q, view) : [];
            return (
              <article key={q.id} className="card card-p grid grid-cols-1 content-start gap-3">
                <div>
                  {q.block && <div className="lbl mb-1.5">{q.block}</div>}
                  <h3 className="text-[18px] leading-6">{q.text}</h3>
                  <div className="mt-1 text-[13.5px]">
                    Ответили {st.answered}
                    {q.type === "multi" ? " · можно было выбрать несколько" : ""}
                    {q.showIf ? " · вопрос видят не все" : ""}
                  </div>
                </div>
                {st.answered === 0 ? (
                  <p className="dim text-[14px]">Ответов нет</p>
                ) : (
                  <>
                    {st.bars.length > 0 && <BarChart bars={st.bars} base={st.base} series={q.id === cmpQ?.id ? ["Выборка"] : series.map((s) => s.label)} />}
                    {st.numbers && (
                      <p className="text-[14px]">
                        Среднее {st.numbers.mean.toFixed(1)} · медиана {st.numbers.median} · от {st.numbers.min} до {st.numbers.max}
                      </p>
                    )}
                    {themes?.length ? (
                      <ul className="grid grid-cols-1 gap-2">
                        {themes.map((t, i) => (
                          <li key={i} className="border-l border-line pl-3">
                            <span className="text-head">{t.theme}</span> <span className="dim num">{t.count}</span>
                            {t.quotes.map((x, j) => (
                              <div key={j} className="text-sm">
                                «{x}»
                              </div>
                            ))}
                          </li>
                        ))}
                      </ul>
                    ) : mode === "owner" && st.texts?.length ? (
                      <ul className="grid grid-cols-1 gap-1.5">
                        {st.texts.slice(-8).reverse().map((t, i) => (
                          <li key={i} className="border-l border-line pl-3 text-sm">
                            «{t.slice(0, 400)}»
                          </li>
                        ))}
                        {st.texts.length > 8 && <li className="text-[13.5px]">…и ещё {st.texts.length - 8}. Темы с цитатами появятся после «Выводов ИИ».</li>}
                      </ul>
                    ) : st.texts?.length ? (
                      <p className="text-[14px]">Развёрнутые ответы: {st.texts.length}. Темы появятся после разбора ИИ.</p>
                    ) : null}
                    {others.length > 0 && (
                      <details>
                        <summary className="cursor-pointer text-[14px]">«Другое»: {others.length}</summary>
                        <ul className="mt-2 grid grid-cols-1 gap-1 text-[14px]">
                          {others.slice(0, 30).map((t, i) => (
                            <li key={i}>«{t.slice(0, 200)}»</li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </>
                )}
              </article>
            );
          })}
      </section>
    </div>
  );
}
