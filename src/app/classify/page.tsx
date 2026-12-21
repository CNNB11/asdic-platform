import type { Metadata } from "next";
import { ASDIC } from "@/method/asdic";
import { Classifier } from "@/components/Classifier";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { Asdic } from "@/components/ui";
import { i18n } from "@/i18n/server";
import { rich } from "@/i18n/rich";
import { makeT } from "@/i18n/core";
import { CLS } from "@/i18n/dict/classify";
import { METHOD } from "@/i18n/dict/method";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(CLS);
  return {
    title: t("Светофор решений ASDIC™"),
    description: t("Четыре вопроса, чтобы понять, что можно поручить ИИ, а что решает человек."),
  };
}

/** Бесплатный классификатор задач: открыт без входа */
export default async function ClassifyPage() {
  const { t, lang } = await i18n(CLS);
  const tm = makeT(lang, METHOD);
  const redList = ASDIC.stages.map((s) => ({ stage: tm(s.title), items: s.sections.filter((x) => x.mode === "red").map((x) => tm(x.title)) })).filter((s) => s.items.length);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-3xl grid-cols-1 gap-8 px-4 py-10 md:py-16">
      <div className="grid grid-cols-1 gap-3">
        <span className="lbl">{t("Бесплатно · без регистрации")}</span>
        <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">{t("Светофор решений")}</h1>
        <p className="prose-w">
          {t("Что можно отдать ИИ, а что должен решать человек. Цвет зависит не от сложности задачи, а от цены ошибки, которую никто не заметил. Ответьте на четыре вопроса о своей задаче.")}
        </p>
      </div>
      <Classifier redList={redList} />
      <p className="cap">
        {rich(t("Правила светофора в методе {m} пока черновик и проверяются на живых проектах."), { m: <Asdic /> })}
      </p>
      </main>
      <SiteFooter />
    </>
  );
}
