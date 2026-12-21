import Link from "next/link";
import { notFound } from "next/navigation";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePlan } from "@/lib/access";
import { planClosures, planItems, planSources, planSummaries } from "@/lib/data";
import { SummaryView } from "@/components/StageSummary";
import { isOptionalEmpty, planProgress, tally } from "@/lib/progress";
import { displayValue, itemTitle } from "@/method";
import { ItemBadge, MODE_LABEL, ModeDot, OP_LABEL, fmtDate } from "@/components/ui";
import { closeStage, recheckPages, reopenStage, startStageCheck } from "@/app/actions";
import { withChecks } from "@/lib/checks";
import { STAGE_CHECK_TEXT, stageCheck } from "@/lib/stagecheck";
import { profileGaps } from "@/lib/profile";
import { PendingNote } from "@/components/Submit";
import { Cost } from "@/components/Cost";
import { Submit } from "@/components/Submit";
import { capabilities } from "@/lib/ai/provider";
import { wallet } from "@/lib/billing/credits";
import { draftKind, estimate } from "@/lib/billing/tiers";
import { i18n } from "@/i18n/server";
import { inPhrase, makeT } from "@/i18n/core";
import { CABINET } from "@/i18n/dict/cabinet";
import { PLAN } from "@/i18n/dict/plan";
import { METHOD } from "@/i18n/dict/method";


export default async function StagePage({ params, searchParams }: PageProps<"/plans/[planId]/[stageKey]">) {
  const { planId, stageKey } = await params;
  const sp = await searchParams;
  const { user, plan, method } = await requirePlan(planId);
  const { t, lang } = await i18n(CABINET, PLAN);
  const tm = makeT(lang, METHOD);
  const raw = await planItems(planId);
  const { items } = await withChecks(method, raw);
  const prog = planProgress(method, items, await planClosures(planId));
  const st = prog.stages.find((s) => s.stage.key === stageKey);
  if (!st) notFound();
  const { stage } = st;
  const ops = await db
    .select()
    .from(schema.aiOps)
    .where(and(eq(schema.aiOps.planId, planId), eq(schema.aiOps.status, "ready")))
    .orderBy(desc(schema.aiOps.createdAt));
  const { webSearch } = await capabilities();
  const base = `/plans/${planId}`;
  const idx = method.stages.findIndex((s) => s.key === stageKey);
  const chk = stage.factCheck ? await stageCheck(planId, stage, raw) : null;
  const gaps = profileGaps(plan);
  const pages = typeof sp.pages === "string" ? sp.pages.split("-").map(Number) : null;
  const canClose = st.complete && (!chk || chk.state === "ok");

  const LETTER = "ASDIC"[idx] ?? stage.num;
  const stTally = tally(st.sections);
  const w = await wallet(user.id);
  const sourcesCount = (await planSources(planId)).length;
  // Первый запуск: в плане ещё нет ни одной записи. Открываем первый уровень, чтобы первое действие было на виду.
  const firstRun = raw.length === 0 && st.unlocked && !st.closure && gaps.length === 0;
  const firstKey = firstRun ? st.sections.find((s) => s.section.mode !== "red")?.section.key : undefined;
  const sum = (await planSummaries(planId)).find((x) => x.stageKey === stageKey);
  const sumSigned = sum?.status === "signed";
  const price = (red: boolean, web: boolean) => t("{n} кр.", { n: estimate(draftKind(red, web)) });

  return (
    <div className="grid gap-8">
      {sp.added && <p className="note-ok">{t("Добавлено записей: {n}. Они сделаны ИИ, поэтому проверьте их, прежде чем идти дальше.", { n: String(sp.added) })}</p>}
      <div className="stg">
        <section className="min-w-0">
          <div className="lbl">
            {t("Этап {l} · {i} из {n}", { l: LETTER, i: idx + 1, n: method.stages.length })} · {tm(stage.frame)}
          </div>
          <h1 className="mt-2">{tm(stage.titleRu ?? stage.title)}</h1>
          <p className="mt-2 max-w-[60ch] text-[19px] leading-[1.4]">{tm(stage.question)}</p>
          <details className="mt-3">
            <summary className="link cursor-pointer text-[14.5px]">{t("Что делает ИИ и что решает человек")}</summary>
            <p className="prose-w mut mt-3">{tm(stage.description)}</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2">
              <div className="card p-4">
                <div className="lbl">{t("ИИ")}</div>
                <p className="mt-1.5">{tm(stage.aiRole)}</p>
              </div>
              <div className="card p-4">
                <div className="lbl flex items-center gap-2">
                  <ModeDot mode="red" t={t} /> {t("Человек")}
                </div>
                <p className="mt-1.5">{tm(stage.humanRole)}</p>
              </div>
            </div>
            {stage.errorCost && <p className="cap mt-3">{t("Цена ошибки: {text}", { text: tm(stage.errorCost) })}</p>}
          </details>
          {gaps.length > 0 && st.unlocked && (
            <Link href={`${base}/profile`} className="note-warn mt-4 hover:border-head">
              {t("Сначала профиль компании: {list}. Без него ИИ не делает черновики, чтобы не додумывать.", { list: gaps.map((g) => inPhrase(lang, t(g.label))).join(", ") })}
            </Link>
          )}
          {firstRun && (
            <div className="banner mt-4 flex-wrap">
              <span className="min-w-0 flex-[1_1_240px]">
                {sourcesCount === 0
                  ? t("Материалов в плане пока нет. С ними ИИ приводит цитату к каждому выводу, без них пишет только предположения.")
                  : t("Материалы есть: {n}. Начните с первого уровня: ИИ подготовит черновик, вы его проверите и примете.", { n: sourcesCount })}
              </span>
              {sourcesCount === 0 && (
                <Link href={`${base}/sources`} className="btn btn-sm">
                  {t("Добавить материалы")}
                </Link>
              )}
            </div>
          )}
          {!st.unlocked && <p className="note-warn mt-4">{t("Этап откроется, когда будет закрыт предыдущий. Пока его можно только посмотреть.")}</p>}

          <div className="mt-6">
            {st.sections.map((s) => {
              const sec = s.section;
              const pending = ops.filter((o) => o.sectionKey === sec.key && !o.itemId);
              const red = sec.mode === "red";
              const optional = isOptionalEmpty(s);
              const waits = st.unlocked && !st.closure && !s.complete;
              const state = s.complete
                ? optional
                  ? { cls: "", text: t("Необязательно") }
                  : { cls: "chip-ok", text: red ? t("Подписано") : sec.mode === "green" ? t("ИИ сделал сам") : t("Принято") }
                : !st.unlocked
                  ? { cls: "", text: t("Впереди") }
                  : pending.length > 0
                    ? { cls: "chip-draft", text: red ? t("Варианты ИИ готовы") : t("Черновик ИИ") }
                    : s.unreviewed > 0
                      ? { cls: "chip-draft", text: t("Ждут проверки: {n}", { n: s.unreviewed }) }
                      : s.blocked > 0
                        ? { cls: "chip-draft", text: t("Открытые проверки: {n}", { n: s.blocked }) }
                        : red
                          ? { cls: "chip-wait", text: s.items.length ? t("Ждёт вашей подписи") : t("Ждёт вашего решения") }
                          : s.items.length === 0
                            ? { cls: "", text: t("Пусто") }
                            : { cls: "", text: t("Нужно ещё: {n}", { n: s.needed }) };
              const openNow = waits && (red || pending.length > 0 || s.unreviewed > 0 || s.blocked > 0 || sp.open === sec.key || firstKey === sec.key);
              return (
                <details key={sec.key} id={sec.key} className={`lv ${red && waits ? "lv-red" : ""} ${st.unlocked ? "" : "lv-ahead"}`} open={openNow || undefined}>
                  <summary>
                    <span className={`dot dot-${sec.mode} ${s.complete ? "is-done" : ""}`} title={t(MODE_LABEL[sec.mode])} />
                    <span className="min-w-0">
                      {tm(sec.title)}
                      {waits && red && pending.length > 0 && <small>{t("ИИ подготовил варианты и не выбирает")}</small>}
                    </span>
                    <span className={`chip ${state.cls}`}>{state.text}</span>
                  </summary>
                  <div className="lv-body">
                    <p className="prose-w">{tm(sec.description)}</p>
                    {s.reqs.length > 0 && (
                      <ul className="grid gap-1 text-[14px]">
                        {s.reqs.map((r) => (
                          <li key={r.label} className="flex items-center gap-2">
                            <span className={`dot ${r.ok ? "dot-done" : ""}`} style={r.ok ? undefined : { border: "1.5px solid var(--line-2)", borderRadius: 3 }} />
                            {tm(r.label)}
                            <span className="num dim">
                              {r.have}/{r.min}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {s.items.length > 0 && (
                      <ul className="lv-items">
                        {s.items.map((it) => (
                          <li key={it.id}>
                            <Link href={`${base}/items/${it.id}`} className="link min-w-0 truncate" dir="auto">
                              {itemTitle(sec, it.values)}
                            </Link>
                            <span className="flex shrink-0 items-center gap-2">
                              {sec.fields.some((f) => f.key === "need") && it.values.need ? (
                                <span className={`chip ${it.values.need === "skip" ? "line-through" : it.values.need === "need" ? "text-head" : ""}`}>{tm(displayValue(sec, "need", it.values.need))}</span>
                              ) : null}
                              {it.openChecks > 0 && <span className="chip chip-draft">{t("проверок: {n}", { n: it.openChecks })}</span>}
                              <ItemBadge red={red} status={it.reviewStatus} t={t} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {pending.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {pending.map((o) => (
                          <Link key={o.id} href={`${base}/ops/${o.id}`} className={`btn btn-sm ${red ? "btn-red" : "btn-primary btn-plain"}`}>
                            {t(OP_LABEL[o.kind])}: {red ? t("открыть решение") : t("проверить черновик")}
                          </Link>
                        ))}
                      </div>
                    )}
                    {st.unlocked && (
                      <div className="flex flex-wrap gap-2">
                        {red ? (
                          <>
                            <Link href={`${base}/s/${sec.key}/new`} className="btn btn-red">
                              {t("Записать решение")}
                            </Link>
                            <Link href={`${base}/s/${sec.key}/ai`} className="btn">
                              {t("Варианты от ИИ")} <small>{price(true, false)}</small>
                            </Link>
                            {webSearch && (
                              <Link href={`${base}/s/${sec.key}/ai?web=1`} className="btn">
                                {t("С поиском в сети")} <small>{price(true, true)}</small>
                              </Link>
                            )}
                          </>
                        ) : (
                          <>
                            <Link href={`${base}/s/${sec.key}/ai`} className="btn">
                              {sec.ai?.cta ? tm(sec.ai.cta) : t("Собрать с ИИ")} <small>{price(false, false)}</small>
                            </Link>
                            {webSearch && !sec.ai?.approvedOnly && (
                              <Link href={`${base}/s/${sec.key}/ai?web=1`} className="btn">
                                {t("С поиском в сети")} <small>{price(false, true)}</small>
                              </Link>
                            )}
                            {(sec.manualVariants ?? [{ label: "Сделаю сам", preset: {} }]).map((v) => (
                              <Link key={v.label} href={`${base}/s/${sec.key}/new?${new URLSearchParams(v.preset)}`} className="btn">
                                {tm(v.label)} <small>0</small>
                              </Link>
                            ))}
                          </>
                        )}
                      </div>
                    )}
                    {red && st.unlocked && <p className="text-[14px]">{t("ИИ может предложить варианты, но не выбирает. Решение подписываете вы.")}</p>}
                  </div>
                </details>
              );
            })}
          </div>
        </section>

        <aside className="grid content-start gap-3.5">
          <div className="card card-p">
            <div className="lbl">{t("Этап")}</div>
            <h2 className="mt-2">
              {t("Принято {done} из {total}", { done: stTally.done, total: stTally.total })}
            </h2>
            <div className="ln" style={{ ["--v" as string]: `${Math.round(stTally.share * 100)}%` }}>
              <i />
              <div className="tk">
                <span>0</span>
                <span>{Math.round(stTally.total / 2)}</span>
                <span>{stTally.total}</span>
              </div>
            </div>
            <div className="kv mt-3.5">
              <div>
                <span>
                  <ModeDot mode="red" t={t} />
                  {t("Решаете вы")}
                </span>
                <b>{st.color.red}</b>
              </div>
              <div>
                <span>
                  <ModeDot mode="yellow" t={t} />
                  {t("Проверяете")}
                </span>
                <b>{st.color.yellow}</b>
              </div>
              <div>
                <span>
                  <ModeDot mode="green" t={t} />
                  {t("ИИ сам")}
                </span>
                <b>{st.color.green}</b>
              </div>
            </div>
          </div>
          <div className="card card-p">
            <div className="lbl">{t("Кредиты")}</div>
            <h2 className="num mt-2">{w.unlimited ? t("без лимита") : Math.max(0, w.total)}</h2>
            <p className="mut mt-1 text-[14.5px]">{t("Цена написана на каждой кнопке ИИ. Кредиты списываются только при успехе.")}</p>
          </div>
          <div className="card card-p">
            <div className="lbl">{t("На чём основано")}</div>
            <div className="kv mt-3">
              <div>
                {t("Источники плана")}
                <b>{sourcesCount}</b>
              </div>
              <div>
                {t("Профиль компании")}
                <b>{gaps.length ? t("не заполнен") : t("заполнен")}</b>
              </div>
            </div>
            <Link href={`${base}/sources`} className="link mt-3 inline-block text-[14.5px]">
              {t("Открыть источники")}
            </Link>
          </div>
        </aside>
      </div>
      {st.unlocked && (
        <section id="summary" className={`max-w-4xl ${sum ? (sumSigned ? "draft-ok !p-6" : "draft !p-6") : "card p-6"}`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <i className={`dot dot-red ${sumSigned ? "is-done" : ""}`} aria-hidden="true" />
              <span className={sum && !sumSigned ? "draft-lb" : "lbl"}>{t("Вывод этапа")} · {sumSigned ? t("подписан") : sum ? (sum.origin === "ai" ? t("черновик ИИ, ждёт подписи") : t("черновик, ждёт подписи")) : t("пока нет")}</span>
            </div>
            <Link href={`${base}/${stageKey}/summary`} className={sumSigned ? "btn btn-ghost btn-sm" : sum ? "btn btn-red btn-sm" : "btn btn-sm"}>
              {sumSigned ? t("Открыть") : sum ? t("Проверить и подписать") : t("Написать вывод")}
            </Link>
          </div>
          {sum ? (
            <div className="mt-5">
              <SummaryView d={sum.data} compact t={t} lang={lang} />
            </div>
          ) : (
            <p className="prose-w mt-3">
              {t("Первая страница этапа в документе: один вывод, три цифры, один график и три задачи. Напишите её сами или возьмите черновик ИИ по проверенным записям за {n} кр. В документ попадает только подписанный вывод.", { n: estimate("stage_summary") })}
            </p>
          )}
          {sumSigned && sum && (
            <p className="cap mt-4">
              {t("Подписал(а) {name}, {date}.", { name: sum.signedBy ?? "", date: fmtDate(sum.signedAt, lang) })}
            </p>
          )}
        </section>
      )}
      {chk && st.unlocked && (
        <section id="check" className={`card grid max-w-4xl gap-3 p-6 ${chk.redOpen ? "border-red/60" : ""}`}>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h3>{t("Проверка фактов и противоречий")}</h3>
            {chk.op && <span className="cap">{t("последняя: {date}", { date: fmtDate(chk.op.createdAt, lang) })}</span>}
          </div>
          <p className="prose-w">
            {t("Перед итогом этапа ИИ сверяет записи между собой и с профилем компании, проверяет, что каждое утверждение следует из своей цитаты, а цитата есть на странице источника. Серьёзные вопросы решает и подписывает человек.")}
          </p>
          <p className="text-head">
            {t(STAGE_CHECK_TEXT[chk.state])}
            {chk.state === "open" && " " + (chk.redOpen ? t("Открыто: {n}, из них красных: {r}.", { n: chk.open, r: chk.redOpen }) : t("Открыто: {n}.", { n: chk.open }))}
            {chk.state === "stale" && " " + t("Изменено записей: {n}.", { n: chk.changed })}
          </p>
          {pages && (
            <p className="cap">
              {t("Цитаты на страницах: найдено {a}, не найдено {b}, страница не открылась {c}.", { a: pages[0], b: pages[1], c: pages[2] })}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {chk.op && chk.state !== "none" && (
              <Link href={`${base}/check?op=${chk.op.id}`} className={chk.redOpen ? "btn btn-red" : "btn"}>
                {chk.redOpen ? t("Решить красные вопросы") : t("Открыть результат")}
              </Link>
            )}
            <form action={startStageCheck.bind(null, planId, stageKey)}>
              <Submit className={chk.state === "ok" || chk.state === "open" ? "btn btn-ghost" : "btn btn-primary"} pending={t("Проверяю…")}>
                {chk.state === "none" ? t("Проверить этап") : t("Проверить заново")}
              </Submit>
              <PendingNote text={t("Сначала сверяю цитаты со страницами, потом ИИ читает этап. Около минуты.")} />
            </form>
            <form action={recheckPages.bind(null, planId, stageKey)}>
              <Submit className="btn btn-ghost" pending={t("Открываю страницы…")}>
                {t("Перепроверить ссылки")}
              </Submit>
            </form>
          </div>
          <Cost kind="critique" note="Проверка этапа стоит" />
        </section>
      )}
      {st.unlocked && (
        <section className={`card max-w-4xl p-6 ${st.closure ? "" : canClose ? "border-red/60" : ""}`}>
          {st.closure ? (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p>
                {t("Этап закрыл(а) {name}, {date}.", { name: st.closure.closedBy, date: fmtDate(st.closure.createdAt, lang) })}
              </p>
              <form action={reopenStage.bind(null, planId, stageKey)}>
                <button className="btn btn-ghost">{t("Открыть этап снова")}</button>
              </form>
            </div>
          ) : canClose ? (
            <form action={closeStage.bind(null, planId, stageKey)} className="grid gap-3">
              <h3>{t("Закрыть этап «{title}»", { title: tm(stage.titleRu ?? stage.title) })}</h3>
              <p className="prose-w">{t("Все уровни выполнены. Переход к следующему этапу делает человек: закрывая этап, вы подтверждаете, что выводы проверены и на них можно опираться.")}</p>
              <textarea name="note" className="field" rows={2} placeholder={t("Комментарий к закрытию (необязательно)")} />
              <div>
                <Submit className="btn btn-red">{t("Закрыть этап и перейти дальше")}</Submit>
              </div>
            </form>
          ) : (
            <p className="cap">
              {st.complete && chk
                ? t("Уровни выполнены. Осталось пройти проверку фактов и противоречий: запустите её выше и решите все вопросы.")
                : t("Этап можно будет закрыть, когда все уровни будут выполнены: требования закрыты, записи ИИ утверждены, обязательные проверки решены, красные решения подписаны.")}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
