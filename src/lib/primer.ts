import type { Lang } from "@/i18n/core";

/** Пример стратегии на языке посетителя (public/primer/*.html|pdf): вымышленная компания своя для каждого языка.
 *  Пересобирается из демо-планов: scripts/demo/seed.ts, затем выгрузка документа в стиле «Тёплый». */
export const PRIMER: Record<Lang, string> = { ru: "/primer/zerno-strategiya", en: "/primer/grain-strategy", ar: "/primer/habba-strategy" };
