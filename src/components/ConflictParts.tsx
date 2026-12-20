import Link from "next/link";
import type { schema } from "@/db";
import { displayValue, findSection, hasSection, itemTitle, type Method } from "@/method";
import { levelCode } from "./LevelHead";

/** Одна сторона противоречия: где записано, какое поле и что в нём сейчас */
export function Side({ x }: { x: ReturnType<typeof describe> }) {
  return (
    <div className="draft-ok min-w-0">
      <div className="lbl">
        {x.where}
        {x.code ? ` · ${x.code}` : ""}
      </div>
      <div className="cap mt-1">{x.label}</div>
      <div className="mt-2 whitespace-pre-wrap break-words text-head">{x.value || "—"}</div>
      {x.href && (
        <Link href={x.href} className="link cap mt-2 inline-block">
          Открыть запись
        </Link>
      )}
    </div>
  );
}

export function describe(method: Method, plan: { id: string; pointA: string; pointB: string; company: string }, items: (typeof schema.items.$inferSelect)[], x: { itemId: string; field: string; value: string }) {
  if (x.itemId === "plan") {
    const where = x.field === "pointA" ? "Точка A" : x.field === "pointB" ? "Точка B" : "Профиль компании";
    const value = x.field === "pointA" ? plan.pointA : x.field === "pointB" ? plan.pointB : plan.company;
    return { where, code: "", label: "профиль компании", value, href: `/plans/${plan.id}/profile`, editHref: `/plans/${plan.id}/profile`, red: false };
  }
  const it = items.find((i) => i.id === x.itemId);
  if (!it || !hasSection(method, it.sectionKey)) return { where: it ? "Запись глубокой стратегии" : "Запись удалена", code: "", label: x.field, value: x.value, href: undefined, editHref: undefined, red: false };
  const { stage, section } = findSection(method, it.sectionKey);
  const f = section.fields.find((ff) => ff.key === x.field);
  return {
    where: `${section.title}: ${itemTitle(section, it.values).slice(0, 50)}`,
    code: levelCode(stage, section),
    label: f?.label ?? x.field,
    value: f ? displayValue(section, x.field, it.values[x.field]) : String(it.values[x.field] ?? ""),
    href: `/plans/${it.planId}/items/${it.id}`,
    editHref: `/plans/${it.planId}/items/${it.id}/edit#f_${x.field}`,
    red: section.mode === "red",
  };
}
