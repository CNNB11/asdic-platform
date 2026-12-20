import Link from "next/link";
import { requirePlan, sectionOr404 } from "@/lib/access";
import { planSources } from "@/lib/data";
import { startDraft } from "@/app/actions";
import { capabilities } from "@/lib/ai/provider";
import { PendingNote, Submit } from "@/components/Submit";
import { ScopePicker } from "@/components/ui";
import { LevelHead } from "@/components/LevelHead";
import { Cost } from "@/components/Cost";
import { draftKind, estimate } from "@/lib/billing/tiers";

/** Запуск ИИ для уровня: черновики (жёлтый/зелёный) или три варианта решения (красный) */
export default async function SectionAiPage({ params, searchParams }: PageProps<"/plans/[planId]/s/[sectionKey]/ai">) {
  const { planId, sectionKey } = await params;
  const sp = await searchParams;
  const { method } = await requirePlan(planId);
  const { stage, section } = sectionOr404(method, sectionKey);
  const { webSearch } = await capabilities();
  const web = sp.web === "1" && webSearch && !section.ai?.approvedOnly;
  const sources = await planSources(planId);
  const red = section.mode === "red";
  const base = `/plans/${planId}`;

  const kind = draftKind(red, web);
  const cta = red ? "Получить варианты" : (section.ai?.cta ?? "Получить черновик");
  return (
    <div className="max-w-6xl">
      <LevelHead
        stage={stage}
        section={section}
        title={red ? `Варианты решения: ${section.title}` : `${section.ai?.cta ?? "Черновик"}${section.ai?.cta ? "" : `: ${section.title}`}`}
        desc={
          red
            ? "ИИ предложит три разных варианта. У каждого сначала слабые места, потом сильные и риски. Выбирать и подписывать будете вы; можно записать и свой вариант."
            : section.ai?.intro
              ? `${section.ai.intro} Вы выберете, какие записи сохранить; сохранённые нужно будет проверить.`
              : `ИИ предложит до ${section.draftLimit} записей. Вы выберете, какие сохранить; сохранённые записи нужно будет проверить.`
        }
        backHref={`${base}/${stage.key}`}
      />
      <form action={startDraft.bind(null, planId, section.key, web)} className="dcg">
        <div className="card card-p grid min-w-0 grid-cols-1 gap-6">
          <label className="grid gap-1.5">
            <span className="text-head">Указания для ИИ, необязательно</span>
            <span className="cap">Что учесть, на чём сделать акцент, чего избегать</span>
            <textarea name="guidance" rows={4} className="field" maxLength={4000} placeholder="Например: рынок Швейцарии, B2B, без рекламы в соцсетях" />
          </label>
          <ScopePicker />
        </div>
        <aside className="dcg-side">
          <div className="card card-p grid gap-3">
            <span className="lbl">Шаг ИИ</span>
            <span className="kpi text-head">{estimate(kind)} кр.</span>
            <Cost kind={kind} />
            <Submit className="btn btn-primary w-full" pending="ИИ работает…">
              {cta}
            </Submit>
            <Link href={`${base}/s/${section.key}/new`} className="btn w-full">
              Сделаю сам <small>0</small>
            </Link>
            <PendingNote text={web ? "Поиск и анализ занимают 1–3 минуты. Не закрывайте страницу." : "Обычно это занимает до минуты. Не закрывайте страницу."} />
          </div>
          <div className="card card-p grid gap-2">
            <span className="lbl">На что опирается</span>
            <p className="cap">
              {web
                ? "ИИ сначала поищет в интернете. Найденные страницы с цитатами сохранятся в источники плана."
                : sources.length
                  ? `Источники плана: ${sources.length}. Факты без цитаты из источника ИИ помечает осторожно, непроверяемые цитаты отбрасываются.`
                  : "В плане пока нет источников. ИИ будет опираться только на записи плана. Лучше загрузить материалы или выбрать поиск в интернете."}
            </p>
            <Link href={`${base}/sources`} className="link text-[14px]">
              Источники плана
            </Link>
          </div>
        </aside>
      </form>
    </div>
  );
}
