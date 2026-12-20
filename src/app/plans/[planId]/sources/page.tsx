import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePlan } from "@/lib/access";
import { planSources } from "@/lib/data";
import { addNote, deleteSource, uploadSources } from "@/app/actions";
import { NoteForm, UploadForm } from "@/components/SourceForms";
import { Submit } from "@/components/Submit";
import { fmtDate } from "@/components/ui";
import { i18n } from "@/i18n/server";
import { numLocale, type Lang, type T } from "@/i18n/core";
import { PLAN } from "@/i18n/dict/plan";
import { REVIEW } from "@/i18n/dict/review";

const KIND: Record<string, string> = { file: "Файл", url: "Страница", note: "Заметка" };
const size = (n: number, t: T, lang: Lang) =>
  n >= 1024 * 1024 ? t("{n} МБ", { n: (n / 1024 / 1024).toLocaleString(numLocale(lang), { minimumFractionDigits: 1, maximumFractionDigits: 1 }) }) : t("{n} КБ", { n: Math.max(1, Math.round(n / 1024)) });

export default async function SourcesPage({ params }: PageProps<"/plans/[planId]/sources">) {
  const { planId } = await params;
  const { plan } = await requirePlan(planId);
  const sources = await planSources(planId);
  const cited = await db
    .select({ id: schema.citations.sourceId, n: count() })
    .from(schema.citations)
    .innerJoin(schema.sources, eq(schema.sources.id, schema.citations.sourceId))
    .where(eq(schema.sources.planId, planId))
    .groupBy(schema.citations.sourceId);
  const citedN = new Map(cited.map((c) => [c.id, c.n]));
  const used = sources.filter((s) => citedN.get(s.id)).length;
  const { t, lang } = await i18n(REVIEW, PLAN);
  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid grid-cols-1 gap-3">
        <span className="lbl">{t("Источники плана")}</span>
        <h1>{t("На чём стоит весь план")}</h1>
        <p className="prose-w">
          {t("ИИ опирается только на эти материалы и на найденные в интернете страницы. Каждую цитату система сверяет с текстом источника. Цитаты, которых в тексте нет, отбрасываются.")}
        </p>
      </header>
      <div className="dcg">
        <div className="grid grid-cols-1 content-start gap-4">
          <section className="card card-p">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3>{t("В плане: {n}", { n: sources.length })}</h3>
              {sources.length > 0 && <span className="cap">{t("с цитатами в записях: {n}", { n: used })}</span>}
            </div>
            {sources.length === 0 ? (
              <p className="empty mt-4">{t("Источников пока нет. Загрузите файл или вставьте текст заметкой: без них ИИ будет писать только предположения.")}</p>
            ) : (
              <div className="tb-wrap mt-3">
                <table className="tb tb-stack">
                  <thead>
                    <tr>
                      <th>{t("Источник")}</th>
                      <th>{t("Вид")}</th>
                      <th className="n">{t("Использован")}</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {sources.map((s) => (
                      <tr key={s.id}>
                        <td className="max-w-[22rem]">
                          {s.kind === "file" ? (
                            <a href={`/api/plans/${planId}/sources/${s.id}`} className="link text-head" dir="auto">
                              {s.title}
                            </a>
                          ) : s.url ? (
                            <a href={s.url} target="_blank" rel="noreferrer" className="link text-head" dir="auto">
                              {s.title}
                            </a>
                          ) : (
                            <span className="text-head" dir="auto">{s.title}</span>
                          )}
                          {s.summary && <span className="cap mt-1 block" dir="auto">{s.summary}</span>}
                          {s.error && <span className="note-err mt-2" dir="auto">{s.error}</span>}
                        </td>
                        <td className="whitespace-nowrap">
                          {t(KIND[s.kind] ?? s.kind)}
                          {s.size ? ` · ${size(s.size, t, lang)}` : ""}
                          <span className="cap block">{fmtDate(s.createdAt, lang)}</span>
                        </td>
                        <td className="n" data-l={t("В записях")}>{citedN.get(s.id) ? t("цитат: {n}", { n: citedN.get(s.id)! }) : <span className="dim">{t("нигде")}</span>}</td>
                        <td className="n">
                          <span className="inline-flex items-center gap-2">
                            <span className={`chip ${s.error ? "" : "chip-ok"}`}>{s.error ? t("Не прочитан") : t("Прочитан")}</span>
                            <form action={deleteSource.bind(null, planId, s.id)}>
                              <Submit className="btn btn-ghost btn-sm" pending="…">
                                {t("Удалить")}
                              </Submit>
                            </form>
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
          <NoteForm action={addNote.bind(null, planId)} />
        </div>
        <aside className="dcg-side grid grid-cols-1 content-start gap-4">
          <UploadForm action={uploadSources.bind(null, planId)} />
          <div className="card card-p">
            <span className="lbl">{t("Профиль компании")}</span>
            <p className="mt-2 text-head" dir="auto">{plan.client || plan.title}</p>
            <p className="cap mt-1">{t("ИИ читает профиль перед каждым черновиком, как и источники.")}</p>
            <Link href={`/plans/${planId}/profile`} className="btn btn-sm mt-3">
              {t("Открыть профиль")}
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
