import type { Metadata } from "next";
import { Fragment } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { ADVICE, LIGHT_LABEL, STAGES, stageInfo, type Light, type StageKey } from "@/lib/readiness";
import { SIGNUP_CREDITS } from "@/lib/billing/tiers";
import { TEST } from "@/i18n/dict/test";
import { i18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(TEST);
  return { title: t("Результат теста готовности · ASDIC™"), robots: { index: false } };
}

export default async function ResultPage({ params }: PageProps<"/test/r/[id]">) {
  const { id } = await params;
  const { t, L, lang } = await i18n(TEST);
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
      <SiteHeader path={`/test/r/${lead.id}`} />
      <main className="mx-auto grid max-w-4xl gap-8 px-4 py-10 md:px-6 md:py-16">
        <div className="grid gap-6 md:grid-cols-[1.15fr_1fr] md:items-start">
          <div className="grid gap-4">
            <span className="lbl">{t("Результат теста")}</span>
            <div>
              <span className="kpi text-head">{t("{n} из 100", { n: r.total })}</span>
            </div>
            <h1 className="text-[30px] leading-[36px] md:text-[38px] md:leading-[44px]">
              {allGreen ? t("Стратегия в хорошей форме") : t("Начните с этапа {letter}, «{name}»", { letter: start.title[0], name: t(start.ru) })}
            </h1>
            <p className="prose-w">
              {t("Готовых этапов: {g}, с пробелами: {y}, с большим пробелом: {r}.", { g: counts.green, y: counts.yellow, r: counts.red })}{" "}
              {allGreen
                ? t("Самое ценное для вас сейчас: регулярная сверка факта с целью и журнал решений.")
                : startLight === "red"
                  ? t("Этапы ASDIC™ идут по порядку, поэтому начинать стоит с первого, где большой пробел.")
                  : t("Этапы ASDIC™ идут по порядку, поэтому начинать стоит с первого, где есть пробелы.")}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href={next} className="btn btn-primary btn-lg">
                {t("Сохранить и начать план")}
              </Link>
              <Link href={L("/") + "#example"} className="btn btn-lg">{t("Пример стратегии")}</Link>
            </div>
          </div>
          <div className="card card-p grid gap-4">
            <h3>{t("Готовность по этапам")}</h3>
            <div className="hb" role="img" aria-label={r.stages.map((x) => t("{name}: {v} из 100", { name: t(stageInfo(x.key).ru), v: x.score * 25 })).join(", ")}>
              {STAGES.map((s) => {
                const st = r.stages.find((x) => x.key === s.key)!;
                const v = st.score * 25;
                return (
                  <Fragment key={s.key}>
                    <span>{t(s.ru)}</span>
                    <i style={{ "--v": `${v}%` } as React.CSSProperties} title={t("{name}: {v} из 100", { name: t(s.ru), v })} />
                    <b>{v}</b>
                  </Fragment>
                );
              })}
            </div>
            <p className="cap">{t("Столбики сравнивают этапы между собой, по 100 баллов на этап.")}</p>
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
                    <h3 className="text-[20px] leading-[28px]">{t(s.ru)}</h3>
                    <span className="cap">{t(s.question)}</span>
                  </div>
                  <span className={`chip ${isStart ? "text-head" : ""}`}>{isStart ? t("Начать отсюда") : t(LIGHT_LABEL[light])}</span>
                </div>
                <p>{t(ADVICE[s.key as StageKey][light])}</p>
              </li>
            );
          })}
        </ol>

        <div className="card card-p grid gap-3">
          <h3>{t("Что будет после регистрации")}</h3>
          <p>
            {t("Вы создадите план с точками A и B и сразу попадёте в этап «{name}». ИИ предложит черновики, вы проверите их и подпишете решения, которые остаются за человеком. Регистрация бесплатная, на старте {n} кредитов.", { name: t(start.ru), n: SIGNUP_CREDITS })}
          </p>
          {lang !== "ru" && <p className="cap">{t("В кабинете на вашем языке уже работают меню, главная, планы, клиенты, настройки и весь план стратегии: этапы, записи, проверка, документы, контроль и команда. Из инструментов уже переведены анкеты, калькулятор цели, визуалы и контент; светофор решений и оплата пока на русском.")}</p>}
          <div>
            <Link href={next} className="btn">{t("Начать бесплатно")}</Link>
          </div>
        </div>
        <p className="cap">{t("Результат сохранён по этой ссылке. Тест показывает картину по вашим ответам и не заменяет разбор с экспертом.")}</p>
      </main>
      <SiteFooter />
    </>
  );
}
