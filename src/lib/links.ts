import { findSection, hasSection, itemTitle, type Method } from "@/method";

/** Записи плана, на которые может опираться запись: всё, что до неё по методу, и её этап */
export function linkOptions(method: Method, items: { id: string; sectionKey: string; values: Record<string, unknown> }[], sectionKey: string, excludeId?: string) {
  const order = method.stages.flatMap((s) => s.sections.map((x) => x.key));
  const pos = order.indexOf(sectionKey);
  const stageKeys = new Set(findSection(method, sectionKey).stage.sections.map((x) => x.key));
  return items
    .filter((i) => i.id !== excludeId && hasSection(method, i.sectionKey) && (order.indexOf(i.sectionKey) <= pos || stageKeys.has(i.sectionKey)))
    .sort((a, b) => order.indexOf(a.sectionKey) - order.indexOf(b.sectionKey))
    .map((i) => {
      const sec = findSection(method, i.sectionKey).section;
      return { id: i.id, title: itemTitle(sec, i.values).slice(0, 90), level: sec.title };
    });
}
