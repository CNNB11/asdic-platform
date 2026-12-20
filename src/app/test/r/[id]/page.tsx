import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { ADVICE, LIGHT_LABEL, STAGES, stageInfo, type Light, type StageKey } from "@/lib/readiness";
import { SIGNUP_CREDITS } from "@/lib/billing/tiers";

export const metadata: Metadata = { title: "Результат теста готовности · ASDIC™", robots: { index: false } };

export default async function ResultPage({ params }: PageProps<"/test/r/[id]">) {
  const { id } = await params;
  const [lead] = await db.select().from(schema.leads).where(eq(schema.leads.id, id));
  if (!lead) notFound();
  const r = lead.result;
  const start = stageInfo(r.start);
  const startLight = r.stages.find((s) => s.key === r.start)?.light as Light | undefined;
  const allGreen = r.stages.every((s) => s.light === "green");
  const counts = { green: 0, yellow: 0, red: 0 } as Record<Light, number>;
  r.stages.forEach((s) => (counts[s.light as Light] += 1));
  const next = `/start?r=${lead.id}`;
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-4xl gap-8 px-4 py-10 md:px-6 md:py-16">
        <div className="grid gap-6 md:grid-cols-[1.15fr_1fr] md:items-start">
          <div className="grid gap-4">
            <span className="lbl">Результат теста</span>
            <div>
              <span className="kpi text-head">{r.total} из 100</span>
            </div>
            <h1 className="text-[30px] leading-[36px] md:text-[38px] md:leading-[44px]">
              {allGreen ? "Стратегия в хорошей форме" : `Начните с этапа ${start.title[0]}, «${start.ru}»`}
            </h1>
            <p className="prose-w">
              Готовых этапов: {counts.green}, с пробелами: {counts.yellow}, с большим пробелом: {counts.red}.{" "}
              {allGreen
                ? "Самое ценное для вас сейчас: регулярная сверка факта с целью и журнал решений."
                : `Этапы ASDIC™ идут по порядку, поэтому начинать стоит с первого, где ${startLight === "red" ? "большой пробел" : "есть пробелы"}.`}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={next} className="btn btn-primary btn-lg">
                Сохранить и начать план
              </Link>
              <Link href="/#example" className="btn btn-lg">Пример стратегии</Link>
            </div>
          </div>
          <div className="card card-p grid gap-4">
            <h3>Готовность по этапам</h3>
            <div className="hb" role="img" aria-label={r.stages.map((x) => `${stageInfo(x.key).ru}: ${x.score * 25} из 100`).join(", ")}>
              {STAGES.map((s) => {
                const st = r.stages.find((x) => x.key === s.key)!;
                const v = st.score * 25;
                return (
                  <Fragment key={s.key}>
                    <span>{s.ru}</span>
                    <i style={{ "--v": `${v}%` } as React.CSSProperties} title={`${s.ru}: ${v} из 100`} />
                    <b>{v}</b>
                  </Fragment>
                );
              })}
            </div>
            <p className="cap">Столбики сравнивают этапы между собой, по 100 баллов на этап.</p>
          </div>
        </div>

        <ol className="grid gap-3">
          {STAGES.map((s) => {
            const st = r.stages.find((x) => x.key === s.key)!;
            const light = st.light as Light;
            const isStart = s.key === r.start && !allGreen;
            return (
              <li key={s.key} className="card grid gap-3 p-5" style={isStart ? { borderColor: "var(--head)", boxShadow: "inset 0 0 0 1px var(--head)" } : undefined}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-baseline gap-3">
                    <span className="lbl">{s.title[0]}</span>
                    <h3 className="text-[20px] leading-[28px]">{s.ru}</h3>
                    <span className="cap">{s.question}</span>
                  </div>
                  <span className={`chip ${isStart ? "text-head" : ""}`}>{isStart ? "Начать отсюда" : LIGHT_LABEL[light]}</span>
                </div>
                <p>{ADVICE[s.key as StageKey][light]}</p>
              </li>
            );
          })}
        </ol>

        <div className="card card-p grid gap-3">
          <h3>Что будет после регистрации</h3>
          <p>
            Вы создадите план с точками A и B и сразу попадёте в этап «{start.ru}». ИИ предложит черновики, вы проверите их и подпишете решения, которые остаются за человеком. Регистрация бесплатная, на старте {SIGNUP_CREDITS} кредитов.
          </p>
          <div>
            <Link href={next} className="btn">Начать бесплатно</Link>
          </div>
        </div>
        <p className="cap">Результат сохранён по этой ссылке. Тест показывает картину по вашим ответам и не заменяет разбор с экспертом.</p>
      </main>
      <SiteFooter />
    </>
  );
}
