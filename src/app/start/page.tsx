import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { NewPlanForm } from "@/components/NewPlanForm";
import { stageInfo } from "@/lib/readiness";
import { makeT } from "@/i18n/core";
import { i18n } from "@/i18n/server";
import { CABINET } from "@/i18n/dict/cabinet";
import { METHOD } from "@/i18n/dict/method";

/** Вход в план из результата теста: создать план и сразу открыть рекомендованный этап */
export default async function StartPage({ searchParams }: PageProps<"/start">) {
  const sp = await searchParams;
  const rid = typeof sp.r === "string" ? sp.r : "";
  const user = await currentUser();
  if (!user) redirect(`/signup?next=${encodeURIComponent(`/start${rid ? `?r=${rid}` : ""}`)}`);
  const [lead] = rid ? await db.select().from(schema.leads).where(eq(schema.leads.id, rid)) : [];
  if (!lead) redirect("/plans");
  // Привязываем результат теста к аккаунту, если он ещё ни к кому не привязан
  if (!lead.userId) await db.update(schema.leads).set({ userId: user.id }).where(and(eq(schema.leads.id, lead.id), isNull(schema.leads.userId)));
  const stage = stageInfo(lead.result.start);
  const { t, lang } = await i18n(CABINET);
  const tm = makeT(lang, METHOD);
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <span dir="ltr">ASDIC™</span>
          <span>/</span>
          <b>{t("Новый план")}</b>
        </div>
      </TopBar>
      <main className="page grid gap-8">
        <div className="grid gap-3">
          <span className="lbl">{t("По результату теста")}</span>
          <h1>{t("Начнём с этапа «{stage}»", { stage: tm(stage.ru) })}</h1>
          <p className="prose-w mut">
            {t(stage.question)} {t("Этапы идут по порядку. Если этап раньше уже понятен, вы закроете его быстро, а в нужный попадёте сразу после создания плана.")}
          </p>
        </div>
        {plans.length > 0 && (
          <section className="grid gap-3">
            <h3>{t("Открыть в существующем плане")}</h3>
            <div className="list-rows card px-5">
              {plans.map((p) => (
                <Link key={p.id} href={`/plans/${p.id}/${stage.key}`} className="justify-between hover:text-head">
                  <span className="min-w-0 truncate" dir="auto">
                    {p.title}
                  </span>
                  <span className="btn btn-sm">{t("Открыть этап")}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
        <NewPlanForm startStage={stage.key} title={plans.length ? t("Или новый план") : t("Ваш первый план")} />
      </main>
    </>
  );
}
