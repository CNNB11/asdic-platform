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
export function Dashboard({ survey, rs, recips, filters, cmp, href, mode, insightsAction }: Props) {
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
    <div className="grid gap-6">
      <section className="card grid gap-5 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3>Воронка ответов</h3>
          {f.medianSec != null && <span className="cap">Медиана прохождения {Math.max(1, Math.round(f.medianSec / 60))} мин</span>}
        </div>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {stages.map((s, i) => (
            <div key={s.l} className="rounded-xl border border-line p-3">
              <div className="cap">{s.l}</div>
              <div className="text-[28px] leading-9 text-head tabular-nums">{s.n}</div>
              {i > 0 && (
                <div className="cap">
                  {pct(s.n, stages[i - 1].n)}% от предыдущего{i > 1 ? ` · ${pct(s.n, s.base)}% от всех` : ""}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            <div className="cap mb-2">Законченные анкеты по дням</div>
            <DailyChart days={daily(rs)} />
          </div>
          <div>
            <div className="cap mb-2">Где бросают</div>
            {drops.length === 0 ? (
              <p className="cap">Незаконченных анкет нет</p>
            ) : (
              <ul className="grid gap-1.5">
                {drops.map((d) => (
                  <li key={d.q.id} className="text-sm">
                    <span className="text-head">{d.n}</span> остановились на вопросе «{d.q.text}»
                  </li>
                ))}
              </ul>
            )}
            {f.unsubscribed > 0 && <p className="cap mt-2">Отписались: {f.unsubscribed}</p>}
          </div>
        </div>
      </section>

      <section className="card grid gap-3 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3>Главные выводы</h3>
          {insightsAction}
        </div>
        {!ins ? (
          <p className="cap">{mode === "owner" ? "ИИ прочитает все ответы и даст 3–5 выводов с цифрами, сгруппирует текстовые ответы по темам и подскажет, каких данных не хватает." : "Выводы ещё не готовы."}</p>
        ) : (
          <>
            {ins.warning && <p className="rounded-lg border border-amber/50 px-3 py-2 text-sm">{ins.warning}</p>}
            <ol className="grid list-decimal gap-3 pl-5">
              {ins.findings.map((x, i) => (
                <li key={i}>
                  <div className="text-head">{x.title}</div>
                  <div className="text-sm">{x.detail}</div>
                  <div className="cap">на {x.basedOn} ответах</div>
                </li>
              ))}
            </ol>
            <p className="cap">
              Сводка от {new Date(ins.at).toLocaleDateString("ru-RU")} по {ins.n} анкетам{done.length !== ins.n ? `; с тех пор ответов стало ${done.length}` : ""}.
            </p>
            {mode === "owner" && ins.gaps.length > 0 && (
              <div className="grid gap-1">
                <div className="cap">Чего не хватает</div>
                <ul className="grid list-disc gap-1 pl-5 text-sm">
                  {ins.gaps.map((g, i) => (
                    <li key={i}>{g}</li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}
      </section>

      {segQs.length > 0 && (
        <section className="grid gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="cap">Сравнить сегменты:</span>
            <Link href={`${href}${qsOf(filters)}`} className={`chip ${!cmpQ ? "border-[#666] text-head" : ""}`}>
              нет
            </Link>
            {segQs.map((q) => (
              <Link key={q.id} href={`${href}${qsOf(filters, q.id)}`} className={`chip ${cmpQ?.id === q.id ? "border-[#666] text-head" : ""}`}>
                {q.text}
              </Link>
            ))}
          </div>
          <details className="card p-4" open={filters.length > 0}>
            <summary className="cursor-pointer text-head">
              Фильтр{filters.length ? `: ${view.length} из ${done.length} анкет` : ""}
            </summary>
            <div className="mt-3 grid gap-3">
              {segQs.map((q) => (
                <div key={q.id} className="grid gap-1.5">
                  <span className="cap">{q.text}</span>
                  <div className="flex flex-wrap gap-1.5">
                    {q.options!.map((o) => {
                      const on = filters.some((x) => x.q === q.id && x.v === o.id);
                      return (
                        <Link key={o.id} href={toggle(q.id, o.id)} className={`chip ${on ? "border-head text-head" : ""}`} scroll={false}>
                          {on ? "✓ " : ""}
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

      {view.length > 0 && view.length < MIN_SAMPLE && <p className="cap">В выборке меньше {MIN_SAMPLE} анкет: доли ненадёжны.</p>}

      <section className="grid gap-4">
        {qs
          .filter((q) => q.type !== "info" && q.type !== "consent" && !q.personal && q.type !== "email" && q.type !== "phone")
          .map((q) => {
            const st = questionStat(q, qs, q.id === cmpQ?.id ? [{ key: "all", label: "Выборка", rs: view }] : series);
            const themes = ins?.themes[q.id];
            const others = q.other && mode === "owner" ? otherTexts(q, view) : [];
            return (
              <article key={q.id} className="card grid gap-3 p-5">
                <div>
                  {q.block && <div className="cap">{q.block}</div>}
                  <h3 className="text-[18px] leading-6">{q.text}</h3>
                  <div className="cap">
                    Ответили {st.answered}
                    {q.type === "multi" ? " · можно было выбрать несколько, отсортировано по частоте" : ""}
                    {q.showIf ? " · вопрос видят не все" : ""}
                  </div>
                </div>
                {st.answered === 0 ? (
                  <p className="cap">Ответов нет</p>
                ) : (
                  <>
                    {st.bars.length > 0 && <BarChart bars={st.bars} base={st.base} series={q.id === cmpQ?.id ? ["Выборка"] : series.map((s) => s.label)} />}
                    {st.numbers && (
                      <p className="cap">
                        Среднее {st.numbers.mean.toFixed(1)} · медиана {st.numbers.median} · от {st.numbers.min} до {st.numbers.max}
                      </p>
                    )}
                    {themes?.length ? (
                      <ul className="grid gap-2">
                        {themes.map((t, i) => (
                          <li key={i} className="border-l border-line pl-3">
                            <span className="text-head">{t.theme}</span> <span className="cap">{t.count}</span>
                            {t.quotes.map((x, j) => (
                              <div key={j} className="text-sm">
                                «{x}»
                              </div>
                            ))}
                          </li>
                        ))}
                      </ul>
                    ) : mode === "owner" && st.texts?.length ? (
                      <ul className="grid gap-1.5">
                        {st.texts.slice(-8).reverse().map((t, i) => (
                          <li key={i} className="border-l border-line pl-3 text-sm">
                            «{t.slice(0, 400)}»
                          </li>
                        ))}
                        {st.texts.length > 8 && <li className="cap">…и ещё {st.texts.length - 8}. Темы с цитатами появятся после «Выводов ИИ».</li>}
                      </ul>
                    ) : st.texts?.length ? (
                      <p className="cap">Развёрнутые ответы: {st.texts.length}. Темы появятся после разбора ИИ.</p>
                    ) : null}
                    {others.length > 0 && (
                      <details>
                        <summary className="cap cursor-pointer">«Другое»: {others.length}</summary>
                        <ul className="mt-2 grid gap-1 text-sm">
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
