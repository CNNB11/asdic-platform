import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { workQueue } from "@/lib/queue";
import { tierOf } from "@/lib/billing/tiers";
import { PLATFORM_NAME } from "@/lib/platform";
import { TopBar } from "@/components/TopBar";
import { PlanTable } from "@/components/PlanTable";
import { NewPlanForm } from "@/components/NewPlanForm";
import { i18n } from "@/i18n/server";
import { CABINET } from "@/i18n/dict/cabinet";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(CABINET);
  return { title: `${t("Планы")} · ${PLATFORM_NAME}` };
}

/** Все планы: сначала те, где ждут человека. Ниже форма нового плана. */
export default async function PlansPage() {
  const user = await requireUser();
  const { t, tn } = await i18n(CABINET);
  const tier = tierOf(user.tier);
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const { briefs } = await workQueue(plans, 60);
  const sorted = [...briefs].sort((a, b) => Number(b.red + b.yellow > 0) - Number(a.red + a.yellow > 0));
  const waiting = briefs.filter((b) => b.red + b.yellow > 0).length;
  const planCount = tn(plans.length, "{n} план|{n} плана|{n} планов");
  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <b>{t("Планы")}</b>
          <span className="mut num">{plans.length}</span>
        </div>
      </TopBar>
      <main className="page grid gap-8">
        <section>
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <h1>{t("Планы")}</h1>
              <p className="mut mt-2">
                {plans.length
                  ? `${tier.maxPlans != null ? t("{plans} из {n} в тарифе", { plans: planCount, n: tier.maxPlans }) : planCount}. ${waiting ? t("Вас ждут в {n}: они стоят первыми.", { n: waiting }) : t("Сейчас вас нигде не ждут.")}`
                  : t("Каждый план ведёт один бизнес из точки A в точку B через пять этапов.")}
              </p>
            </div>
            <span className="flex-1" />
            <a href="#new" className="btn btn-primary">
              {t("Новый план")}
            </a>
          </div>
          {plans.length === 0 ? (
            <div className="empty mt-6">
              <span>{t("Планов пока нет")}</span>
              <span className="text-[14.5px]">{t("Заполните форму ниже: на первый план уходит около двух часов.")}</span>
            </div>
          ) : (
            <div className="mt-5">
              <PlanTable briefs={sorted} showClient />
            </div>
          )}
        </section>
        <section id="new" className="scroll-mt-24">
          <NewPlanForm consultant={tier.key === "consultant"} title={plans.length ? t("Новый план") : t("Ваш первый план")} />
        </section>
      </main>
    </>
  );
}
