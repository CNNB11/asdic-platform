import { itemOr404, requirePlan, sectionOr404 } from "@/lib/access";
import { saveItem } from "@/app/actions";
import { itemTitle } from "@/method";
import { ItemForm } from "@/components/ItemForm";
import { LevelHead, NextLevels } from "@/components/LevelHead";
import { planItems } from "@/lib/data";
import { linkOptions } from "@/lib/links";

export default async function EditItemPage({ params }: PageProps<"/plans/[planId]/items/[itemId]/edit">) {
  const { planId, itemId } = await params;
  const { user, method } = await requirePlan(planId);
  const item = await itemOr404(planId, itemId);
  const { stage, section } = sectionOr404(method, item.sectionKey);
  const href = `/plans/${planId}/items/${item.id}`;
  const options = linkOptions(method, await planItems(planId), section.key, item.id);
  return (
    <div className="max-w-6xl">
      <LevelHead
        stage={stage}
        section={section}
        title={section.mode === "red" ? `Проверка и подпись: ${itemTitle(section, item.values)}` : `Правка: ${itemTitle(section, item.values)}`}
        desc={section.description}
        backHref={href}
        backLabel="Назад к записи"
      />
      <ItemForm
        section={section}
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
