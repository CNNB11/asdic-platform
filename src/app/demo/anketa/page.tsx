import type { Metadata } from "next";
import Link from "next/link";
import { Dashboard } from "@/components/survey/Dashboard";
import { DEMO_RESPONSES, DEMO_SURVEY } from "@/lib/surveys/demo";
import { parseFilters } from "@/lib/surveys/stats";
import { Asdic } from "@/components/ui";

export const metadata: Metadata = { title: "Пример анкеты с результатами" };

/** Публичный пример: кабинет результатов на настоящих обезличенных ответах, без входа */
export default async function DemoSurvey({ searchParams }: PageProps<"/demo/anketa">) {
  const sp = await searchParams;
  return (
    <main className="page grid grid-cols-1 gap-6" style={{ paddingTop: 36 }}>
      <div>
        <p className="lbl">Пример · настоящие ответы, обезличены</p>
        <h1 className="mt-3 text-[28px] leading-[1.15] md:text-[38px]">{DEMO_SURVEY.title}</h1>
        <p className="prose-w mt-3">{DEMO_SURVEY.purpose}</p>
        <p className="prose-w mt-3 text-[14px]">
          Так выглядят результаты анкеты в <Asdic />: графики по каждому вопросу, фильтры и сравнение сегментов, выводы ИИ и вопросы для следующей волны. Нажмите на вариант ответа, чтобы отфильтровать выборку.
        </p>
      </div>
      <Dashboard
        survey={DEMO_SURVEY}
        rs={DEMO_RESPONSES}
        recips={[]}
        filters={parseFilters(sp.f)}
        cmp={typeof sp.cmp === "string" ? sp.cmp : undefined}
        href="/demo/anketa"
        mode="client"
      />
      <div className="banner flex-wrap justify-between">
        <span>Эти вопросы доступны шаблоном: соберите свою анкету за минуту.</span>
        <Link href="/surveys" className="btn btn-primary">
          Создать анкету
        </Link>
      </div>
      <p className="text-[13.5px]">Название заказчика, личные данные участников и их текстовые ответы в примере не показываются.</p>
    </main>
  );
}
