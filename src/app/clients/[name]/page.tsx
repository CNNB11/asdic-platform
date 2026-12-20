import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { and, count, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireUser } from "@/lib/auth";
import { groupClients, workQueue } from "@/lib/queue";
import { PLATFORM_NAME } from "@/lib/platform";
import { TopBar } from "@/components/TopBar";
import { PlanTable } from "@/components/PlanTable";
import { fmtDate } from "@/components/ui";
import { ASDIC } from "@/method/asdic";
import { makeT } from "@/i18n/core";
import { i18n } from "@/i18n/server";
import { CABINET } from "@/i18n/dict/cabinet";
import { METHOD } from "@/i18n/dict/method";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(CABINET);
  return { title: `${t("Клиент")} · ${PLATFORM_NAME}` };
}

/** Клиент: всё по одному клиенту в одном месте. Планы, что ждёт человека, документы. */
export default async function ClientPage({ params }: PageProps<"/clients/[name]">) {
  const name = decodeURIComponent((await params).name);
  const user = await requireUser();
  const { t, lang } = await i18n(CABINET);
  const tm = makeT(lang, METHOD);
  const stageName = (key: string) => {
    const st = ASDIC.stages.find((s) => s.key === key);
    return st ? tm(st.titleRu ?? st.title) : key === "full" ? t("Вся стратегия") : t("Документ");
  };
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const { briefs, queue } = await workQueue(plans, 200);
  const client = groupClients(briefs).find((c) => c.name === name);
  if (!client) notFound();
  const ids = client.plans.map((b) => b.plan.id);
  const docs = await db
    .select({ id: schema.documents.id, planId: schema.documents.planId, stageKey: schema.documents.stageKey, version: schema.documents.version, createdAt: schema.documents.createdAt })
    .from(schema.documents)
    .where(inArray(schema.documents.planId, ids))
    .orderBy(desc(schema.documents.createdAt))
    .limit(6);
  const [{ n: sources }] = await db.select({ n: count() }).from(schema.sources).where(and(inArray(schema.sources.planId, ids)));
  const mine = queue.filter((q) => q.who === name);
  const first = client.plans[client.plans.length - 1].plan;
  const about = client.lead.plan.company.trim();
  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <Link href="/clients">{t("Клиенты")}</Link>
          <span>/</span>
          <b className="truncate">{name}</b>
        </div>
      </TopBar>
      <main className="page">
        <div className="flex flex-wrap items-end gap-4">
          <div className="min-w-0">
            <div className="lbl">{t("с {date}", { date: fmtDate(first.createdAt, lang) })}</div>
            <h1 className="mt-2.5" dir="auto">
              {name}
            </h1>
            {about && (
              <p className="mut mt-2 line-clamp-2 max-w-[70ch]" dir="auto">
                {about}
              </p>
            )}
          </div>
          <span className="flex-1" />
          <Link href="/plans#new" className="btn btn-primary btn-sm">
            {t("Новый план")}
          </Link>
        </div>
        <div className="mt-5 grid items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <section className="card card-p min-w-0">
            <div className="flex items-center gap-3">
              <h3>{t("Планы")}</h3>
              <span className="flex-1" />
              <span className="mut num text-[14px]">{client.plans.length}</span>
            </div>
            <div className="mt-3">
              <PlanTable briefs={client.plans} />
            </div>
          </section>
          <div className="grid gap-4">
            <section className="card card-p">
              <h3>{t("Ждёт вас")}</h3>
              {mine.length === 0 ? (
                <p className="mut mt-2 text-[14.5px]">{t("Решения подписаны, черновики проверены.")}</p>
              ) : (
                <ul className="lvs" style={{ marginBottom: 0 }}>
                  {mine.slice(0, 6).map((q) => (
                    <li key={q.href + q.title} className="wait">
                      <i className={`dot ${q.kind === "decide" ? "dot-red" : "dot-yellow"}`} />
                      <Link href={q.href} className="min-w-0 truncate hover:underline">
                        {tm(q.title)}
                      </Link>
                      <em>{q.kind === "decide" ? t("решить") : t("проверить")}</em>
                    </li>
                  ))}
                </ul>
              )}
            </section>
            <section className="card card-p">
              <h3>{t("Документы")}</h3>
              {docs.length === 0 ? (
                <p className="mut mt-2 text-[14.5px]">{t("Документов пока нет. Они собираются из закрытых этапов.")}</p>
              ) : (
                <ul className="lvs">
                  {docs.map((d) => (
                    <li key={d.id}>
                      <Link href={`/plans/${d.planId}/documents`} className="min-w-0 truncate hover:underline">
                        {t("{stage}, версия {v}", { stage: stageName(d.stageKey), v: d.version })}
                      </Link>
                      <em>{fmtDate(d.createdAt, lang)}</em>
                    </li>
                  ))}
                </ul>
              )}
              <Link href={`/plans/${client.lead.plan.id}/documents`} className="btn btn-sm">
                {t("Все документы")}
              </Link>
            </section>
            <section className="card card-p">
              <h3>{t("На чём основано")}</h3>
              <div className="kv mt-3">
                <div>
                  {t("Источники клиента")}
                  <b>{sources}</b>
                </div>
              </div>
              <Link href={`/plans/${client.lead.plan.id}/sources`} className="link mt-3 inline-block text-[14.5px]">
                {t("Открыть источники")}
              </Link>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
