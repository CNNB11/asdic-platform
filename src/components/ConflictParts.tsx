import Link from "next/link";
import type { schema } from "@/db";
import { displayValue, findSection, hasSection, itemTitle, type Method } from "@/method";

export function Side({ x }: { x: ReturnType<typeof describe> }) {
  return (
    <div className="rounded-lg border border-line p-3">
      <div className="cap">
        {x.where} · {x.label}
      </div>
      <div className="mt-1 whitespace-pre-wrap text-head">{x.value || "—"}</div>
      {x.href && (
        <Link href={x.href} className="link cap">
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
    return { where, label: "профиль компании", value, href: `/plans/${plan.id}/profile`, editHref: `/plans/${plan.id}/profile`, red: false };
  }
  const it = items.find((i) => i.id === x.itemId);
  if (!it || !hasSection(method, it.sectionKey)) return { where: it ? "Запись глубокой стратегии" : "Запись удалена", label: x.field, value: x.value, href: undefined, editHref: undefined, red: false };
  const { section } = findSection(method, it.sectionKey);
  const f = section.fields.find((ff) => ff.key === x.field);
  return {
    where: `${section.title}: ${itemTitle(section, it.values).slice(0, 50)}`,
    label: f?.label ?? x.field,
    value: f ? displayValue(section, x.field, it.values[x.field]) : String(it.values[x.field] ?? ""),
    href: `/plans/${it.planId}/items/${it.id}`,
    editHref: `/plans/${it.planId}/items/${it.id}/edit#f_${x.field}`,
    red: section.mode === "red",
  };
}
