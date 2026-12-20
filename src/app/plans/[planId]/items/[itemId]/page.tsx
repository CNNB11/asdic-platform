import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { itemOr404, requirePlan, sectionOr404 } from "@/lib/access";
import { approveItem, deleteItem, dismissCheck, startCritique, undismissCheck } from "@/app/actions";
import { itemChecks } from "@/lib/checks";
import { findSection } from "@/method";
import { capabilities } from "@/lib/ai/provider";
import { locateQuote } from "@/lib/sources";
import { hasSection, itemTitle } from "@/method";
import { calcGoal } from "@/lib/goalMath";
import { parseNum } from "@/lib/num";
import { PendingNote, Submit } from "@/components/Submit";
import { Visuals } from "@/components/Visuals";
import { Cost } from "@/components/Cost";
import { ItemBadge, ORIGIN_LABEL, OP_LABEL, ValuesView, fmtDate } from "@/components/ui";
import { LevelHead } from "@/components/LevelHead";
import { estimate } from "@/lib/billing/tiers";
import { i18n } from "@/i18n/server";
import { trSection } from "@/i18n/method";
import { PLAN } from "@/i18n/dict/plan";
import { FORM } from "@/i18n/dict/form";
import { RECORD } from "@/i18n/dict/record";

export default async function ItemPage({ params, searchParams }: PageProps<"/plans/[planId]/items/[itemId]">) {
  const { planId, itemId } = await params;
  const sp = await searchParams;
  const { method } = await requirePlan(planId);
  const item = await itemOr404(planId, itemId);
  const { stage, section: sectionRu } = sectionOr404(method, item.sectionKey);
  // Уровень на языке страницы: подписи полей и варианты выбора. Ключи и сохранённые значения те же
  const { t, lang } = await i18n(RECORD, PLAN, FORM);
  const section = trSection(sectionRu, lang);
  const { webSearch } = await capabilities();
  const base = `/plans/${planId}`;
  const red = section.mode === "red";

  const [cits, revisions, ops] = await Promise.all([
    db
      .select({ c: schema.citations, title: schema.sources.title, text: schema.sources.text, url: schema.sources.url })
      .from(schema.citations)
      .innerJoin(schema.sources, eq(schema.sources.id, schema.citations.sourceId))
      .where(eq(schema.citations.itemId, item.id)),
    db.select().from(schema.itemRevisions).where(eq(schema.itemRevisions.itemId, item.id)).orderBy(desc(schema.itemRevisions.createdAt)),
    db
      .select()
      .from(schema.aiOps)
      .where(and(eq(schema.aiOps.itemId, item.id), eq(schema.aiOps.planId, planId)))
      .orderBy(desc(schema.aiOps.createdAt)),
  ]);
  const evidence = cits.map(({ c, title, text, url }) => ({ field: c.fieldKey, sourceTitle: title, quote: c.quote, page: locateQuote(text, c.quote).page, pageStatus: c.pageStatus, url }));
  const all = await db.select().from(schema.items).where(eq(schema.items.planId, planId));
  const checks = (await itemChecks(method, all)).get(item.id) ?? [];
  const shown = checks.filter((c) => c.key !== "unreviewed");
  const ref = (id: string) => {
    const x = all.find((i) => i.id === id);
    if (!x || !hasSection(method, x.sectionKey)) return null;
    const sec = trSection(findSection(method, x.sectionKey).section, lang);
    return { id, title: itemTitle(sec, x.values), level: sec.title, mode: sec.mode };
  };
  const basedOn = (item.links ?? []).map(ref).filter((x): x is NonNullable<typeof x> => !!x);
  const usedBy = all.filter((i) => i.links?.includes(item.id)).map((i) => ref(i.id)).filter((x): x is NonNullable<typeof x> => !!x);
  const pending = ops.filter((o) => o.status === "ready");
  const d = item.decision;
  const gm = item.sectionKey === "goal_math" && hasSection(method, "goals") ? calcGoal(item.values) : null;
  const goalLinks = gm
    ? (() => {
        const v = item.values as Record<string, unknown>;
        const cur = String(v.currency ?? "").trim();
        const q = (o: Record<string, string>) => `${base}/s/goals/new?${new URLSearchParams(o).toString()}`;
        const deadline = String(v.period_end ?? "");
        const now = parseNum(v.revenue_now);
        const conv = parseNum(v.lead_conv) || 1;
        return [
          { label: t("Цель по выручке"), href: q({ goal: t("Выйти на целевую выручку"), metric: t("Выручка за период"), unit: cur || "₽", current: now ? String(Math.round((now * gm.months) / 12)) : "0", target: String(parseNum(v.revenue_target) ?? ""), deadline }) },
          {
            label: t("Цель по заявкам в месяц"),
            href: q({ goal: t("Получать нужный поток заявок"), metric: t("Заявки в месяц"), unit: t("заявок в месяц"), current: now ? String(Math.round((now / (parseNum(v.avg_check) || 1) / 12 / (conv / 100)) || 0)) : "0", target: String(Math.ceil(gm.leadsMonth)), deadline }),
          },
          { label: t("Цель по продажам в месяц"), href: q({ goal: t("Выйти на нужное число продаж"), metric: t("Продажи в месяц"), unit: t("продаж в месяц"), current: "0", target: String(Math.ceil(gm.salesMonth)), deadline }) },
        ];
      })()
    : null;

  const unrev = item.reviewStatus === "unreviewed";
  const lastOps = ops.filter((o) => o.status !== "ready");
  return (
    <div className="max-w-6xl">
      <LevelHead stage={stage} section={section} title={itemTitle(section, item.values)} backHref={`${base}/${stage.key}`} done={!unrev}>
        <div className="flex flex-wrap items-center gap-3">
          <ItemBadge red={red} status={item.reviewStatus} t={t} />
          <span className="cap">
            {section.title} · {t("создано: {who}", { who: t(ORIGIN_LABEL[item.origin] ?? item.origin) })}
          </span>
        </div>
      </LevelHead>

      <div className="dcg">
        <div className="grid min-w-0 grid-cols-1 gap-5">
          {sp.applied && <p className="note-ok">{red ? t("Применено изменений: {n}. Запись снова требует подписи.", { n: String(sp.applied) }) : t("Применено изменений: {n}. Запись снова требует проверки.", { n: String(sp.applied) })}</p>}

          {pending.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {pending.map((o) => (
                <Link key={o.id} href={`${base}/ops/${o.id}`} className="chip chip-draft">
                  {t("{op} ждёт вашего решения", { op: t(OP_LABEL[o.kind]) })}
                </Link>
              ))}
            </div>
          )}

          <section className={unrev && !red ? "draft" : "card card-p"}>
            {unrev && !red && <span className="draft-lb">{t("Черновик ИИ")}</span>}
            <ValuesView section={section} values={item.values} evidence={evidence} t={t} lang={lang} />
            {evidence.length === 0 && section.fields.some((f) => f.evidence === "recommended") && <p className="cap mt-4">{t("У записи нет цитат из источников.")}</p>}
          </section>

          {shown.length > 0 && (
            <section id="checks" className="card card-p grid gap-3">
              <h3>{t("Проверки записи")}</h3>
              {sp.err === "reason" && <p className="note-err">{t("Чтобы отклонить проверку, напишите причину, хотя бы пару слов.")}</p>}
              <ul className="grid gap-3">
                {shown.map((c) => (
                  <li key={c.key} className={`rounded-[12px] border p-4 ${c.dismissed ? "border-line opacity-80" : c.level === "required" ? "border-head" : "border-line-2"}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`chip ${c.level === "required" && !c.dismissed ? "text-head" : ""}`}>{c.level === "required" ? t("Обязательная") : t("Необязательная")}</span>
                      <span className="text-head">{t(c.title)}</span>
                    </div>
                    <p className="cap mt-2" dir="auto">
                      {c.tpl ? t(c.tpl.key, c.tpl.vars) : t(c.detail)}
                    </p>
                    {c.dismissed ? (
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <span className="cap" dir="auto">
                          {t("Отклонено: {by}, {date}. Причина: {reason}", { by: c.dismissed.by, date: fmtDate(c.dismissed.at, lang), reason: c.dismissed.reason })}
                        </span>
                        <form action={undismissCheck.bind(null, planId, item.id, c.key)}>
                          <Submit className="btn btn-ghost btn-sm" pending="…">
                            {t("Вернуть")}
                          </Submit>
                        </form>
                      </div>
                    ) : (
                      <form action={dismissCheck.bind(null, planId, item.id, c.key)} className="mt-3 flex flex-wrap gap-2">
                        <input name="reason" className="field min-w-56 flex-1" placeholder={c.key === "assumption" ? t("Откуда это известно, например: данные нашей CRM за 2026 год") : t("Почему с этим можно жить")} />
                        <Submit className="btn" pending="…">
                          {t("Отклонить с причиной")}
                        </Submit>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
              <p className="cap">{t("Обязательные проверки не дают закрыть этап, пока запись не исправлена или проверка не отклонена с причиной. Причина попадёт в документ этапа.")}</p>
            </section>
          )}

          {goalLinks && (
            <section className="card card-p">
              <h3>{t("Создать цель из расчёта")}</h3>
              <p className="cap mt-1">{t("Цифры перенесутся в форму цели. Контроль будет сверять факт именно с ними.")}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {goalLinks.map((g) => (
                  <Link key={g.label} href={g.href} className="btn btn-red">
                    {g.label}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {section.visuals && (
            <Visuals
              planId={planId}
              item={item}
              made={sp.made ? String(sp.made) : undefined}
              failed={sp.failed ? String(sp.failed) : undefined}
              edited={sp.edited === "1"}
              error={sp.verr ? String(sp.verr) : undefined}
            />
          )}

          {red && d && d.options.length > 0 && (
            <section className="card card-p">
              <h3>{t("Рассмотренные варианты")}</h3>
              <ul className="lvs" style={{ marginBottom: 0 }}>
                {d.options.map((o, i) => (
                  <li key={i} className={i === d.chosenIndex ? "wait" : ""}>
                    <span className="lbl">{i + 1}</span>
                    <span dir="auto" className={i === d.chosenIndex ? "text-head" : ""}>
                      {o.title}
                    </span>
                    {i === d.chosenIndex && <em>{t("выбран")}</em>}
                  </li>
                ))}
                {d.chosenIndex == null && (
                  <li className="wait">
                    <span className="text-head">{t("Записан собственный вариант")}</span>
                  </li>
                )}
              </ul>
            </section>
          )}
        </div>

        <aside className="dcg-side">
          <div className={`card card-p grid gap-3 ${red && unrev ? "sign-card" : ""}`}>
            {unrev ? (
              red ? (
                <>
                  <span className="lbl redc">{t("Ждёт подписи")}</span>
                  <p className="cap">{t("Решение не подписано и не засчитывается в этап. Проверьте поля, при необходимости поправьте и подпишите. Обоснование выбора обязательно.")}</p>
                  <Link href={`${base}/items/${item.id}/edit`} className="btn btn-primary btn-plain btn-red w-full">
                    {t("Проверить и подписать")}
                  </Link>
                </>
              ) : (
                <>
                  <span className="lbl">{t("Ждёт проверки")}</span>
                  <p className="cap">{t("Запись сделана ИИ. Сверьте утверждения с цитатами. Если всё верно, примите; если нет, исправьте.")}</p>
                  <form action={approveItem.bind(null, planId, item.id)} className="grid gap-2">
                    <Submit className="btn btn-primary btn-plain w-full">{t("Принять")}</Submit>
                    <Link href={`${base}/items/${item.id}/edit`} className="btn w-full">
                      {t("Исправить")}
                    </Link>
                  </form>
                </>
              )
            ) : (
              <>
                <span className="lbl">{red ? t("Подписано") : t("Кто принял")}</span>
                <h3 dir="auto">{item.reviewedBy ?? t("Без имени")}</h3>
                <p className="cap">
                  {t("{date} · версия {n}", { date: fmtDate(item.reviewedAt, lang), n: revisions.length || 1 })}
                  {red && d?.confirmedBy ? t(". Подтвердил: {name}", { name: d.confirmedBy }) : ""}
                  {red && d?.methodVersion ? t(". Метод {v}", { v: d.methodVersion }) : ""}
                </p>
              </>
            )}
            {(revisions.length > 0 || lastOps.length > 0) && (
              <ul className="lvs" style={{ margin: 0 }}>
                {revisions.map((r, i) => (
                  <li key={r.id}>
                    <span className="min-w-0">
                      {t("Версия {n}", { n: revisions.length - i })}
                      {/* Пометка версии хранится в записи по-русски: стандартные переводятся, написанные человеком остаются как есть */}
                      {r.note ? ` · ${t(r.note)}` : ""}
                      <span className="cap block">{r.actor === "ai" ? t("ИИ, сохранил {name}", { name: r.savedBy ?? "" }) : r.savedBy}</span>
                    </span>
                    <em>{fmtDate(r.createdAt, lang)}</em>
                  </li>
                ))}
                {lastOps.map((o) => (
                  <li key={o.id}>
                    <span className="min-w-0">
                      <Link href={`${base}/ops/${o.id}`} className="link">
                        {t(OP_LABEL[o.kind])}
                      </Link>
                      <span className="cap block" dir="auto">
                        {o.outcome ?? o.error ?? o.status}
                      </span>
                    </span>
                    <em>{fmtDate(o.createdAt, lang)}</em>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {basedOn.length > 0 && (
            <div className="card card-p">
              <span className="lbl">{t("На чём основано")}</span>
              <ul className="lvs" style={{ marginBottom: 0 }}>
                {basedOn.map((x) => (
                  <li key={x.id}>
                    <i className={`dot dot-${x.mode} is-done`} aria-hidden="true" />
                    <Link href={`${base}/items/${x.id}`} className="min-w-0 hover:text-head" dir="auto">
                      {x.title}
                      <span className="cap block">{x.level}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {usedBy.length > 0 && (
            <div className="card card-p">
              <span className="lbl">{t("От неё зависит")}</span>
              <ul className="lvs" style={{ marginBottom: 0 }}>
                {usedBy.map((x) => (
                  <li key={x.id}>
                    <i className={`dot dot-${x.mode}`} aria-hidden="true" />
                    <Link href={`${base}/items/${x.id}`} className="min-w-0 hover:text-head" dir="auto">
                      {x.title}
                      <span className="cap block">{x.level}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card card-p grid gap-2">
            <span className="lbl">{t("Действия")}</span>
            {/* У неподписанного решения кнопка «Проверить и подписать» уже стоит выше: второй такой же здесь не нужно */}
            {(!red || item.reviewStatus === "signed") && (
              <Link href={`${base}/items/${item.id}/edit`} className={`btn w-full ${red ? "btn-red" : ""}`}>
                {red ? t("Изменить и подписать заново") : t("Править")}
              </Link>
            )}
            <Link href={`${base}/items/${item.id}/ai?kind=improve_sources`} className="btn w-full">
              {t("Улучшить по источникам")} <small>{t("{n} кр.", { n: estimate("improve_sources") })}</small>
            </Link>
            {webSearch && (
              <Link href={`${base}/items/${item.id}/ai?kind=improve_web`} className="btn w-full">
                {t("Улучшить с поиском")} <small>{t("{n} кр.", { n: estimate("improve_web") })}</small>
              </Link>
            )}
            <form action={startCritique.bind(null, planId, item.id)} className="grid gap-2">
              <Submit className="btn w-full" pending={t("ИИ проверяет…")}>
                {t("Критика ИИ")} <small>{t("{n} кр.", { n: estimate("critique") })}</small>
              </Submit>
              <PendingNote text={t("Обычно до минуты.")} />
            </form>
            <Cost kind="critique" note="Критика стоит" />
          </div>

          <form action={deleteItem.bind(null, planId, item.id)}>
            <Submit className="btn btn-ghost btn-sm" pending={t("Удаляю…")}>
              {t("Удалить запись")}
            </Submit>
          </form>
        </aside>
      </div>
    </div>
  );
}
