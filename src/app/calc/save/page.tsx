import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";
import { createPlan } from "@/app/actions";
import { TopBar } from "@/components/TopBar";
import { Submit } from "@/components/Submit";
import { CALC_KEYS } from "@/lib/goalMath";
import { i18n } from "@/i18n/server";
import { CALC } from "@/i18n/dict/calc";

/** Перенос расчёта из открытого калькулятора в план: выбрать план или создать новый, потом подписать решение «Расчёт цели» */
export default async function CalcSavePage({ searchParams }: PageProps<"/calc/save">) {
  const sp = await searchParams;
  const { t } = await i18n(CALC);
  const q = new URLSearchParams();
  for (const k of CALC_KEYS) if (typeof sp[k] === "string" && sp[k]) q.set(k, sp[k] as string);
  const query = q.toString();
  const user = await currentUser();
  if (!user) redirect(`/signup?next=${encodeURIComponent(`/calc/save?${query}`)}`);
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const after = `/s/goal_math/new?${query}`;
  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <Link href={`/calc?${query}`} className="hidden sm:inline">
            {t("Калькулятор цели")}
          </Link>
          <span className="dim hidden sm:inline">/</span>
          <b className="truncate">{t("Сохранить в план")}</b>
        </div>
      </TopBar>
      <main className="page page-narrow grid grid-cols-1 gap-6">
        <div className="grid grid-cols-1 gap-3">
          <h1 className="text-[32px] leading-[38px]">{t("В какой план сохранить расчёт?")}</h1>
          <p className="prose-w">
            {t("Расчёт ляжет в этап «Стратегия», уровень «Расчёт цели». Это решение человека: перед сохранением проверьте цифры и подпишите. Из расчёта потом одной кнопкой делаются цели по выручке, заявкам и продажам.")}
          </p>
        </div>
        {plans.length > 0 && (
          <section className="card card-p">
            <span className="lbl">{t("Ваши планы")}</span>
            <ul className="lvs !mb-0">
              {plans.map((p) => (
                <li key={p.id}>
                  <Link href={`/plans/${p.id}${after}`} className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-2">
                    <span className="min-w-0 text-head" dir="auto">
                      {p.title}
                      {p.client ? <span className="mut"> · <bdi>{p.client}</bdi></span> : null}
                    </span>
                    <span className="btn btn-sm shrink-0">{t("Сохранить сюда")}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="card card-p">
          <span className="lbl">{plans.length ? t("Или новый план") : t("Новый план")}</span>
          <p className="mt-2 text-text">{t("Расчёт откроется сразу. Профиль компании заполните позже, перед работой с ИИ.")}</p>
          <form action={createPlan} className="mt-5 grid grid-cols-1 gap-4">
            <input type="hidden" name="after" value={after} />
            <label className="grid grid-cols-1 gap-1.5">
              <span className="text-head">{t("Название плана")}</span>
              <input name="title" className="field" placeholder={t("Например: Рост продаж 2027")} dir="auto" required />
            </label>
            <div>
              <Submit>{t("Создать план")}</Submit>
            </div>
          </form>
        </section>
      </main>
    </>
  );
}
