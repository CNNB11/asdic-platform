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
import { i18n } from "@/i18n/server";
import { trSection } from "@/i18n/method";
import { PLAN } from "@/i18n/dict/plan";
import { RECORD } from "@/i18n/dict/record";
import { AISTEP } from "@/i18n/dict/aistep";

/** Улучшение записи: по источникам или с поиском в интернете */
export default async function ItemAiPage({ params, searchParams }: PageProps<"/plans/[planId]/items/[itemId]/ai">) {
  const { planId, itemId } = await params;
  const sp = await searchParams;
  const { method } = await requirePlan(planId);
  const item = await itemOr404(planId, itemId);
  const { stage, section: sectionRu } = sectionOr404(method, item.sectionKey);
  const { t, lang } = await i18n(AISTEP, RECORD, PLAN);
  const section = trSection(sectionRu, lang);
  const { webSearch } = await capabilities();
  const web = sp.kind === "improve_web" && webSearch;
  const href = `/plans/${planId}/items/${item.id}`;
  const kind = web ? "improve_web" : "improve_sources";
  return (
    <div className="max-w-6xl">
      <LevelHead
        stage={stage}
        section={sectionRu}
        title={web ? t("Улучшить с поиском в интернете") : t("Улучшить по источникам")}
        desc={t(section.mode === "red" ? "ИИ предложит точечные правки полей с обоснованием и цитатами. Вы выберете, какие применить. После правок запись «{title}» снова потребует подписи." : "ИИ предложит точечные правки полей с обоснованием и цитатами. Вы выберете, какие применить. После правок запись «{title}» снова потребует проверки.", { title: itemTitle(section, item.values) })}
        backHref={href}
        backLabel={t("Назад к записи")}
      />
      <form action={startImprove.bind(null, planId, item.id, web)} className="dcg">
        <div className="card card-p grid min-w-0 grid-cols-1 gap-6">
          <label className="grid gap-1.5">
            <span className="text-head">{t("Что улучшить, необязательно")}</span>
            <textarea name="guidance" rows={4} className="field" maxLength={4000} placeholder={t("Например: добавить цифры по рынку, уточнить сегмент")} dir="auto" />
          </label>
          <ScopePicker t={t} />
          {lang !== "ru" && <p className="cap">{t("ИИ пока отвечает на русском языке.")}</p>}
        </div>
        <aside className="dcg-side">
          <div className="card card-p grid gap-3">
            <span className="lbl">{t("Шаг ИИ")}</span>
            <span className="kpi text-head">{t("{n} кр.", { n: estimate(kind) })}</span>
            <Cost kind={kind} />
            <Submit className="btn btn-primary w-full" pending={t("ИИ работает…")}>
              {t("Предложить улучшения")}
            </Submit>
            <Link href={`${href}/edit`} className="btn w-full">
              {t("Поправлю сам")} <small>0</small>
            </Link>
            <PendingNote text={web ? t("Поиск и анализ занимают 1–3 минуты.") : t("Обычно это занимает до минуты.")} />
          </div>
        </aside>
      </form>
    </div>
  );
}
