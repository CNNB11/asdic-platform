import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { wallet } from "@/lib/billing/credits";
import { paddleConfig, paddleReady, priceIds } from "@/lib/billing/paddle";
import { CREDIT_USD, PACKS, TIERS, estimate, fmtCredits, planCost, type PriceKey } from "@/lib/billing/tiers";
import { ASDIC } from "@/method/asdic";
import { CheckoutButton } from "@/components/Checkout";
import { TopBar } from "@/components/TopBar";
import { fmtDate } from "@/components/ui";
import { PLATFORM_NAME } from "@/lib/platform";
import { changePlan, openPortal } from "./actions";
import { i18n } from "@/i18n/server";
import { BILL } from "@/i18n/dict/billing";
import { HOME } from "@/i18n/dict/home";
import { fmtNum } from "@/lib/num";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(BILL);
  return { title: `${t("Тариф и кредиты")} · ${PLATFORM_NAME}` };
}

const REASON: Record<string, string> = { ai: "ИИ", subscription: "Оплата тарифа", pack: "Пакет кредитов", admin: "Вручную", refill: "Кредиты на месяц", signup: "Старт" };
const KIND: Record<string, string> = {
  draft_web: "Черновик уровня с поиском в интернете",
  draft_sources: "Черновик уровня по источникам",
  options_web: "Варианты решения с поиском",
  improve_web: "Улучшить запись с поиском",
  improve_sources: "Улучшить запись по источникам",
  critique: "Критика записи",
  image: "Бренд-борд или макет (один вариант)",
  image_trends: "Тренды визуала (раз в месяц на план)",
  image_edit: "Точечная правка макета",
  source_summary: "Описание загруженного файла",
  stage_summary: "Черновик вывода этапа",
};

const one = (s: string | string[] | undefined) => (Array.isArray(s) ? s[0] : s);

export default async function BillingPage({ searchParams }: PageProps<"/billing">) {
  const user = await requireUser();
  const sp = await searchParams;
  const { t, tn, lang } = await i18n(BILL, HOME);
  const cr = (n: number) => (lang === "ru" ? fmtCredits(n) : tn(n, "{n} кредит|{n} кредита|{n} кредитов", { n: fmtNum(n, lang) }));
  // Записи истории хранятся по-русски: известные шаблоны переводим при показе, остальное как есть
  const note = (n: string) => {
    let m = /^Пакет (\d+) × (\d+)$/.exec(n);
    if (m) return t("Пакет {n} × {q}", { n: m[1], q: m[2] });
    m = /^Оплата тарифа (.+)$/.exec(n);
    if (m) return t("Оплата тарифа {tier}", { tier: t(m[1]) });
    m = /^Кредиты тарифа (.+) на месяц$/.exec(n);
    if (m) return t("Кредиты тарифа {tier} на месяц", { tier: t(m[1]) });
    return t(n);
  };
  const feature = (f: string) => {
    const m = /^(\d+) кредитов один раз$/.exec(f);
    return m ? t("{n} кредитов один раз", { n: m[1] }) : t(f);
  };
  const yearly = sp.y === "1";
  const w = await wallet(user.id);
  const cfg = paddleConfig();
  let prices = new Map<PriceKey, string>();
  let payErr = "";
  if (paddleReady()) {
    try {
      prices = await priceIds();
    } catch (e) {
      payErr = (e as Error).message;
    }
  }
  const canPay = paddleReady() && prices.size > 0;
  const hasSub = Boolean(user.paddleSubscriptionId && ["active", "trialing", "past_due"].includes(user.subscriptionStatus ?? ""));
  const full = planCost(ASDIC);
  const levels = ASDIC.stages.reduce((n, st) => n + st.sections.length, 0);
  const round = (n: number) => Math.round(n / 10) * 10;
  const history = await db.select().from(schema.creditLedger).where(eq(schema.creditLedger.userId, user.id)).orderBy(desc(schema.creditLedger.createdAt)).limit(30);

  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <b>{t("Тариф и кредиты")}</b>
        </div>
      </TopBar>
      <main className="page grid grid-cols-1 gap-8">
        {sp.need && (
          <p className="note-err">
            {t("Для этой операции нужно около {need}, а у вас {have}. Докупите пакет или перейдите на тариф побольше.", { need: cr(Number(one(sp.need)) || 0), have: cr(Math.max(0, w.total)) })}
          </p>
        )}
        {sp.limit === "plans" && (
          <p className="note-err">
            {t("На тарифе {tier} можно вести планов: {n}. Чтобы создать ещё, перейдите на тариф выше.", { tier: t(w.tier.name), n: w.tier.maxPlans ?? "" })}
          </p>
        )}
        {sp.paid && (
          <p className="note-ok">
            {t("Спасибо за оплату! Кредиты появятся в течение минуты.")}{" "}
            <Link href="/billing" className="link">
              {t("Обновить")}
            </Link>
          </p>
        )}
        {sp.changed && <p className="note-ok">{t("Тариф меняется. Новые кредиты появятся после списания разницы, обычно в течение минуты.")}</p>}
        {sp.err && <p className="note-err">{t(one(sp.err) ?? "")}</p>}

        <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="card card-p grid grid-cols-1 content-start gap-2">
            <span className="lbl">{t("Тариф")}</span>
            <span className="kpi text-head">{t(w.tier.name)}</span>
            <span className="text-[14px] text-text">{t(w.tier.blurb)}</span>
            {user.subscriptionStatus === "past_due" && <p className="field-err">{t("Платёж не прошёл. Обновите карту в кабинете оплаты.")}</p>}
            {hasSub && (
              <form action={openPortal} className="mt-1">
                <button className="btn btn-sm">{t("Карта, счета, отмена")}</button>
              </form>
            )}
          </div>
          <div className="card card-p grid grid-cols-1 content-start gap-2">
            <span className="lbl">{t("Кредиты")}</span>
            <span className="kpi text-head">{w.unlimited ? t("Без лимита") : fmtNum(Math.max(0, w.total), lang)}</span>
            {!w.unlimited && w.tier.credits > 0 && (
              <div className="ln !my-1" style={{ "--v": `${Math.max(0, Math.min(100, Math.round((w.total / w.tier.credits) * 100)))}%` } as React.CSSProperties}>
                <i />
              </div>
            )}
            <span className="text-[14px] text-text">
              {w.plan > 0 && (w.resetAt ? t("Тарифные: {n}, обновятся {date}. ", { n: fmtNum(w.plan, lang), date: fmtDate(w.resetAt, lang) }) : t("Тарифные: {n}. ", { n: fmtNum(w.plan, lang) }))}
              {t("Купленные: {n}, не сгорают.", { n: fmtNum(Math.max(0, w.extra), lang) })}
            </span>
          </div>
          <div className="card card-p grid grid-cols-1 content-start gap-2">
            <span className="lbl">{t("Как считается")}</span>
            <p className="text-[14.5px] text-text">
              {t("1 кредит = ${usd}. У каждой операции с ИИ своя цена в кредитах, вы видите её перед запуском. Неудачная операция бесплатна. Когда кредиты кончаются, ИИ останавливается, а всё сделанное остаётся.", { usd: CREDIT_USD.toFixed(2) })}
            </p>
          </div>
        </section>

        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="text-[22px] leading-[28px]">{t("Тарифы")}</h2>
            <nav className="seg" aria-label={t("Период оплаты")}>
              <Link href="/billing" aria-current={!yearly ? "page" : undefined}>
                {t("Помесячно")}
              </Link>
              <Link href="/billing?y=1" aria-current={yearly ? "page" : undefined}>
                {t("За год: 2 месяца в подарок")}
              </Link>
            </nav>
          </div>
          <p className="prose-w mt-2 text-[14.5px] text-text">
            {t("Ориентир: план целиком ({levels} уровней, по черновику ИИ на каждый) стоит ≈ {min}–{max} кредитов. Меньшая цифра, если всё строится по вашим материалам; большая, если анализ рынка ИИ делает с поиском в интернете и сверстает бренд-борд.", { levels, min: fmtNum(round(full.min), lang), max: fmtNum(round(full.typical), lang) })}
          </p>
          {!canPay && <p className="cap mt-2">{t("Оплата скоро заработает.")}{payErr ? ` (${payErr})` : ""}</p>}
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
            {TIERS.map((tier) => {
              const key = `${tier.key}_${yearly ? "year" : "month"}` as PriceKey;
              const priceId = prices.get(key);
              const current = w.tier.key === tier.key;
              return (
                <div key={tier.key} className={`card card-p grid grid-cols-1 content-start gap-3 ${current ? "!border-head" : ""}`}>
                  <div>
                    <span className="lbl">{t(tier.name)}</span>
                    <div className="mt-1 text-[14px] text-text">{t(tier.blurb)}</div>
                  </div>
                  <div className="kpi text-head">
                    <span dir="ltr">{tier.priceMonth === 0 ? "$0" : `$${yearly ? tier.priceMonth * 10 : tier.priceMonth}`}</span>
                    <span className="text-[14px] tracking-normal text-text"> {tier.priceMonth === 0 ? "" : yearly ? t("/ год") : t("/ мес")}</span>
                  </div>
                  <ul className="lvs !my-0">
                    {tier.features.map((f) => (
                      <li key={f}>{feature(f)}</li>
                    ))}
                  </ul>
                  <div className="mt-auto">
                    {current ? (
                      <span className="chip chip-ok">{t("Ваш тариф")}</span>
                    ) : tier.key === "free" ? null : hasSub && priceId ? (
                      <form action={changePlan.bind(null, key)}>
                        <button className="btn">{t("Перейти на тариф {tier}", { tier: t(tier.name) })}</button>
                      </form>
                    ) : canPay && priceId ? (
                      <CheckoutButton priceId={priceId} token={cfg.clientToken} env={cfg.env} email={user.email} userId={user.id} className="btn">
                        {t("Оформить тариф {tier}", { tier: t(tier.name) })}
                      </CheckoutButton>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section>
          <h2 className="text-[22px] leading-[28px]">{t("Докупить кредиты")}</h2>
          <p className="mt-2 text-[14.5px] text-text">{t("Купленные кредиты не сгорают и тратятся после тарифных.")}</p>
          <div className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {PACKS.map((p) => {
              const priceId = prices.get(p.key);
              return (
                <div key={p.key} className="card card-p grid grid-cols-1 content-start gap-2">
                  <span className="lbl">{cr(p.credits)}</span>
                  <span className="kpi text-head" dir="ltr">${p.price}</span>
                  {canPay && priceId && (
                    <CheckoutButton priceId={priceId} token={cfg.clientToken} env={cfg.env} email={user.email} userId={user.id} className="btn btn-sm">
                      {t("Купить")}
                    </CheckoutButton>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        <section className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          <div className="card overflow-hidden">
            <div className="card-p !pb-2">
              <span className="lbl">{t("Сколько стоят операции")}</span>
            </div>
            <div className="px-3">
              <table className="tb">
                <tbody>
                  {Object.entries(KIND).map(([k, label]) => (
                    <tr key={k}>
                      <td>{t(label)}</td>
                      <td className="n text-head">{estimate(k)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="cap card-p !pt-3">{t("Цены фиксированные. Только если операция вышла необычно большой (например, сотни страниц документов), спишется больше, по её фактической стоимости.")}</p>
          </div>
          <div className="card overflow-hidden">
            <div className="card-p !pb-2">
              <span className="lbl">{t("История")}</span>
            </div>
            {history.length === 0 ? (
              <p className="card-p !pt-1 text-text">{t("Списаний и пополнений пока не было.")}</p>
            ) : (
              <div className="px-3">
                <table className="tb">
                  <tbody>
                    {history.map((h) => (
                      <tr key={h.id}>
                        <td className="mut whitespace-nowrap">{fmtDate(h.createdAt, lang)}</td>
                        <td dir="auto">{h.reason === "ai" ? (KIND[h.note] ? t(KIND[h.note]) : t("ИИ: {k}", { k: h.note })) : h.note ? note(h.note) : REASON[h.reason] ? t(REASON[h.reason]) : h.reason}</td>
                        <td className={`n ${h.delta > 0 ? "text-head" : "text-text"}`} dir="ltr">
                          {h.delta > 0 ? "+" : ""}
                          {h.delta}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>
      </main>
    </>
  );
}
