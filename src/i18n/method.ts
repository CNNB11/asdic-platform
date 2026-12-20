import "server-only";
import type { Section } from "@/method";
import { makeT, type Lang } from "./core";
import { METHOD } from "./dict/method";

/**
 * Уровень метода на языке страницы: название, подписи полей, варианты выбора и подсказки.
 * Метод в коде остаётся русским, перевод подставляется при показе; ключи полей и сохранённые значения не меняются.
 * Словарь метода большой, поэтому переводит сервер: в браузер (форма записи) уходит уже готовый уровень.
 */
export function trSection(section: Section, lang: Lang): Section {
  if (lang === "ru") return section;
  const tm = makeT(lang, METHOD);
  const opt = (s?: string) => (s ? tm(s) : s);
  return {
    ...section,
    title: tm(section.title),
    description: tm(section.description),
    itemLabel: tm(section.itemLabel),
    itemLabelPlural: tm(section.itemLabelPlural),
    fields: section.fields.map((f) => ({ ...f, label: tm(f.label), help: opt(f.help), placeholder: opt(f.placeholder), options: f.options?.map((o) => ({ ...o, label: tm(o.label) })) })),
    requirements: section.requirements.map((r) => ({ ...r, label: tm(r.label) })),
    manualVariants: section.manualVariants?.map((v) => ({ ...v, label: tm(v.label) })),
    ai: section.ai ? { ...section.ai, cta: opt(section.ai.cta), intro: opt(section.ai.intro) } : section.ai,
  };
}
