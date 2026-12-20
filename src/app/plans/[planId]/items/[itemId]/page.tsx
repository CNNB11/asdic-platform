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

export default async function ItemPage({ params, searchParams }: PageProps<"/plans/[planId]/items/[itemId]">) {
  const { planId, itemId } = await params;
  const sp = await searchParams;
  const { method } = await requirePlan(planId);
  const item = await itemOr404(planId, itemId);
  const { stage, section } = sectionOr404(method, item.sectionKey);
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
    const sec = findSection(method, x.sectionKey).section;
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
          { label: "Цель по выручке", href: q({ goal: "Выйти на целевую выручку", metric: "Выручка за период", unit: cur || "₽", current: now ? String(Math.round((now * gm.months) / 12)) : "0", target: String(parseNum(v.revenue_target) ?? ""), deadline }) },
          {
            label: "Цель по заявкам в месяц",
            href: q({ goal: "Получать нужный поток заявок", metric: "Заявки в месяц", unit: "заявок в месяц", current: now ? String(Math.round((now / (parseNum(v.avg_check) || 1) / 12 / (conv / 100)) || 0)) : "0", target: String(Math.ceil(gm.leadsMonth)), deadline }),
          },
          { label: "Цель по продажам в месяц", href: q({ goal: "Выйти на нужное число продаж", metric: "Продажи в месяц", unit: "продаж в месяц", current: "0", target: String(Math.ceil(gm.salesMonth)), deadline }) },
        ];
      })()
    : null;

  const unrev = item.reviewStatus === "unreviewed";
  const lastOps = ops.filter((o) => o.status !== "ready");
  return (
    <div className="max-w-6xl">
      <LevelHead stage={stage} section={section} title={itemTitle(section, item.values)} backHref={`${base}/${stage.key}`} done={!unrev}>
        <div className="flex flex-wrap items-center gap-3">
          <ItemBadge red={red} status={item.reviewStatus} />
          <span className="cap">
            {section.title} · создано: {ORIGIN_LABEL[item.origin] ?? item.origin}
          </span>
        </div>
      </LevelHead>

      <div className="dcg">
        <div className="grid min-w-0 grid-cols-1 gap-5">
          {sp.applied && <p className="note-ok">Применено изменений: {String(sp.applied)}. Запись снова требует {red ? "подписи" : "проверки"}.</p>}

          {pending.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {pending.map((o) => (
                <Link key={o.id} href={`${base}/ops/${o.id}`} className="chip chip-draft">
                  {OP_LABEL[o.kind]} ждёт вашего решения
                </Link>
              ))}
            </div>
          )}

          <section className={unrev && !red ? "draft" : "card card-p"}>
            {unrev && !red && <span className="draft-lb">Черновик ИИ</span>}
            <ValuesView section={section} values={item.values} evidence={evidence} />
            {evidence.length === 0 && section.fields.some((f) => f.evidence === "recommended") && <p className="cap mt-4">У записи нет цитат из источников.</p>}
          </section>

          {shown.length > 0 && (
            <section id="checks" className="card card-p grid gap-3">
              <h3>Проверки записи</h3>
              {sp.err === "reason" && <p className="note-err">Чтобы отклонить проверку, напишите причину, хотя бы пару слов.</p>}
              <ul className="grid gap-3">
                {shown.map((c) => (
                  <li key={c.key} className={`rounded-[12px] border p-4 ${c.dismissed ? "border-line opacity-80" : c.level === "required" ? "border-head" : "border-line-2"}`}>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`chip ${c.level === "required" && !c.dismissed ? "text-head" : ""}`}>{c.level === "required" ? "Обязательная" : "Необязательная"}</span>
                      <span className="text-head">{c.title}</span>
                    </div>
                    <p className="cap mt-2">{c.detail}</p>
                    {c.dismissed ? (
                      <div className="mt-2 flex flex-wrap items-center gap-3">
                        <span className="cap">
                          Отклонено: {c.dismissed.by}, {fmtDate(c.dismissed.at)}. Причина: {c.dismissed.reason}
                        </span>
                        <form action={undismissCheck.bind(null, planId, item.id, c.key)}>
                          <Submit className="btn btn-ghost btn-sm" pending="…">
                            Вернуть
                          </Submit>
                        </form>
                      </div>
                    ) : (
                      <form action={dismissCheck.bind(null, planId, item.id, c.key)} className="mt-3 flex flex-wrap gap-2">
                        <input name="reason" className="field min-w-56 flex-1" placeholder={c.key === "assumption" ? "Откуда это известно, например: данные нашей CRM за 2026 год" : "Почему с этим можно жить"} />
                        <Submit className="btn" pending="…">
                          Отклонить с причиной
                        </Submit>
                      </form>
                    )}
                  </li>
                ))}
              </ul>
              <p className="cap">Обязательные проверки не дают закрыть этап, пока запись не исправлена или проверка не отклонена с причиной. Причина попадёт в документ этапа.</p>
            </section>
          )}

          {goalLinks && (
            <section className="card card-p">
              <h3>Создать цель из расчёта</h3>
              <p className="cap mt-1">Цифры перенесутся в форму цели. Контроль будет сверять факт именно с ними.</p>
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
              <h3>Рассмотренные варианты</h3>
              <ul className="lvs" style={{ marginBottom: 0 }}>
                {d.options.map((o, i) => (
                  <li key={i} className={i === d.chosenIndex ? "wait" : ""}>
                    <span className="lbl">{i + 1}</span>
                    <span className={i === d.chosenIndex ? "text-head" : ""}>{o.title}</span>
                    {i === d.chosenIndex && <em>выбран</em>}
                  </li>
                ))}
                {d.chosenIndex == null && (
                  <li className="wait">
                    <span className="text-head">Записан собственный вариант</span>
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
                  <span className="lbl redc">Ждёт подписи</span>
                  <p className="cap">Решение не подписано и не засчитывается в этап. Проверьте поля, при необходимости поправьте и подпишите. Обоснование выбора обязательно.</p>
                  <Link href={`${base}/items/${item.id}/edit`} className="btn btn-primary btn-plain btn-red w-full">
                    Проверить и подписать
                  </Link>
                </>
              ) : (
                <>
                  <span className="lbl">Ждёт проверки</span>
                  <p className="cap">Запись сделана ИИ. Сверьте утверждения с цитатами. Если всё верно, примите; если нет, исправьте.</p>
                  <form action={approveItem.bind(null, planId, item.id)} className="grid gap-2">
                    <Submit className="btn btn-primary btn-plain w-full">Принять</Submit>
                    <Link href={`${base}/items/${item.id}/edit`} className="btn w-full">
                      Исправить
                    </Link>
                  </form>
                </>
              )
            ) : (
              <>
                <span className="lbl">{red ? "Подписано" : "Кто принял"}</span>
                <h3>{item.reviewedBy ?? "Без имени"}</h3>
                <p className="cap">
                  {fmtDate(item.reviewedAt)} · версия {revisions.length || 1}
                  {red && d?.confirmedBy ? `. Подтвердил: ${d.confirmedBy}` : ""}
                  {red && d?.methodVersion ? `. Метод ${d.methodVersion}` : ""}
                </p>
              </>
            )}
            {(revisions.length > 0 || lastOps.length > 0) && (
              <ul className="lvs" style={{ margin: 0 }}>
                {revisions.map((r, i) => (
                  <li key={r.id}>
                    <span className="min-w-0">
                      Версия {revisions.length - i}
                      {r.note ? ` · ${r.note}` : ""}
                      <span className="cap block">{r.actor === "ai" ? `ИИ, сохранил ${r.savedBy}` : r.savedBy}</span>
                    </span>
                    <em>{fmtDate(r.createdAt)}</em>
                  </li>
                ))}
                {lastOps.map((o) => (
                  <li key={o.id}>
                    <span className="min-w-0">
                      <Link href={`${base}/ops/${o.id}`} className="link">
                        {OP_LABEL[o.kind]}
                      </Link>
                      <span className="cap block">{o.outcome ?? o.error ?? o.status}</span>
                    </span>
                    <em>{fmtDate(o.createdAt)}</em>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {basedOn.length > 0 && (
            <div className="card card-p">
              <span className="lbl">На чём основано</span>
              <ul className="lvs" style={{ marginBottom: 0 }}>
                {basedOn.map((x) => (
                  <li key={x.id}>
                    <i className={`dot dot-${x.mode} is-done`} aria-hidden="true" />
                    <Link href={`${base}/items/${x.id}`} className="min-w-0 hover:text-head">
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
              <span className="lbl">От неё зависит</span>
              <ul className="lvs" style={{ marginBottom: 0 }}>
                {usedBy.map((x) => (
                  <li key={x.id}>
                    <i className={`dot dot-${x.mode}`} aria-hidden="true" />
                    <Link href={`${base}/items/${x.id}`} className="min-w-0 hover:text-head">
                      {x.title}
                      <span className="cap block">{x.level}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card card-p grid gap-2">
            <span className="lbl">Действия</span>
            {/* У неподписанного решения кнопка «Проверить и подписать» уже стоит выше: второй такой же здесь не нужно */}
            {(!red || item.reviewStatus === "signed") && (
              <Link href={`${base}/items/${item.id}/edit`} className={`btn w-full ${red ? "btn-red" : ""}`}>
                {red ? "Изменить и подписать заново" : "Править"}
              </Link>
            )}
            <Link href={`${base}/items/${item.id}/ai?kind=improve_sources`} className="btn w-full">
              Улучшить по источникам <small>{estimate("improve_sources")} кр.</small>
            </Link>
            {webSearch && (
              <Link href={`${base}/items/${item.id}/ai?kind=improve_web`} className="btn w-full">
                Улучшить с поиском <small>{estimate("improve_web")} кр.</small>
              </Link>
            )}
            <form action={startCritique.bind(null, planId, item.id)} className="grid gap-2">
              <Submit className="btn w-full" pending="ИИ проверяет…">
                Критика ИИ <small>{estimate("critique")} кр.</small>
              </Submit>
              <PendingNote text="Обычно до минуты." />
            </form>
            <Cost kind="critique" note="Критика стоит" />
          </div>

          <form action={deleteItem.bind(null, planId, item.id)}>
            <Submit className="btn btn-ghost btn-sm" pending="Удаляю…">
              Удалить запись
            </Submit>
          </form>
        </aside>
      </div>
    </div>
  );
}
