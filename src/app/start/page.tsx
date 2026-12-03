import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, isNull } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { createPlan } from "@/app/actions";
import { TopBar } from "@/components/TopBar";
import { Submit } from "@/components/Submit";
import { DepthChoice } from "@/components/DepthChoice";
import { stageInfo } from "@/lib/readiness";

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
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  return (
    <>
      <TopBar userName={user.name} />
      <main className="mx-auto grid max-w-3xl gap-8 px-4 py-10 md:px-6">
        <div className="grid gap-3">
          <span className="cap">По результату теста</span>
          <h1 className="text-[32px] leading-[38px]">Начнём с этапа {stage.title}</h1>
          <p className="prose-w">
            {stage.ru}: {stage.question.toLowerCase()} Этапы идут по порядку. Если этап раньше уже понятен, вы закроете его быстро, а в {stage.title} попадёте сразу после создания плана.
          </p>
        </div>
        {plans.length > 0 && (
          <section className="grid gap-3">
            <h3>Открыть в существующем плане</h3>
            {plans.map((p) => (
              <Link key={p.id} href={`/plans/${p.id}/${stage.key}`} className="card flex items-center justify-between gap-4 p-4 hover:border-[#444]">
                <span className="text-head">{p.title}</span>
                <span className="cap">{stage.title} →</span>
              </Link>
            ))}
          </section>
        )}
        <section className="card p-6">
          <h3>{plans.length ? "Или новый план" : "Ваш первый план"}</h3>
          <form action={createPlan} className="mt-5 grid gap-4">
            <input type="hidden" name="startStage" value={stage.key} />
            <label className="grid gap-1.5">
              <span className="text-head">Название плана</span>
              <input name="title" className="field" placeholder="Например: Рост продаж 2027" required />
            </label>
            <label className="grid gap-1.5">
              <span className="text-head">Компания</span>
              <span className="cap">Кто вы, что продаёте, где работаете. Две-три фразы.</span>
              <textarea name="company" className="field" rows={3} />
            </label>
            <div className="grid gap-4 md:grid-cols-2">
              <label className="grid gap-1.5">
                <span className="text-head">Точка A</span>
                <span className="cap">Где бизнес сейчас: цифры, главные проблемы.</span>
                <textarea name="pointA" className="field" rows={4} />
              </label>
              <label className="grid gap-1.5">
                <span className="text-head">Точка B</span>
                <span className="cap">Куда хотите прийти и к какому сроку.</span>
                <textarea name="pointB" className="field" rows={4} />
              </label>
            </div>
            <div className="grid gap-1.5">
              <span className="text-head">Глубина стратегии</span>
              <span className="cap">Можно поменять в любой момент, ничего не потеряется.</span>
              <DepthChoice value="standard" />
            </div>
            <div>
              <Submit>Создать план и открыть {stage.title}</Submit>
            </div>
          </form>
        </section>
      </main>
    </>
  );
}
