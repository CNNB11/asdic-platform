import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/admin";
import { TopBar } from "@/components/TopBar";
import { fmtDate } from "@/components/ui";
import { stageInfo } from "@/lib/readiness";

const DOT: Record<string, string> = { green: "dot-green", yellow: "dot-yellow", red: "dot-red" };

/** Почты из теста готовности: кто прошёл, с какого этапа ему начинать, согласен ли на рассылку */
export default async function LeadsPage() {
  const user = await requireAdmin();
  const rows = await db.select().from(schema.leads).orderBy(desc(schema.leads.createdAt)).limit(500);
  const news = rows.filter((r) => r.consentNews).length;
  const registered = rows.filter((r) => r.userId).length;
  return (
    <>
      <TopBar userName={user.name} />
      <main className="mx-auto grid max-w-6xl gap-6 px-4 py-10 md:px-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1>Тест готовности</h1>
            <p className="cap mt-2">
              Прошли: {rows.length} · согласны на рассылку: {news} · начали план: {registered}
            </p>
          </div>
          <a href="/api/admin/leads" className="btn">Скачать CSV</a>
        </div>
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[14px]">
            <thead className="cap">
              <tr className="border-b border-line">
                <th className="px-4 py-3">Дата</th>
                <th className="px-4 py-3">Почта</th>
                <th className="px-4 py-3">Этапы</th>
                <th className="px-4 py-3">Готовность</th>
                <th className="px-4 py-3">Начать с</th>
                <th className="px-4 py-3">Рассылка</th>
                <th className="px-4 py-3">План</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-6">Пока никто не прошёл тест.</td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.id} className="border-b border-line last:border-0">
                  <td className="px-4 py-3">{fmtDate(r.createdAt)}</td>
                  <td className="px-4 py-3 text-head">{r.email}</td>
                  <td className="px-4 py-3">
                    <span className="flex gap-1">
                      {r.result.stages.map((s) => (
                        <i key={s.key} className={`dot ${DOT[s.light]}`} title={stageInfo(s.key).title} />
                      ))}
                    </span>
                  </td>
                  <td className="px-4 py-3">{r.result.total}%</td>
                  <td className="px-4 py-3">
                    <Link className="link" href={`/test/r/${r.id}`}>{stageInfo(r.result.start).title}</Link>
                  </td>
                  <td className="px-4 py-3">{r.consentNews ? "да" : "нет"}</td>
                  <td className="px-4 py-3">{r.userId ? "да" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
