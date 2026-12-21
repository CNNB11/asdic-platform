import Link from "next/link";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePlan } from "@/lib/access";
import { planClosures } from "@/lib/data";
import { deleteCheckin, disableControl, enableControl, saveCheckins } from "@/app/actions";
import { Submit } from "@/components/Submit";
import { CheckinForm } from "@/components/CheckinForm";
import { STATE_LABEL, WINDOW_LABEL, goalStatus, overdue, schedule, type GoalState } from "@/lib/control";
import { dayOf, fmtNum, parseNum } from "@/lib/num";
import { i18n } from "@/i18n/server";
import { makeT, type Lang, type T } from "@/i18n/core";
import { CONTROL } from "@/i18n/dict/control";
import { METHOD } from "@/i18n/dict/method";

/** Состояние цели: без цветов светофора, сильное отставание выделено рамкой */
const STATE_CHIP: Record<GoalState, string> = {
  done: "chip chip-ok",
  on_track: "chip chip-ok",
  behind: "chip",
  far_behind: "chip border-head text-head",
  no_data: "chip",
  no_number: "chip chip-draft",
};

/** Контроль: после закрытия Strategy план сверяется с фактом по окну (неделя, месяц, квартал) */
export default async function ControlPage({ params }: PageProps<"/plans/[planId]/control">) {
  const { planId } = await params;
  const { plan } = await requirePlan(planId);
  const { t, lang } = await i18n(CONTROL);
  const tm = makeT(lang, METHOD);
  const day = (d: Date | string) => dayOf(d, lang);
  const num = (n: number) => fmtNum(n, lang);
  const closures = await planClosures(planId);
  const strategyClosed = closures.some((c) => c.stageKey === "strategy");
  const goals = await db
    .select()
    .from(schema.items)
    .where(and(eq(schema.items.planId, planId), eq(schema.items.sectionKey, "goals")))
    .orderBy(schema.items.createdAt);
  const signed = goals.filter((g) => g.reviewStatus === "signed");
  const checkins = await db.select().from(schema.goalCheckins).where(eq(schema.goalCheckins.planId, planId)).orderBy(schema.goalCheckins.periodDate);
  const c = plan.control;
  const today = new Date().toISOString().slice(0, 10);
  const sch = c ? schedule(c) : null;
  const late = overdue(
    c,
    signed.map((g) => g.id),
    checkins,
  );
  const base = `/plans/${planId}`;

  const far = signed.filter((g) => {
    const f = checkins.filter((x) => x.itemId === g.id).at(-1);
    const v = f ? parseNum(f.value) : null;
    return goalStatus(g.values, c?.startAt ?? g.createdAt.toISOString().slice(0, 10), f && v != null ? { date: f.periodDate, value: v } : undefined).state === "far_behind";
  });

  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid grid-cols-1 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="lbl">
            {t("Этап")} <bdi>C</bdi> · {tm("Контроль")}
          </span>
          {c && sch && (
            <span className="cap">
              {t("сверка {w} · следующая {date}", { w: t(WINDOW_LABEL[c.window]), date: day(sch.next) })}
            </span>
          )}
        </div>
        <h1>{t("План против факта")}</h1>
        <p className="prose-w">{t("Платформа сверяет факт с целями стратегии по выбранному окну: напоминает о сверке, показывает, где вы должны быть к этой дате, и насколько отстаёте или опережаете.")}</p>
      </header>

      {!c && (
        <section className="card card-p grid grid-cols-1 gap-4">
          {strategyClosed ? (
            <>
              <div>
                <h3>{t("Включите контроль")}</h3>
                <p className="cap mt-1">{t("Стратегия закрыта. Выберите, как часто сверять факт с целями. Первая сверка будет через одно окно от даты начала.")}</p>
              </div>
              <form action={enableControl.bind(null, planId)} className="flex flex-wrap items-end gap-4">
                <label className="grid gap-1.5">
                  <span className="cap">{t("Окно сверки")}</span>
                  <select name="window" defaultValue="month" className="field">
                    <option value="week">{t("Неделя")}</option>
                    <option value="month">{t("Месяц")}</option>
                    <option value="quarter">{t("Квартал")}</option>
                  </select>
                </label>
                <label className="grid gap-1.5">
                  <span className="cap">{t("Начало отсчёта")}</span>
                  <input type="date" name="startAt" defaultValue={today} className="field" />
                </label>
                <Submit className="btn btn-primary">{t("Включить контроль")}</Submit>
              </form>
            </>
          ) : (
            <div className="empty">
              <span className="text-head">{t("Контроль включится после стратегии")}</span>
              <span className="prose-w">{t("Сначала подпишите цели с цифрами и закройте этап S, «Стратегия»: без целевых чисел сверять нечего.")}</span>
              <Link href={`${base}/strategy`} className="btn">
                {t("Открыть этап S")}
              </Link>
            </div>
          )}
        </section>
      )}

      {late && (
        <p className="note-warn">
          {t("Пора внести факт за {date}: не заполнено целей {n}.", { date: day(late.date), n: late.missing })}{" "}
          <a href="#fact" className="link">
            {t("Внести факт")}
          </a>
        </p>
      )}

      {far.length > 0 && (
        <section className="card card-p sign-card">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <i className="dot dot-red" aria-hidden="true" />
            <h3 className="min-w-0 flex-1 basis-64">{far.length === 1 ? t("Решение за вами: цель сильно отстаёт") : t("Решение за вами: сильно отстают цели: {n}", { n: far.length })}</h3>
            <span className="chip chip-wait">{t("Ждёт вашего решения")}</span>
          </div>
          <p className="cap mt-2">{t("Платформа не меняет цель сама. Откройте её, чтобы пересмотреть число или срок и подписать заново, либо оставьте как есть и запишите причину в комментарии к факту.")}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            {far.map((g) => (
              <Link key={g.id} href={`${base}/items/${g.id}`} className="btn btn-red h-auto min-h-10 max-w-full whitespace-normal py-2 text-start" dir="auto">
                {String(g.values.metric || g.values.goal || "") || t("Цель")}
              </Link>
            ))}
          </div>
        </section>
      )}

      {c && signed.length === 0 && <p className="empty">{t("Подписанных целей пока нет. Контроль сверяет только цели, которые подписал человек.")}</p>}

      <div className={c && signed.length > 0 ? "dcg" : "grid grid-cols-1"}>
        <div className={`grid grid-cols-1 content-start gap-4 ${signed.length > 1 ? "2xl:grid-cols-2" : ""}`}>
          {signed.map((g) => {
            const mine = checkins.filter((x) => x.itemId === g.id);
            const facts = mine.map((x) => ({ date: x.periodDate, value: parseNum(x.value)! })).filter((x) => x.value != null);
            const last = facts[facts.length - 1];
            const st = goalStatus(g.values, c?.startAt ?? g.createdAt.toISOString().slice(0, 10), last);
            const unit = String(g.values.unit ?? "");
            const pct = "progress" in st && st.progress != null ? Math.max(0, Math.min(100, Math.round(st.progress * 100))) : 0;
            const ahead = "deviation" in st && st.deviation != null && st.a != null && st.b != null ? st.deviation >= 0 === st.b >= st.a : null;
            return (
              <section key={g.id} className="card card-p grid grid-cols-1 content-start gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <span className="lbl" dir="auto">{String(g.values.metric ?? "") || t("Цель")}</span>
                    <h3 className="mt-1" dir="auto">{String(g.values.goal ?? "")}</h3>
                  </div>
                  <span className={STATE_CHIP[st.state]}>{t(STATE_LABEL[st.state])}</span>
                </div>
                <div>
                  <b className="kpi text-head">
                    {last ? num(last.value) : "—"} <span className="cap">{unit}</span>
                  </b>
                  <span className="cap">{last ? t("факт на {date}", { date: day(last.date) }) : t("факта пока нет")}</span>
                  <div className="ln" style={{ "--v": `${pct}%` } as React.CSSProperties}>
                    <i />
                  </div>
                  <div className="tk">
                    <span>A · {st.a != null ? num(st.a) : "—"}</span>
                    <span className="on">{t("пройдено {n}%", { n: pct })}</span>
                    <span>B · {st.b != null ? num(st.b) : "—"}</span>
                  </div>
                </div>
                {st.state === "no_number" && (
                  <p className="note-warn">
                    {t("Впишите в цель числа «сейчас» и «цель».")}{" "}
                    <Link href={`${base}/items/${g.id}/edit`} className="link">
                      {t("Открыть цель")}
                    </Link>
                  </p>
                )}
                {"expected" in st && st.expected != null && (
                  <p className="cap">
                    {t("К этой дате по плану")}{" "}
                    <span className="text-head">
                      <bdi>
                        {num(Math.round(st.expected * 100) / 100)} {unit}
                      </bdi>
                    </span>
                    . {ahead ? t("Вы опережаете план на") : t("Вы отстаёте от плана на")}{" "}
                    <span className="text-head">
                      <bdi>
                        {num(Math.abs(Math.round(st.deviation! * 100) / 100))} {unit}
                      </bdi>
                    </span>
                    .
                  </p>
                )}
                <Chart a={st.a} b={st.b} start={c?.startAt} deadline={String(g.values.deadline ?? "")} facts={facts} unit={unit} t={t} lang={lang} />
                {mine.length > 0 && (
                  <details>
                    <summary className="cap cursor-pointer">{t("История сверок: {n}", { n: mine.length })}</summary>
                    <ul className="lvs" style={{ marginBottom: 0 }}>
                      {mine
                        .slice()
                        .reverse()
                        .map((x) => (
                          <li key={x.id} className="flex-wrap">
                            <span className="w-24 shrink-0 cap">{day(x.periodDate)}</span>
                            <span className="text-head">
                              <bdi>
                                {num(Number(x.value))} {unit}
                              </bdi>
                            </span>
                            {x.note && (
                              <span className="cap min-w-0 flex-1 basis-40" dir="auto">
                                {x.note}
                              </span>
                            )}
                            <form action={deleteCheckin.bind(null, planId, x.id)} className="ms-auto">
                              <Submit className="btn btn-ghost btn-sm" pending="…">
                                {t("Удалить")}
                              </Submit>
                            </form>
                          </li>
                        ))}
                    </ul>
                  </details>
                )}
              </section>
            );
          })}
        </div>

        {c && signed.length > 0 && (
          <aside className="dcg-side grid grid-cols-1 content-start gap-4">
            <section id="fact" className="card card-p scroll-mt-24">
              <span className="lbl">{t("Сверка")}</span>
              <h3 className="mt-1">{t("Внести факт")}</h3>
              <p className="cap mt-1 mb-4">{t("Число на дату сверки. Комментарий поможет понять отклонение, когда вы вернётесь к решениям.")}</p>
              <CheckinForm
                action={saveCheckins.bind(null, planId)}
                date={late?.date ?? sch?.current ?? today}
                goals={signed.map((g) => {
                  const l = checkins.filter((x) => x.itemId === g.id).at(-1);
                  return {
                    id: g.id,
                    title: String(g.values.metric || g.values.goal || "") || t("Цель"),
                    unit: String(g.values.unit ?? ""),
                    last: l ? t("{v} на {date}", { v: num(Number(l.value)), date: day(l.periodDate) }) : undefined,
                  };
                })}
              />
            </section>
            {sch && (
              <section className="card card-p">
                <span className="lbl">{t("Окно сверки")}</span>
                <div className="kv mt-3">
                  <div>
                    <span>{t("Как часто")}</span>
                    <b>{t(WINDOW_LABEL[c.window])}</b>
                  </div>
                  <div>
                    <span>{t("Отсчёт с")}</span>
                    <b>{day(c.startAt)}</b>
                  </div>
                  <div>
                    <span>{t("Следующая")}</span>
                    <b>{day(sch.next)}</b>
                  </div>
                  <div>
                    <span>{t("Включил(а)")}</span>
                    <b dir="auto">{c.enabledBy}</b>
                  </div>
                </div>
                <form action={disableControl.bind(null, planId)} className="mt-4">
                  <Submit className="btn btn-ghost btn-sm" pending="…">
                    {t("Выключить контроль")}
                  </Submit>
                </form>
              </section>
            )}
          </aside>
        )}
      </div>

      {c && sch && signed.length === 0 && (
        <section className="card card-p flex flex-wrap items-center justify-between gap-4">
          <div className="min-w-0">
            <div className="text-head">{t("Сверка {w}", { w: t(WINDOW_LABEL[c.window]) })}</div>
            <div className="cap">
              {t("С {date} · включил(а) {name}", { date: day(c.startAt), name: c.enabledBy })}
            </div>
          </div>
          <form action={disableControl.bind(null, planId)}>
            <Submit className="btn btn-ghost" pending="…">
              {t("Выключить контроль")}
            </Submit>
          </form>
        </section>
      )}
    </div>
  );
}

/** План по прямой от A к B (пунктир) и факт (сплошная линия): один цвет, подписи у концов */
function Chart({ a, b, start, deadline, facts, unit, t, lang }: { a?: number; b?: number; start?: string; deadline: string; facts: { date: string; value: number }[]; unit: string; t: T; lang: Lang }) {
  if (a == null || b == null || !start || !deadline) return null;
  const t0 = new Date(start).getTime();
  const t1 = new Date(deadline).getTime();
  if (!(t1 > t0)) return null;
  return (
    <figure className="m-0">
      {/* На телефоне свой рисунок: уже и выше, чтобы подписи не сжимались до нечитаемых */}
      <ChartPlot a={a} b={b} start={start} deadline={deadline} facts={facts} unit={unit} t0={t0} t1={t1} W={480} H={150} className="max-sm:hidden" t={t} lang={lang} />
      <ChartPlot a={a} b={b} start={start} deadline={deadline} facts={facts} unit={unit} t0={t0} t1={t1} W={320} H={170} className="sm:hidden" t={t} lang={lang} />
      <figcaption className="cap mt-1 flex flex-wrap gap-x-4">
        <span>
          <svg width="22" height="8" aria-hidden="true" className="me-1.5 inline text-text">
            <line x1="0" y1="4" x2="22" y2="4" stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 4" />
          </svg>
          {t("план")}
        </span>
        <span>
          <svg width="22" height="8" aria-hidden="true" className="me-1.5 inline">
            <line x1="0" y1="4" x2="22" y2="4" stroke="var(--head)" strokeWidth="2" />
          </svg>
          {t("факт")}
        </span>
      </figcaption>
    </figure>
  );
}

function ChartPlot({ a, b, start, deadline, facts, unit, t0, t1, W, H, className, t, lang }: { a: number; b: number; start: string; deadline: string; facts: { date: string; value: number }[]; unit: string; t0: number; t1: number; W: number; H: number; className: string; t: T; lang: Lang }) {
  const num = (n: number) => fmtNum(n, lang);
  // Рисунок идёт слева направо на любом языке. Арабскую подпись держим одним куском справа налево (знаки U+2067 и U+2069 невидимы),
  // иначе число года встаёт перед названием месяца.
  const own = (x: string) => (lang === "ar" ? `\u2067${x}\u2069` : x);
  const day = (d: string) => dayOf(d, lang);
  const L = 12;
  const R = 12;
  const T = 26;
  const B = 26;
  const vals = [a, b, ...facts.map((f) => f.value)];
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const x = (d: string) => L + Math.max(0, Math.min(1, (new Date(d).getTime() - t0) / (t1 - t0))) * (W - L - R);
  const y = (v: number) => (hi === lo ? H / 2 : H - B - ((v - lo) / (hi - lo)) * (H - T - B));
  const last = facts[facts.length - 1];
  const lx = last ? x(last.date) : 0;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`w-full max-w-2xl text-text ${className}`} style={{ direction: "ltr" }} role="img" aria-label={t("План от {a} до {b} {unit} и факт на даты сверок", { a: num(a), b: num(b), unit })}>
      <line x1={L} y1={H - B} x2={W - R} y2={H - B} stroke="var(--line-2)" />
      <line x1={x(start)} y1={y(a)} x2={x(deadline)} y2={y(b)} stroke="currentColor" strokeWidth="1.5" strokeDasharray="5 4" />
      <circle cx={x(deadline)} cy={y(b)} r="4.5" fill="var(--panel)" stroke="currentColor" strokeWidth="1.5" />
      <text x={x(deadline)} y={y(b) - 10} textAnchor="end" fontSize="12" fill="currentColor">
        {own(t("цель {v}", { v: num(b) }))}
      </text>
      <text x={x(start)} y={y(a) + (b >= a ? -12 : 20)} fontSize="12" fill="currentColor">
        {num(a)}
      </text>
      {facts.length > 1 && <polyline points={facts.map((f) => `${x(f.date)},${y(f.value)}`).join(" ")} fill="none" stroke="var(--head)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />}
      {facts.map((f) => (
        <circle key={f.date} cx={x(f.date)} cy={y(f.value)} r="4.5" fill="var(--head)" stroke="var(--panel)" strokeWidth="2">
          <title>{`${day(f.date)}: ${num(f.value)} ${unit}`}</title>
        </circle>
      ))}
      {last && (
        <text x={lx > W - 120 ? lx - 10 : lx + 10} y={y(last.value) + 4} textAnchor={lx > W - 120 ? "end" : "start"} fontSize="12" fill="var(--head)">
          {own(t("факт {v}", { v: num(last.value) }))}
        </text>
      )}
      <text x={L} y={H - 8} fontSize="11" fill="var(--muted)">
        {own(day(start))}
      </text>
      <text x={W - R} y={H - 8} textAnchor="end" fontSize="11" fill="var(--muted)">
        {own(day(deadline))}
      </text>
    </svg>
  );
}
