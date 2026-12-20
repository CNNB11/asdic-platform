import type { Metadata } from "next";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { plural, workQueue } from "@/lib/queue";
import { tierOf } from "@/lib/billing/tiers";
import { PLATFORM_NAME } from "@/lib/platform";
import { TopBar } from "@/components/TopBar";
import { PlanTable } from "@/components/PlanTable";
import { NewPlanForm } from "@/components/NewPlanForm";

export const metadata: Metadata = { title: `Планы · ${PLATFORM_NAME}` };

/** Все планы: сначала те, где ждут человека. Ниже форма нового плана. */
export default async function PlansPage() {
  const user = await requireUser();
  const tier = tierOf(user.tier);
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const { briefs } = await workQueue(plans, 60);
  const sorted = [...briefs].sort((a, b) => Number(b.red + b.yellow > 0) - Number(a.red + a.yellow > 0));
  const waiting = briefs.filter((b) => b.red + b.yellow > 0).length;
  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <b>Планы</b>
          <span className="mut num">{plans.length}</span>
        </div>
      </TopBar>
      <main className="page grid gap-8">
        <section>
          <div className="flex flex-wrap items-end gap-4">
            <div>
              <h1>Планы</h1>
              <p className="mut mt-2">
                {plans.length
                  ? `${plans.length} ${plural(plans.length, "план", "плана", "планов")}${tier.maxPlans != null ? ` из ${tier.maxPlans} в тарифе` : ""}. ${waiting ? `Вас ждут в ${waiting}: они стоят первыми.` : "Сейчас вас нигде не ждут."}`
                  : "Каждый план ведёт один бизнес из точки A в точку B через пять этапов."}
              </p>
            </div>
            <span className="flex-1" />
            <a href="#new" className="btn btn-primary">
              Новый план
            </a>
          </div>
          {plans.length === 0 ? (
            <div className="empty mt-6">
              <span>Планов пока нет</span>
              <span className="text-[14.5px]">Заполните форму ниже: на первый план уходит около двух часов.</span>
            </div>
          ) : (
            <div className="mt-5">
              <PlanTable briefs={sorted} showClient />
            </div>
          )}
        </section>
        <section id="new" className="scroll-mt-24">
          <NewPlanForm consultant={tier.key === "consultant"} title={plans.length ? "Новый план" : "Ваш первый план"} />
        </section>
      </main>
    </>
  );
}
