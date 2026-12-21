import "server-only";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { findSection, hasSection, type Method } from "@/method";

type Item = typeof schema.items.$inferSelect;

export interface ItemCheck {
  /** Ключ проверки: по нему человек отклоняет её с причиной */
  key: string;
  /** required — блокирует закрытие этапа, пока не исправлено или не отклонено с причиной */
  level: "required" | "optional";
  title: string;
  detail: string;
  /** То же пояснение шаблоном с подстановками: по нему страница показывает его на своём языке */
  tpl?: { key: string; vars: Record<string, string | number> };
  /** Можно ли отклонить с причиной. Неутверждённую запись нельзя: её надо утвердить или исправить */
  dismissable: boolean;
  dismissed?: { reason: string; by: string; at: string };
}

/** Сколько записей этапа может держаться на одном источнике без пометки */
const OVERUSE = 4;

/**
 * Проверки записей: что мешает считать запись проверенной.
 * - неутверждённая запись ИИ (обязательная, исправляется только утверждением);
 * - цитаты нет на странице источника (обязательная);
 * - запись этапа с проверкой фактов без единого источника — это предположение (обязательная, можно отклонить с причиной);
 * - страница источника не открылась (необязательная);
 * - один источник подтверждает слишком много записей этапа (необязательная).
 */
export async function itemChecks(method: Method, items: Item[]): Promise<Map<string, ItemCheck[]>> {
  const mine = items.filter((i) => hasSection(method, i.sectionKey));
  const ids = mine.map((i) => i.id);
  const cites = ids.length
    ? await db
        .select({ c: schema.citations, title: schema.sources.title, url: schema.sources.url })
        .from(schema.citations)
        .innerJoin(schema.sources, eq(schema.sources.id, schema.citations.sourceId))
        .where(inArray(schema.citations.itemId, ids))
    : [];
  const out = new Map<string, ItemCheck[]>();
  // На скольких записях каждого этапа держится источник
  const useBy = new Map<string, Set<string>>();
  for (const { c } of cites) {
    const it = mine.find((i) => i.id === c.itemId);
    if (!it) continue;
    const k = `${findSection(method, it.sectionKey).stage.key}:${c.sourceId}`;
    if (!useBy.has(k)) useBy.set(k, new Set());
    useBy.get(k)!.add(it.id);
  }
  for (const it of mine) {
    const { stage, section } = findSection(method, it.sectionKey);
    const red = section.mode === "red";
    const list: ItemCheck[] = [];
    if (it.reviewStatus === "unreviewed")
      list.push({
        key: "unreviewed",
        level: "required",
        title: red ? "Решение не подписано" : "Запись не утверждена человеком",
        detail: red ? "Проверьте варианты и подпишите решение." : "Запись сделал ИИ. Сверьте её с цитатами и утвердите или исправьте.",
        dismissable: false,
      });
    const own = cites.filter((x) => x.c.itemId === it.id);
    for (const { c, title } of own) {
      if (c.pageStatus === "not_found")
        list.push({
          key: `quote:${c.id}`,
          level: "required",
          title: "Цитаты нет на странице источника",
          detail: `«${c.quote.slice(0, 160)}» не нашлась на странице «${title}». Возможно, страница изменилась или цитата неточная.`,
          tpl: { key: "«{quote}» не нашлась на странице «{title}». Возможно, страница изменилась или цитата неточная.", vars: { quote: c.quote.slice(0, 160), title } },
          dismissable: true,
        });
      else if (c.pageStatus === "unreachable")
        list.push({
          key: `page:${c.id}`,
          level: "optional",
          title: "Страница источника не открылась",
          detail: `«${title}» не удалось открыть для проверки цитаты. Откройте ссылку сами.`,
          tpl: { key: "«{title}» не удалось открыть для проверки цитаты. Откройте ссылку сами.", vars: { title } },
          dismissable: true,
        });
    }
    const needsEvidence = section.fields.some((f) => f.evidence === "recommended");
    if (stage.factCheck && !red && needsEvidence && own.length === 0)
      list.push({
        key: "assumption",
        level: "required",
        title: "Предположение: нет ни одного источника",
        detail: "Утверждения записи ничем не подтверждены. Добавьте источник или объясните, откуда это известно (например, данные вашей CRM).",
        dismissable: true,
      });
    const srcs = [...new Set(own.map((x) => x.c.sourceId))];
    for (const sid of srcs) {
      const n = useBy.get(`${stage.key}:${sid}`)?.size ?? 0;
      if (n > OVERUSE)
        list.push({
          key: `overuse:${sid}`,
          level: "optional",
          title: "Один источник держит много записей",
          detail: `«${own.find((x) => x.c.sourceId === sid)?.title}» подтверждает ${n} записей этапа. Стоит найти второй независимый источник.`,
          tpl: { key: "«{title}» подтверждает {n} записей этапа. Стоит найти второй независимый источник.", vars: { title: own.find((x) => x.c.sourceId === sid)?.title ?? "", n } },
          dismissable: true,
        });
    }
    for (const ch of list) {
      const d = it.dismissed?.[ch.key];
      if (d && ch.dismissable) ch.dismissed = d;
    }
    out.set(it.id, list);
  }
  return out;
}

/** Открытые обязательные проверки, кроме «не утверждено» (его и так считает светофор) */
export function blocking(list: ItemCheck[] | undefined) {
  return (list ?? []).filter((c) => c.level === "required" && !c.dismissed && c.key !== "unreviewed");
}

/** Записи с числом открытых обязательных проверок: для подсчёта готовности уровней */
export async function withChecks<T extends Item>(method: Method, items: T[]) {
  const checks = await itemChecks(method, items);
  return { items: items.map((i) => ({ ...i, openChecks: blocking(checks.get(i.id)).length })), checks };
}
