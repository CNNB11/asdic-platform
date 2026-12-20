import Link from "next/link";
import { count, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePlan } from "@/lib/access";
import { planSources } from "@/lib/data";
import { addNote, deleteSource, uploadSources } from "@/app/actions";
import { NoteForm, UploadForm } from "@/components/SourceForms";
import { Submit } from "@/components/Submit";
import { fmtDate } from "@/components/ui";

const KIND: Record<string, string> = { file: "Файл", url: "Страница", note: "Заметка" };
const size = (n: number) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1).replace(".", ",")} МБ` : `${Math.max(1, Math.round(n / 1024))} КБ`);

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
  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid grid-cols-1 gap-3">
        <span className="lbl">Источники плана</span>
        <h1>На чём стоит весь план</h1>
        <p className="prose-w">
          ИИ опирается только на эти материалы и на найденные в интернете страницы. Каждую цитату система сверяет с текстом источника. Цитаты, которых в тексте нет, отбрасываются.
        </p>
      </header>
      <div className="dcg">
        <div className="grid grid-cols-1 content-start gap-4">
          <section className="card card-p">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h3>В плане: {sources.length}</h3>
              {sources.length > 0 && <span className="cap">с цитатами в записях: {used}</span>}
            </div>
            {sources.length === 0 ? (
              <p className="empty mt-4">Источников пока нет. Загрузите файл или вставьте текст справа: без них ИИ будет писать только предположения.</p>
            ) : (
              <div className="tb-wrap mt-3">
                <table className="tb tb-stack">
                  <thead>
                    <tr>
                      <th>Источник</th>
                      <th>Вид</th>
                      <th className="n">Использован</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {sources.map((s) => (
                      <tr key={s.id}>
                        <td className="max-w-[22rem]">
                          {s.kind === "file" ? (
                            <a href={`/api/plans/${planId}/sources/${s.id}`} className="link text-head">
                              {s.title}
                            </a>
                          ) : s.url ? (
                            <a href={s.url} target="_blank" rel="noreferrer" className="link text-head">
                              {s.title}
                            </a>
                          ) : (
                            <span className="text-head">{s.title}</span>
                          )}
                          {s.summary && <span className="cap mt-1 block">{s.summary}</span>}
                          {s.error && <span className="note-err mt-2">{s.error}</span>}
                        </td>
                        <td className="whitespace-nowrap">
                          {KIND[s.kind] ?? s.kind}
                          {s.size ? ` · ${size(s.size)}` : ""}
                          <span className="cap block">{fmtDate(s.createdAt)}</span>
                        </td>
                        <td className="n" data-l="В записях">{citedN.get(s.id) ? `цитат: ${citedN.get(s.id)}` : <span className="dim">нигде</span>}</td>
                        <td className="n">
                          <span className="inline-flex items-center gap-2">
                            <span className={`chip ${s.error ? "" : "chip-ok"}`}>{s.error ? "Не прочитан" : "Прочитан"}</span>
                            <form action={deleteSource.bind(null, planId, s.id)}>
                              <Submit className="btn btn-ghost btn-sm" pending="…">
                                Удалить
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
            <span className="lbl">Профиль компании</span>
            <p className="mt-2 text-head">{plan.client || plan.title}</p>
            <p className="cap mt-1">ИИ читает профиль перед каждым черновиком, как и источники.</p>
            <Link href={`/plans/${planId}/profile`} className="btn btn-sm mt-3">
              Открыть профиль
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
