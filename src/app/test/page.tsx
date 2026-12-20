import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { ReadinessTest } from "@/components/ReadinessTest";

export const metadata: Metadata = {
  title: "Насколько готова ваша стратегия? · ASDIC™",
  description: "10 вопросов по пяти этапам ASDIC™: оценка по каждому этапу и место, с которого стоит начать.",
};

/** Тест готовности стратегии: открыт без входа */
export default function TestPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-2xl gap-8 px-4 py-10 md:py-16">
        <div className="grid gap-3">
          <span className="lbl">Бесплатный тест · 3 минуты · без регистрации</span>
          <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Насколько готова ваша стратегия?</h1>
          <p className="prose-w">
            Десять вопросов, по два на каждый этап: Анализ, Стратегия, Дизайн, Взаимодействие и Контроль. Отвечайте как есть, а не как хотелось бы: результат покажет, с какого этапа начинать.
          </p>
        </div>
        <ReadinessTest />
      </main>
      <SiteFooter />
    </>
  );
}
