import type { Metadata } from "next";
import { ASDIC } from "@/method/asdic";
import { Classifier } from "@/components/Classifier";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { Asdic } from "@/components/ui";

export const metadata: Metadata = {
  title: "Светофор решений ASDIC™",
  description: "Четыре вопроса, чтобы понять, что можно поручить ИИ, а что решает человек.",
};

/** Бесплатный классификатор задач: открыт без входа */
export default function ClassifyPage() {
  const redList = ASDIC.stages.map((s) => ({ stage: s.title, items: s.sections.filter((x) => x.mode === "red").map((x) => x.title) })).filter((s) => s.items.length);
  return (
    <>
      <SiteHeader />
      <main className="mx-auto grid max-w-3xl grid-cols-1 gap-8 px-4 py-10 md:py-16">
      <div className="grid grid-cols-1 gap-3">
        <span className="lbl">Бесплатно · без регистрации</span>
        <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">Светофор решений</h1>
        <p className="prose-w">
          Что можно отдать ИИ, а что должен решать человек. Цвет зависит не от сложности задачи, а от цены ошибки, которую никто не заметил. Ответьте на четыре вопроса о своей задаче.
        </p>
      </div>
      <Classifier redList={redList} />
      <p className="cap">
        Правила светофора в методе <Asdic /> пока черновик и проверяются на живых проектах.
      </p>
      </main>
      <SiteFooter />
    </>
  );
}
