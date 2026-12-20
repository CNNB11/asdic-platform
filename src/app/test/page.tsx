import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { ReadinessTest } from "@/components/ReadinessTest";
import { TEST } from "@/i18n/dict/test";
import { altLangs, i18n } from "@/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  const { t, lang } = await i18n(TEST);
  return {
    title: t("Насколько готова ваша стратегия? · ASDIC™"),
    description: t("10 вопросов по пяти этапам ASDIC™: оценка по каждому этапу и место, с которого стоит начать."),
    alternates: altLangs(lang, "/test"),
  };
}

/** Тест готовности стратегии: открыт без входа */
export default async function TestPage() {
  const { t } = await i18n(TEST);
  return (
    <>
      <SiteHeader path="/test" />
      <main className="mx-auto grid max-w-2xl gap-8 px-4 py-10 md:py-16">
        <div className="grid gap-3">
          <span className="lbl">{t("Бесплатный тест · 3 минуты · без регистрации")}</span>
          <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">{t("Насколько готова ваша стратегия?")}</h1>
          <p className="prose-w">
            {t("Десять вопросов, по два на каждый этап: Анализ, Стратегия, Дизайн, Взаимодействие и Контроль. Отвечайте как есть, а не как хотелось бы: результат покажет, с какого этапа начинать.")}
          </p>
        </div>
        <ReadinessTest />
      </main>
      <SiteFooter />
    </>
  );
}
