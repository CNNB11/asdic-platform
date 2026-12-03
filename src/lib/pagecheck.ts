import "server-only";
import { eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { locateQuote } from "./sources";

const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 12_000;

/** Адрес можно открывать с сервера: только http(s) и не внутренние адреса */
function safeUrl(raw: string): URL | null {
  try {
    const u = new URL(raw);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    const h = u.hostname.toLowerCase();
    if (h === "localhost" || h.endsWith(".local") || h.endsWith(".internal") || /^(127\.|10\.|192\.168\.|169\.254\.|0\.|172\.(1[6-9]|2\d|3[01])\.)/.test(h) || h === "[::1]" || /^\[?f[cd]/.test(h)) return null;
    return u;
  } catch {
    return null;
  }
}

const ENT: Record<string, string> = { nbsp: " ", amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", laquo: "«", raquo: "»", mdash: "—", ndash: "–", hellip: "…", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”" };

/** Текст страницы без разметки, скриптов и стилей */
export function htmlToText(html: string) {
  return html
    .replace(/<(script|style|noscript|svg|template)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<\/?(p|div|br|li|h\d|tr|td|th|section|article|header|footer|blockquote)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? m)
    .replace(/…/g, "...")
    .replace(/\[\s*\d{1,3}\s*\]/g, "") // сноски вида [1] разрывают цитату
    .replace(/[ \t]+/g, " ")
    .replace(/\s+([,.;:!?)\]])/g, "$1")
    .replace(/([(\[])\s+/g, "$1");
}

/** Открывает страницу и ищет на ней цитату. Сравнение без учёта регистра, пробелов, вида кавычек и тире. */
export async function quoteOnPage(url: string, quote: string): Promise<"found" | "not_found" | "unreachable"> {
  const u = safeUrl(url);
  if (!u) return "unreachable";
  try {
    const res = await fetch(u, {
      redirect: "follow",
      signal: AbortSignal.timeout(TIMEOUT_MS),
      headers: { "user-agent": "Mozilla/5.0 (compatible; ASDIC-quote-check/1.0)", accept: "text/html,application/xhtml+xml,text/plain;q=0.9,*/*;q=0.5" },
    });
    if (!res.ok || !res.body) return "unreachable";
    const type = res.headers.get("content-type") ?? "";
    if (!/text\/|html|xml|json/.test(type)) return "unreachable";
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let size = 0;
    while (size < MAX_BYTES) {
      const { done, value } = await reader.read();
      if (done) break;
      chunks.push(value);
      size += value.length;
    }
    reader.cancel().catch(() => {});
    const text = htmlToText(Buffer.concat(chunks).toString("utf8"));
    if (text.trim().length < 200) return "unreachable"; // страница собирается скриптом или закрыта: проверить нельзя
    quote = quote.replace(/\s+([,.;:!?)\]])/g, "$1").replace(/([(\[])\s+/g, "$1");
    if (locateQuote(text, quote).found) return "found";
    // Поиск часто отдаёт цитату с сокращениями «...»: проверяем каждую часть длиной от 25 знаков
    const pieces = quote.split(/\.\.\.|…/).map((x) => x.trim()).filter((x) => x.length >= 25);
    if (pieces.length > 1 && pieces.every((p) => locateQuote(text, p).found)) return "found";
    return "not_found";
  } catch {
    return "unreachable";
  }
}

/** Проверяет на страницах цитаты, у которых источник со ссылкой. Без itemIds — все ещё не проверенные цитаты плана. */
export async function checkCitationsOnPages(opts: { itemIds?: string[]; planId?: string; recheck?: boolean }) {
  let rows = await db
    .select({ id: schema.citations.id, quote: schema.citations.quote, url: schema.sources.url, status: schema.citations.pageStatus, planId: schema.sources.planId })
    .from(schema.citations)
    .innerJoin(schema.sources, eq(schema.sources.id, schema.citations.sourceId))
    .where(opts.itemIds ? inArray(schema.citations.itemId, opts.itemIds.length ? opts.itemIds : ["-"]) : eq(schema.sources.planId, opts.planId ?? "-"));
  rows = rows.filter((r) => r.url && (opts.recheck || !r.status));
  const out = { found: 0, not_found: 0, unreachable: 0 };
  // По четыре страницы за раз: быстро и не похоже на атаку на чужой сайт
  for (let i = 0; i < rows.length; i += 4) {
    await Promise.all(
      rows.slice(i, i + 4).map(async (r) => {
        const st = await quoteOnPage(r.url!, r.quote);
        out[st]++;
        await db.update(schema.citations).set({ pageStatus: st, pageCheckedAt: new Date() }).where(eq(schema.citations.id, r.id));
      }),
    );
  }
  return out;
}
