import "server-only";
import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";
import type { DocModel } from "@/lib/export/model";
import type { Letter } from "@/lib/mail/letter";

export type DocLink = typeof schema.documentLinks.$inferSelect;

/** Сроки личной ссылки, в днях. 0 — без срока */
export const LINK_DAYS = [7, 30, 90, 0];

export function linkState(l: DocLink, now = new Date()): "active" | "expired" | "revoked" {
  if (l.revokedAt) return "revoked";
  if (l.expiresAt && l.expiresAt.getTime() < now.getTime()) return "expired";
  return "active";
}

const dateRu = (d: Date) => d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", year: "numeric" }).replace(/\s*г\.$/, "");

/** Решения документа, которые ещё никто не подписал: их и ждут от клиента */
export function unsignedTitles(m: DocModel): string[] {
  const sections = (m.parts ?? [{ sections: m.sections }]).flatMap((p) => p.sections);
  const out: string[] = [];
  for (const s of sections) {
    const waiting = s.items.filter((i) => i.status.kind === "unsigned");
    if (waiting.length) out.push(waiting.length === 1 && waiting[0].title ? `${s.title}: ${waiting[0].title}` : s.title);
  }
  return [...new Set(out)];
}

/**
 * Письмо клиенту о документе. ready — документ готов к чтению; decide — в нём есть решения, которые ждут клиента.
 * Текст короткий и без обещаний: что это, что сделать, до какого дня открыта ссылка.
 */
export function docLetter(link: DocLink, m: DocModel, o: { url: string; from: string; marks: string }): { subject: string; letter: Letter } {
  const full = m.kind === "full";
  const what = full ? "Стратегия" : `Этап «${m.stageTitleRu || m.stageTitle}»`;
  const hello = link.recipient.trim() ? `${link.recipient.trim()}, здравствуйте.` : "Здравствуйте.";
  const until = link.expiresAt ? ` Ссылка действует до ${dateRu(link.expiresAt)}.` : "";
  const note = `Ссылка личная${link.recipient.trim() ? `, для вас` : ""}: документ открывается в браузере без входа. Не пересылайте её другим.${until}`;
  const waiting = unsignedTitles(m);
  if (link.kind === "decide" && waiting.length) {
    const n = waiting.length;
    const word = n % 10 === 1 && n % 100 !== 11 ? "решение ждёт" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? "решения ждут" : "решений ждут";
    return {
      subject: `Нужно ваше решение: ${m.planTitle}`,
      letter: {
        from: o.from,
        heading: `${n} ${word} вас`,
        paragraphs: [hello, `${what} по плану «${m.planTitle}» собран${full ? "а" : ""}, но в документе есть места, которые решаете только вы. Пока они не подписаны, следующие шаги опираются на предположения.`, "Посмотрите их в документе и ответьте на это письмо: что принимаете, а что нужно изменить."],
        list: waiting.slice(0, 6),
        listDecide: true,
        button: { label: "Открыть документ", url: o.url },
        note,
        marks: o.marks,
      },
    };
  }
  return {
    subject: full ? `Стратегия готова: ${m.planTitle}` : `${what} готов: ${m.planTitle}`,
    letter: {
      from: o.from,
      heading: full ? "Стратегия готова к чтению" : `${what} готов к чтению`,
      paragraphs: [
        hello,
        full
          ? `Документ по плану «${m.planTitle}» собран. На второй странице вся стратегия за минуту: главный вывод, цифры и решения. Каждый этап открывается выводом, пояснения идут ниже.`
          : `Документ по плану «${m.planTitle}» собран. Он открывается выводом с цифрами и задачами, пояснения идут ниже.`,
        "Вверху страницы есть переключатель «Коротко»: он оставляет только выводы. Там же документ можно скачать в PDF.",
      ],
      button: { label: "Открыть документ", url: o.url },
      note,
      marks: o.marks,
    },
  };
}

/** Ссылка по токену вместе с документом. Отмечает открытие. null — ссылки нет; state говорит, почему её нельзя показать */
export async function openDocLink(token: string, count = true) {
  const [row] = await db.select({ link: schema.documentLinks, doc: schema.documents }).from(schema.documentLinks).innerJoin(schema.documents, eq(schema.documents.id, schema.documentLinks.documentId)).where(eq(schema.documentLinks.token, token));
  if (!row) return null;
  const state = linkState(row.link);
  if (state === "active" && count) {
    await db
      .update(schema.documentLinks)
      .set({ opens: sql`${schema.documentLinks.opens} + 1`, openedAt: row.link.openedAt ?? new Date() })
      .where(eq(schema.documentLinks.id, row.link.id));
  }
  return { ...row, state };
}

/** Модель документа для читателя по ссылке: получатель из ссылки стоит в грифе и на обложке */
export function modelFor(link: DocLink, doc: { model: unknown }): DocModel {
  const m = doc.model as DocModel;
  return link.recipient.trim() ? { ...m, brand: { ...(m.brand ?? {}), preparedFor: link.recipient.trim() } } : m;
}
