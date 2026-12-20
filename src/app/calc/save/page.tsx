import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { createPlan } from "@/app/actions";
import { TopBar } from "@/components/TopBar";
import { Submit } from "@/components/Submit";
import { CALC_KEYS } from "@/lib/goalMath";

/** Перенос расчёта из открытого калькулятора в план: выбрать план или создать новый, потом подписать решение «Расчёт цели» */
export default async function CalcSavePage({ searchParams }: PageProps<"/calc/save">) {
  const sp = await searchParams;
  const q = new URLSearchParams();
  for (const k of CALC_KEYS) if (typeof sp[k] === "string" && sp[k]) q.set(k, sp[k] as string);
  const query = q.toString();
  const user = await currentUser();
  if (!user) redirect(`/signup?next=${encodeURIComponent(`/calc/save?${query}`)}`);
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const after = `/s/goal_math/new?${query}`;
  return (
    <>
      <TopBar userName={user.name} />
      <main className="mx-auto grid max-w-3xl gap-8 px-4 py-10 md:px-6">
        <div className="grid gap-3">
          <Link href={`/calc?${query}`} className="cap link">
            ← Калькулятор цели
          </Link>
          <h1 className="text-[32px] leading-[38px]">В какой план сохранить расчёт?</h1>
          <p className="prose-w">
            Расчёт ляжет в этап Strategy, уровень «Расчёт цели». Это красное решение: перед сохранением проверьте цифры и подпишите. Из расчёта потом одной кнопкой делаются цели по выручке, заявкам и продажам.
          </p>
        </div>
        {plans.length > 0 && (
          <section className="grid gap-3">
            <h3>Ваши планы</h3>
            {plans.map((p) => (
              <Link key={p.id} href={`/plans/${p.id}${after}`} className="card flex items-center justify-between gap-4 p-4 hover:border-[#444]">
                <span className="text-head">{p.title}</span>
                <span className="cap">Сохранить сюда →</span>
              </Link>
            ))}
          </section>
        )}
        <section className="card p-6">
          <h3>{plans.length ? "Или новый план" : "Новый план"}</h3>
          <p className="cap mt-1">Расчёт откроется сразу. Профиль компании заполните позже, перед работой с ИИ.</p>
          <form action={createPlan} className="mt-5 grid gap-4">
            <input type="hidden" name="after" value={after} />
            <label className="grid gap-1.5">
              <span className="text-head">Название плана</span>
              <input name="title" className="field" placeholder="Например: Рост продаж 2027" required />
            </label>
            <div>
              <Submit>Создать план</Submit>
            </div>
          </form>
        </section>
      </main>
    </>
  );
}
