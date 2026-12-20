import Link from "next/link";
import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/admin";
import { TopBar } from "@/components/TopBar";
import { AdminTabs } from "@/components/AdminTabs";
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
      <TopBar userName={user.name}>
        <div className="crumbs">
          <span>Управление</span>
          <span className="dim">/</span>
          <b className="truncate">Тест готовности</b>
        </div>
      </TopBar>
      <main className="page grid grid-cols-1 gap-6">
        <AdminTabs />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[32px] leading-[38px]">Тест готовности</h1>
            <p className="mt-2 text-text">
              Прошли: {rows.length} · согласны на рассылку: {news} · начали план: {registered}
            </p>
          </div>
          <a href="/api/admin/leads" className="btn">
            Скачать CSV
          </a>
        </div>
        <div className="card tb-wrap px-3">
          <table className="tb">
            <thead>
              <tr>
                <th>Дата</th>
                <th>Почта</th>
                <th>Этапы</th>
                <th>Готовность</th>
                <th>Начать с</th>
                <th>Рассылка</th>
                <th>План</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7}>Пока никто не прошёл тест.</td>
                </tr>
              )}
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{fmtDate(r.createdAt)}</td>
                  <td className="text-head">{r.email}</td>
                  <td>
                    <span className="flex gap-1">
                      {r.result.stages.map((s) => (
                        <i key={s.key} className={`dot ${DOT[s.light]}`} title={stageInfo(s.key).title} />
                      ))}
                    </span>
                  </td>
                  <td>{r.result.total}%</td>
                  <td>
                    <Link className="link" href={`/test/r/${r.id}`}>{stageInfo(r.result.start).title}</Link>
                  </td>
                  <td>{r.consentNews ? "да" : "нет"}</td>
                  <td>{r.userId ? "да" : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
