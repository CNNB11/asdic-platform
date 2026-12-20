import Link from "next/link";
import { and, desc, eq, ne } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePlan } from "@/lib/access";
import { planClosures, planItems } from "@/lib/data";
import { planProgress } from "@/lib/progress";
import type { DocModel } from "@/lib/export/model";
import { deleteDocuments, generateDocument, saveBrand } from "@/app/actions";
import { BrandForm } from "@/components/BrandForm";
import { isPaidUser } from "@/lib/billing/credits";
import { DEFAULT_NDA } from "@/lib/export/html";
import { Submit } from "@/components/Submit";
import { fmtDate } from "@/components/ui";
import { itemTitle } from "@/method";
import { THEME_KEYS, THEMES } from "@/lib/export/themes";
import { DocLinks } from "@/components/DocLinks";
import { appUrl, mailProvider } from "@/lib/surveys/mail";

const FORMATS = [
  { f: "pdf", t: "PDF" },
  { f: "docx", t: "Word" },
  { f: "md", t: "Markdown" },
  { f: "web", t: "HTML-файл" },
];

type Doc = typeof schema.documents.$inferSelect;

/** Что в документе ещё не закрыто: неподписанные решения и черновики видны клиенту как пометки */
function marksIn(m: DocModel) {
  const items = (m.parts ?? [{ sections: m.sections }]).flatMap((p) => p.sections.flatMap((s) => s.items));
  return { unsigned: items.filter((i) => i.status.kind === "unsigned").length, drafts: items.filter((i) => i.status.kind === "unreviewed").length };
}

const plural = (n: number, one: string, few: string, many: string) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? few : many);

/** Документ собирается из записей плана: что в плане, то и в документе. Справа оформление, слева результат. */
export default async function DocumentsPage({ params, searchParams }: PageProps<"/plans/[planId]/documents">) {
  const { planId } = await params;
  const sp = await searchParams;
  const { user, plan, method } = await requirePlan(planId);
  const paid = isPaidUser(user);
  const prog = planProgress(method, await planItems(planId), await planClosures(planId));
  const visuals = await db
    .select({ v: schema.visuals, item: schema.items })
    .from(schema.visuals)
    .innerJoin(schema.items, eq(schema.items.id, schema.visuals.itemId))
    .where(and(eq(schema.visuals.planId, planId), ne(schema.visuals.verdict, "rejected")))
    .orderBy(desc(schema.visuals.createdAt));
  const visSection = method.stages.flatMap((s) => s.sections).find((s) => s.key === "visuals");
  const docs = await db.select().from(schema.documents).where(eq(schema.documents.planId, planId)).orderBy(desc(schema.documents.version));
  const full = docs.filter((d) => d.stageKey === "full");
  const links = await db.select().from(schema.documentLinks).where(eq(schema.documentLinks.planId, planId)).orderBy(desc(schema.documentLinks.createdAt));
  const ready = typeof sp.ready === "string" ? sp.ready : undefined;
  const shown = docs.find((d) => d.id === (typeof sp.doc === "string" ? sp.doc : ready)) ?? full[0] ?? docs[0];
  const saved = plan.brand?.theme ?? "minimal";
  const theme = typeof sp.theme === "string" && THEME_KEYS.includes(sp.theme) ? sp.theme : undefined;
  const model = shown?.model as DocModel | undefined;
  const open = model ? marksIn(model) : null;
  const shownStage = method.stages.find((s) => s.key === shown?.stageKey);
  const shownTitle = shownStage ? `${shownStage.title[0]} · ${shownStage.titleRu}` : "Полная стратегия";
  const link = (q: Record<string, string | undefined>) => {
    const u = new URLSearchParams();
    for (const [k, v] of Object.entries({ doc: shown?.id, theme, ...q })) if (v) u.set(k, v);
    return `/plans/${planId}/documents?${u}#preview`;
  };
  return (
    <div>
      <h1>Документы</h1>
      <p className="prose-w mt-2">Документ собирается из записей плана. Каждый этап открывается выводом с цифрами, пояснения идут ниже. Неподписанное и черновики попадают в документ с пометкой.</p>
      <div className="dcg">
        <div className="grid grid-cols-1 gap-5">
          <section className="card card-p">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2>Полная стратегия</h2>
                <p className="mut mt-1 max-w-xl">Обложка, вся стратегия на одной странице, цифры и дорожная карта, пять этапов с выводами, что дальше и подписи.</p>
              </div>
              <form action={generateDocument.bind(null, planId, "full")}>
                <Submit pending="Собираю…">{full.length ? "Собрать новую версию" : "Собрать документ"}</Submit>
              </form>
            </div>
            {full.length > 0 ? <Versions planId={planId} list={full} shownId={shown?.id} ready={ready} /> : <p className="empty mt-4">Документа пока нет. Нажмите «Собрать документ»: это бесплатно и занимает меньше минуты.</p>}
          </section>

          {shown && (
            <section id="preview" className="grid grid-cols-1 gap-3 scroll-mt-24">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="cap">Так документ увидит клиент</span>
                  <h3 className="mt-0.5">
                    {shownTitle} · версия {shown.version}
                  </h3>
                </div>
                <a href={`/api/plans/${planId}/documents/${shown.id}/html${theme ? `?theme=${theme}` : ""}`} target="_blank" rel="noreferrer" className="btn btn-sm">
                  Открыть на весь экран
                </a>
              </div>
              <div className="seg self-start" role="tablist" aria-label="Стиль документа">
                {THEMES.map((t) => (
                  <Link key={t.key} href={link({ theme: t.key })} scroll={false} role="tab" aria-selected={(theme ?? (model?.style?.theme || saved)) === t.key}>
                    {t.label}
                  </Link>
                ))}
              </div>
              <iframe key={`${shown.id}${theme ?? ""}`} title="Документ" src={`/api/plans/${planId}/documents/${shown.id}/html${theme ? `?theme=${theme}` : ""}`} className="h-[720px] w-full rounded-xl border border-line-2 bg-panel" />
              {theme && theme !== (model?.style?.theme || saved) && <p className="cap">Это примерка стиля на готовой версии. Чтобы стиль стал основным, выберите его в оформлении справа и сохраните.</p>}
              {open && open.unsigned + open.drafts > 0 && (
                <div className="banner flex-wrap">
                  <i className={`dot ${open.unsigned ? "dot-red" : "dot-yellow"}`} />
                  <span className="min-w-0 flex-1">
                    В этой версии{" "}
                    {[open.unsigned ? `${open.unsigned} ${plural(open.unsigned, "неподписанное решение", "неподписанных решения", "неподписанных решений")}` : "", open.drafts ? `${open.drafts} ${plural(open.drafts, "черновик", "черновика", "черновиков")}` : ""].filter(Boolean).join(" и ")}. Клиент увидит эти пометки.
                  </span>
                  <Link href={`/plans/${planId}/review`} className="btn btn-sm">
                    Открыть проверку
                  </Link>
                </div>
              )}
              {model && model.outstanding.length > 0 && (
                <details className="card card-p">
                  <summary className="cursor-pointer text-head">Не закрыто пунктов метода: {model.outstanding.length}</summary>
                  <ul className="lvs !mb-0">
                    {model.outstanding.map((o) => (
                      <li key={o}>{o}</li>
                    ))}
                  </ul>
                </details>
              )}
            </section>
          )}

          {shown && (
            <DocLinks
              planId={planId}
              doc={shown}
              docTitle={shownTitle}
              links={links}
              docs={docs}
              base={await appUrl()}
              from={plan.brand?.companyName?.trim() || user.name}
              canSend={!!mailProvider()}
              justMade={typeof sp.link === "string" ? sp.link : undefined}
              sent={typeof sp.lsent === "string" ? sp.lsent : undefined}
              err={typeof sp.lerr === "string" ? sp.lerr : undefined}
            />
          )}

          <section className="card card-p">
            <h3>Документы этапов</h3>
            <p className="mut mt-1">Отдельный документ по одному этапу: вывод этапа на первой странице, пояснения ниже.</p>
            <div className="tb-wrap mt-3">
              <table className="tb tb-stack">
                <thead>
                  <tr>
                    <th>Этап</th>
                    <th>Состояние</th>
                    <th>Версии</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {prog.stages.map((st) => {
                    const list = docs.filter((d) => d.stageKey === st.stage.key);
                    return (
                      <tr key={st.stage.key} className={st.unlocked ? "" : "opacity-60"}>
                        <td className="text-head">
                          {st.stage.title[0]} · {st.stage.titleRu}
                        </td>
                        <td>{st.closure ? `Закрыт: ${st.closure.closedBy}` : st.complete ? "Готов к закрытию" : `Не закрыто уровней: ${st.remaining}`}</td>
                        <td>
                          {list.length ? (
                            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                              <Link href={link({ doc: list[0].id })} scroll={false} className="link">
                                версия {list[0].version}
                              </Link>
                              {FORMATS.slice(0, 2).map(({ f, t }) => (
                                <a key={f} href={`/api/plans/${planId}/documents/${list[0].id}/${f}`} className="link">
                                  {t}
                                </a>
                              ))}
                            </span>
                          ) : (
                            <span className="mut">нет</span>
                          )}
                        </td>
                        <td className="n end">
                          {st.unlocked ? (
                            <form action={generateDocument.bind(null, planId, st.stage.key)}>
                              <Submit className="btn btn-sm" pending="Собираю…">
                                {list.length ? "Собрать заново" : "Собрать"}
                              </Submit>
                            </form>
                          ) : (
                            <span className="mut">Этап не открыт</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          <section className="card card-p">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3>Фирменный стиль и визуалы</h3>
              <span className="cap">{visuals.length ? `Файлов: ${visuals.length}` : "Пока нет"}</span>
            </div>
            <p className="mut mt-1">Бренд-борды и макеты из уровня «Визуальные концепции». Отклонённые варианты сюда не попадают.</p>
            {visuals.length === 0 ? (
              <p className="cap mt-3">Откройте уровень «Визуальные концепции», создайте концепцию и нажмите «Сверстать бренд-борд».</p>
            ) : (
              <ul className="lvs !mb-0">
                {visuals.map(({ v, item }) => {
                  const code = v.mime === "text/html" || v.mime === "image/svg+xml";
                  const url = `/api/plans/${planId}/visuals/${v.id}`;
                  return (
                    <li key={v.id} className="flex-wrap">
                      <Link href={`/plans/${planId}/items/${item.id}#visuals`} className="link min-w-48 flex-1">
                        {visSection ? itemTitle(visSection, item.values) : "Концепция"}
                        <span className="mut">
                          {" · "}
                          {v.mime === "text/html" ? "бренд-борд" : "макет"}
                          {v.verdict === "accepted" ? " · принят" : v.verdict === "base" ? " · основа" : ""}
                          {v.parentId ? " · после правки" : ""}
                        </span>
                      </Link>
                      <span className="mut">{fmtDate(v.createdAt)}</span>
                      <span className="flex flex-wrap gap-3">
                        {code && (
                          <a href={`${url}?format=png`} className="link">
                            PNG
                          </a>
                        )}
                        <a href={`${url}?download=1`} className="link">
                          {v.mime === "text/html" ? "HTML" : v.mime === "image/svg+xml" ? "SVG" : "Скачать"}
                        </a>
                        <a href={url} className="link" target="_blank" rel="noreferrer">
                          Открыть
                        </a>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <aside className="dcg-side !static">
          <div>
            <h3>Оформление</h3>
            <p className="mut mt-1">Применяется ко всем документам плана при следующей сборке.</p>
          </div>
          <BrandForm action={saveBrand.bind(null, planId)} brand={plan.brand ?? {}} paid={paid} hasBoard={visuals.some(({ v }) => (v.verdict === "accepted" || v.verdict === "base") && !!(v.meta?.palettes?.length || v.meta?.fonts?.length))} logoUrl={plan.brand?.logoKey ? `/api/plans/${planId}/logo?v=${plan.brand.logoKey}` : null} ndaDefault={DEFAULT_NDA} />
        </aside>
      </div>
    </div>
  );
}

/** Версии документа: какую смотреть, в каком формате скачать */
function Versions({ planId, list, shownId, ready }: { planId: string; list: Doc[]; shownId?: string; ready?: string }) {
  return (
    <div className="tb-wrap mt-4">
      <table className="tb tb-stack">
        <thead>
          <tr>
            <th>Версия</th>
            <th>Собрана</th>
            <th>Скачать</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {list.map((d) => (
            <tr key={d.id}>
              <td className="text-head whitespace-nowrap">
                <Link href={`/plans/${planId}/documents?doc=${d.id}#preview`} scroll={false} className="link">
                  Версия {d.version}
                </Link>
                {d.id === ready ? <span className="chip chip-ok ml-2">новая</span> : d.id === shownId ? <span className="mut ml-2">показана ниже</span> : null}
              </td>
              <td className="whitespace-nowrap">{fmtDate(d.createdAt)}</td>
              <td>
                <span className="flex flex-wrap gap-x-3 gap-y-1">
                  {FORMATS.map(({ f, t }) => (
                    <a key={f} href={`/api/plans/${planId}/documents/${d.id}/${f}`} className="link">
                      {t}
                    </a>
                  ))}
                </span>
              </td>
              <td className="n end">
                <form action={deleteDocuments.bind(null, planId, [d.id])}>
                  <Submit className="link mut" pending="…">
                    Удалить
                  </Submit>
                </form>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
