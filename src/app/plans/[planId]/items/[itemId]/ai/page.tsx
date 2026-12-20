import Link from "next/link";
import { LevelHead } from "@/components/LevelHead";
import { estimate } from "@/lib/billing/tiers";
import { itemOr404, requirePlan, sectionOr404 } from "@/lib/access";
import { startImprove } from "@/app/actions";
import { capabilities } from "@/lib/ai/provider";
import { itemTitle } from "@/method";
import { PendingNote, Submit } from "@/components/Submit";
import { ScopePicker } from "@/components/ui";
import { Cost } from "@/components/Cost";

/** Улучшение записи: по источникам или с поиском в интернете */
export default async function ItemAiPage({ params, searchParams }: PageProps<"/plans/[planId]/items/[itemId]/ai">) {
  const { planId, itemId } = await params;
  const sp = await searchParams;
  const { method } = await requirePlan(planId);
  const item = await itemOr404(planId, itemId);
  const { stage, section } = sectionOr404(method, item.sectionKey);
  const { webSearch } = await capabilities();
  const web = sp.kind === "improve_web" && webSearch;
  const href = `/plans/${planId}/items/${item.id}`;
  const kind = web ? "improve_web" : "improve_sources";
  return (
    <div className="max-w-6xl">
      <LevelHead
        stage={stage}
        section={section}
        title={web ? "Улучшить с поиском в интернете" : "Улучшить по источникам"}
        desc={`ИИ предложит точечные правки полей с обоснованием и цитатами. Вы выберете, какие применить. После правок запись «${itemTitle(section, item.values)}» снова потребует ${section.mode === "red" ? "подписи" : "проверки"}.`}
        backHref={href}
        backLabel="Назад к записи"
      />
      <form action={startImprove.bind(null, planId, item.id, web)} className="dcg">
        <div className="card card-p grid min-w-0 grid-cols-1 gap-6">
          <label className="grid gap-1.5">
            <span className="text-head">Что улучшить, необязательно</span>
            <textarea name="guidance" rows={4} className="field" maxLength={4000} placeholder="Например: добавить цифры по рынку, уточнить сегмент" />
          </label>
          <ScopePicker />
        </div>
        <aside className="dcg-side">
          <div className="card card-p grid gap-3">
            <span className="lbl">Шаг ИИ</span>
            <span className="kpi text-head">{estimate(kind)} кр.</span>
            <Cost kind={kind} />
            <Submit className="btn btn-primary w-full" pending="ИИ работает…">
              Предложить улучшения
            </Submit>
            <Link href={`${href}/edit`} className="btn w-full">
              Поправлю сам <small>0</small>
            </Link>
            <PendingNote text={web ? "Поиск и анализ занимают 1–3 минуты." : "Обычно это занимает до минуты."} />
          </div>
        </aside>
      </form>
    </div>
  );
}
