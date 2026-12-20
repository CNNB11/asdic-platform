import { desc, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireAdmin } from "@/lib/admin";
import { paddleConfig, paddleReady, priceIds, webhookSecret, wantedPrices } from "@/lib/billing/paddle";
import { TIERS, tierOf } from "@/lib/billing/tiers";
import { TopBar } from "@/components/TopBar";
import { AdminTabs } from "@/components/AdminTabs";
import { fmtDate } from "@/components/ui";
import { adminGrant, adminSetTier, adminSetupPaddle } from "@/app/billing/actions";

const one = (s: string | string[] | undefined) => (Array.isArray(s) ? s[0] : s);

/** Админка оплаты: подключение Paddle одной кнопкой, клиенты, ручные кредиты и тарифы */
export default async function AdminBillingPage({ searchParams }: PageProps<"/admin/billing">) {
  const admin = await requireAdmin();
  const sp = await searchParams;
  const cfg = paddleConfig();
  const ready = paddleReady();
  let have = 0;
  let priceErr = "";
  if (ready) {
    try {
      have = (await priceIds(true)).size;
    } catch (e) {
      priceErr = (e as Error).message;
    }
  }
  const hook = Boolean(await webhookSecret());
  const users = await db.select().from(schema.users).orderBy(desc(schema.users.createdAt)).limit(200);
  const [rev] = await db
    .select({
      spent: sql<number>`coalesce(sum(case when ${schema.creditLedger.reason} = 'ai' then -${schema.creditLedger.delta} else 0 end),0)::int`,
      cost: sql<number>`coalesce(sum(${schema.creditLedger.costUsd}::numeric),0)::float`,
    })
    .from(schema.creditLedger)
    .where(sql`${schema.creditLedger.createdAt} > now() - interval '30 days'`);
  const paying = users.filter((u) => u.tier !== "free" && ["active", "trialing", "past_due"].includes(u.subscriptionStatus ?? ""));
  const mrr = paying.reduce((n, u) => n + tierOf(u.tier).priceMonth, 0);

  return (
    <>
      <TopBar userName={admin.name}>
        <div className="crumbs">
          <span>Управление</span>
          <span className="dim">/</span>
          <b className="truncate">Оплата и клиенты</b>
        </div>
      </TopBar>
      <main className="page grid grid-cols-1 gap-6">
        <AdminTabs />
        {sp.ok && <p className="note-ok">{one(sp.ok)}</p>}
        {sp.err && <p className="note-err">{one(sp.err)}</p>}

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="card card-p">
            <span className="lbl">Платящих клиентов</span>
            <span className="kpi mt-2 text-head">{paying.length}</span>
          </div>
          <div className="card card-p">
            <span className="lbl">Выручка в месяц, по тарифам</span>
            <span className="kpi mt-2 text-head">${mrr}</span>
          </div>
          <div className="card card-p">
            <span className="lbl">За 30 дней: кредиты и себестоимость ИИ</span>
            <span className="kpi mt-2 text-head">
              {rev.spent} / ${rev.cost.toFixed(2)}
            </span>
          </div>
        </section>

        <section className="card card-p grid grid-cols-1 gap-3">
          <span className="lbl">Paddle · {cfg.env === "production" ? "боевой режим" : "тестовый режим"}</span>
          <ul className="lvs !my-0">
            <li>
              Ключи PADDLE_API_KEY и PADDLE_CLIENT_TOKEN<em>{ready ? "есть" : "нет"}</em>
            </li>
            <li>
              Тарифы и пакеты в Paddle{priceErr ? ` (${priceErr})` : ""}
              <em>
                {have} из {wantedPrices().length}
              </em>
            </li>
            <li>
              Вебхук: Paddle сообщает об оплатах<em>{hook ? "подключён" : "нет"}</em>
            </li>
          </ul>
          {ready ? (
            <form action={adminSetupPaddle}>
              <button className="btn">Создать тарифы в Paddle и подключить вебхук</button>
              <p className="cap mt-2">Безопасно нажимать повторно: существующее не дублируется. После смены цен в коде нажмите снова, добавятся новые цены.</p>
            </form>
          ) : (
            <p className="cap">Сначала добавьте ключи Paddle в настройки Render (Environment).</p>
          )}
        </section>

        <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <form action={adminGrant} className="card card-p grid grid-cols-1 content-start gap-3">
            <span className="lbl">Начислить кредиты</span>
            <input name="email" type="email" required placeholder="почта клиента" className="field" />
            <input name="credits" type="number" required placeholder="сколько (минус = списать)" className="field" />
            <input name="note" placeholder="за что, необязательно" className="field" />
            <div>
              <button className="btn">Начислить</button>
            </div>
          </form>
          <form action={adminSetTier} className="card card-p grid grid-cols-1 content-start gap-3">
            <span className="lbl">Выдать тариф вручную</span>
            <input name="email" type="email" required placeholder="почта клиента" className="field" />
            <select name="tier" className="field">
              {TIERS.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.name}
                </option>
              ))}
            </select>
            <p className="cap">Без оплаты, например партнёру. Кредиты тарифа будут пополняться каждый месяц, пока не вернёте Free.</p>
            <div>
              <button className="btn">Сохранить</button>
            </div>
          </form>
        </section>

        <section className="card overflow-hidden">
          <div className="card-p !pb-2">
            <span className="lbl">Клиенты · {users.length}</span>
          </div>
          <div className="tb-wrap px-3">
            <table className="tb">
              <thead>
                <tr>
                  <th>Почта</th>
                  <th>Тариф</th>
                  <th>Подписка</th>
                  <th className="n">Кредиты</th>
                  <th className="n">С нами с</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="text-head">{u.email}</td>
                    <td>
                      {tierOf(u.tier).name}
                      {u.billingInterval === "year" ? ", год" : ""}
                    </td>
                    <td>{u.subscriptionStatus ?? "—"}</td>
                    <td className="n">{u.creditsPlan + u.creditsExtra}</td>
                    <td className="n mut">{fmtDate(u.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
