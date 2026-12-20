import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { ADVICE, LIGHT_LABEL, STAGES, stageInfo, type Light, type StageKey } from "@/lib/readiness";

export const metadata: Metadata = { title: "Результат теста готовности · ASDIC™", robots: { index: false } };

const DOT: Record<Light, string> = { green: "dot-green", yellow: "dot-yellow", red: "dot-red" };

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
      <main className="mx-auto grid max-w-3xl gap-10 px-4 py-10 md:py-16">
        <div className="grid gap-4">
          <span className="cap">Результат теста</span>
          <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">
            {allGreen ? "Стратегия в хорошей форме" : `Начинайте с этапа ${start.title}`}
          </h1>
          <p className="prose-w">
            Готовность {r.total}%. Зелёных этапов: {counts.green}, с пробелами: {counts.yellow}, красных: {counts.red}.{" "}
            {allGreen
              ? "Самое ценное для вас сейчас — регулярная сверка факта с целью и журнал решений."
              : `Этапы ASDIC™ идут по порядку, поэтому начинать стоит с первого, где ${startLight === "red" ? "красный" : "есть пробелы"}: ${start.title} · ${start.ru}.`}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link href={next} className="btn btn-primary px-5 py-3 text-[16px]">
              Начать бесплатно с этапа {start.title}
            </Link>
            <Link href="/#example" className="btn px-5 py-3 text-[16px]">Посмотреть пример стратегии</Link>
          </div>
        </div>

        <ol className="grid gap-3">
          {STAGES.map((s) => {
            const st = r.stages.find((x) => x.key === s.key)!;
            const light = st.light as Light;
            const isStart = s.key === r.start && !allGreen;
            return (
              <li key={s.key} className="card grid gap-3 p-5" style={isStart ? { borderColor: "var(--head)" } : undefined}>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <i className={`dot ${DOT[light]}`} style={{ width: 12, height: 12 }} />
                    <span className="cap">{s.num}</span>
                    <h3 className="text-[20px] leading-[28px]">
                      {s.title} <span className="text-muted">· {s.ru}</span>
                    </h3>
                  </div>
                  <span className="chip">{isStart ? "Начать отсюда" : LIGHT_LABEL[light]}</span>
                </div>
                <p>{ADVICE[s.key as StageKey][light]}</p>
              </li>
            );
          })}
        </ol>

        <div className="card grid gap-3 p-5 md:p-6">
          <h3>Что будет после регистрации</h3>
          <p>
            Вы создадите план с точками A и B и сразу попадёте в этап {start.title}. ИИ предложит черновики, вы проверите жёлтое и подпишете красное. Регистрация бесплатная, на старте 30 кредитов.
          </p>
          <div>
            <Link href={next} className="btn btn-primary">Начать бесплатно</Link>
          </div>
        </div>
        <p className="cap">Результат сохранён по этой ссылке. Тест показывает картину по вашим ответам и не заменяет разбор с экспертом.</p>
      </main>
      <SiteFooter />
    </>
  );
}
