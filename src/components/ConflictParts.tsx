import Link from "next/link";
import type { schema } from "@/db";
import { displayValue, findSection, hasSection, itemTitle, type Method } from "@/method";
import { levelCode } from "./LevelHead";
import type { Lang, T } from "@/i18n/core";
import { trSection } from "@/i18n/method";

const asIs: T = (ru) => ru;

/** Одна сторона противоречия: где записано, какое поле и что в нём сейчас */
export function Side({ x, t = asIs }: { x: ReturnType<typeof describe>; t?: T }) {
  return (
    <div className="draft-ok min-w-0">
      <div className="lbl">
        <bdi>{x.where}</bdi>
        {x.code ? (
          <>
            {" · "}
            <bdi>{x.code}</bdi>
          </>
        ) : (
          ""
        )}
      </div>
      <div className="cap mt-1">{x.label}</div>
      <div className="mt-2 whitespace-pre-wrap break-words text-head" dir="auto">
        {x.value || "—"}
      </div>
      {x.href && (
        <Link href={x.href} className="link cap mt-2 inline-block">
          {t("Открыть запись")}
        </Link>
      )}
    </div>
  );
}

export function describe(method: Method, plan: { id: string; pointA: string; pointB: string; company: string }, items: (typeof schema.items.$inferSelect)[], x: { itemId: string; field: string; value: string }, t: T = asIs, lang: Lang = "ru") {
  if (x.itemId === "plan") {
    const where = x.field === "pointA" ? t("Точка A") : x.field === "pointB" ? t("Точка B") : t("Профиль компании");
    const value = x.field === "pointA" ? plan.pointA : x.field === "pointB" ? plan.pointB : plan.company;
    return { where, code: "", label: t("профиль компании"), value, href: `/plans/${plan.id}/profile`, editHref: `/plans/${plan.id}/profile`, red: false };
  }
  const it = items.find((i) => i.id === x.itemId);
  if (!it || !hasSection(method, it.sectionKey)) return { where: it ? t("Запись глубокой стратегии") : t("Запись удалена"), code: "", label: x.field, value: x.value, href: undefined, editHref: undefined, red: false };
  const { stage, section: sectionRu } = findSection(method, it.sectionKey);
  const section = trSection(sectionRu, lang);
  const f = section.fields.find((ff) => ff.key === x.field);
  return {
    // Название записи изолировано (FSI…PDI): дата «2027-03-31» в арабской строке иначе читается задом наперёд
    where: `${section.title}: \u2068${itemTitle(section, it.values).slice(0, 50)}\u2069`,
    code: levelCode(stage, sectionRu),
    label: f?.label ?? x.field,
    value: f ? displayValue(section, x.field, it.values[x.field], lang) : String(it.values[x.field] ?? ""),
    href: `/plans/${it.planId}/items/${it.id}`,
    editHref: `/plans/${it.planId}/items/${it.id}/edit#f_${x.field}`,
    red: section.mode === "red",
  };
}
