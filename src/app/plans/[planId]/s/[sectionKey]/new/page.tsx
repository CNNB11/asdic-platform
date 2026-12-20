import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePlan, sectionOr404 } from "@/lib/access";
import { saveItem } from "@/app/actions";
import type { OptionsResult } from "@/lib/ai/ops";
import { ItemForm } from "@/components/ItemForm";
import { LevelHead, NextLevels } from "@/components/LevelHead";
import { planItems } from "@/lib/data";
import { linkOptions } from "@/lib/links";

/** Новая запись вручную. Для красного уровня с ?op=&opt= форма заполнена выбранным вариантом ИИ. */
export default async function NewItemPage({ params, searchParams }: PageProps<"/plans/[planId]/s/[sectionKey]/new">) {
  const { planId, sectionKey } = await params;
  const sp = await searchParams;
  const { user, method } = await requirePlan(planId);
  const { stage, section } = sectionOr404(method, sectionKey);
  const base = `/plans/${planId}`;

  let values: Record<string, unknown> = {};
  for (const f of section.fields) {
    const v = sp[f.key];
    if (typeof v === "string") values[f.key] = f.type === "bool" ? v === "true" : v;
  }
  const hidden: Record<string, string> = {};
  let chosen: OptionsResult["options"][number] | null = null;
  const opId = typeof sp.op === "string" ? sp.op : "";
  if (section.mode === "red" && opId) {
    const [op] = await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, opId), eq(schema.aiOps.planId, planId)));
    if (op?.kind === "options" && op.status === "ready") {
      hidden.op = op.id;
      const i = typeof sp.opt === "string" ? Number(sp.opt) : NaN;
      const r = op.result as OptionsResult;
      if (Number.isInteger(i) && r.options[i]) {
        chosen = r.options[i];
        hidden.opt = String(i);
        values = { ...chosen.values };
      }
    }
  }

  const options = linkOptions(method, await planItems(planId), section.key);
  return (
    <div className="max-w-6xl">
      <LevelHead
        stage={stage}
        section={section}
        title={section.mode === "red" ? section.title : `Новая запись: ${section.title}`}
        desc={section.description}
        backHref={hidden.op ? `${base}/ops/${hidden.op}` : `${base}/${stage.key}`}
        backLabel={hidden.op ? "Назад к вариантам" : "Назад к этапу"}
      >
        {chosen && (
          <p className="banner max-w-3xl">
            <i className="dot dot-yellow" aria-hidden="true" />
            <span>Форма заполнена вариантом ИИ «{chosen.title}». Перед подписью перепишите поля своими словами там, где вы видите иначе. Обоснование выбора остаётся за вами.</span>
          </p>
        )}
        {hidden.op && !chosen && <p className="banner max-w-3xl">Вы записываете своё решение. Варианты ИИ сохранятся в записи как рассмотренные.</p>}
      </LevelHead>
      <ItemForm
        section={section}
        values={values}
        action={saveItem.bind(null, planId, section.key, null)}
        cancelHref={hidden.op ? `${base}/ops/${hidden.op}` : `${base}/${stage.key}`}
        hidden={hidden}
        signerName={user.name}
        linkOptions={options}
        links={chosen?.basedOn ?? []}
        aside={<NextLevels stage={stage} section={section} />}
      />
    </div>
  );
}
