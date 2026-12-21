import { itemOr404, requirePlan, sectionOr404 } from "@/lib/access";
import { saveItem } from "@/app/actions";
import { itemTitle } from "@/method";
import { ItemForm } from "@/components/ItemForm";
import { LevelHead, NextLevels } from "@/components/LevelHead";
import { planItems } from "@/lib/data";
import { linkOptions } from "@/lib/links";
import { i18n } from "@/i18n/server";
import { makeT } from "@/i18n/core";
import { trSection } from "@/i18n/method";
import { PLAN } from "@/i18n/dict/plan";
import { RECORD } from "@/i18n/dict/record";
import { METHOD } from "@/i18n/dict/method";

export default async function EditItemPage({ params }: PageProps<"/plans/[planId]/items/[itemId]/edit">) {
  const { planId, itemId } = await params;
  const { user, method } = await requirePlan(planId);
  const item = await itemOr404(planId, itemId);
  const { stage, section } = sectionOr404(method, item.sectionKey);
  const href = `/plans/${planId}/items/${item.id}`;
  const { t, lang } = await i18n(RECORD, PLAN);
  const tm = makeT(lang, METHOD);
  const sec = trSection(section, lang);
  const options = linkOptions(method, await planItems(planId), section.key, item.id).map((o) => ({ ...o, level: tm(o.level) }));
  return (
    <div className="max-w-6xl">
      <LevelHead
        stage={stage}
        section={section}
        title={section.mode === "red" ? t("Проверка и подпись: {title}", { title: itemTitle(sec, item.values) }) : t("Правка: {title}", { title: itemTitle(sec, item.values) })}
        desc={sec.description}
        backHref={href}
        backLabel={t("Назад к записи")}
      />
      <ItemForm
        section={sec}
        values={item.values}
        action={saveItem.bind(null, planId, section.key, item.id)}
        cancelHref={href}
        signerName={user.name}
        confirmedBy={item.decision?.confirmedBy}
        linkOptions={options}
        links={item.links ?? []}
        aside={<NextLevels stage={stage} section={section} />}
      />
    </div>
  );
}
