import "server-only";
import { headers } from "next/headers";
import { DEFAULT_LANG, isLang, localePath, makeT, type Dict, type Lang, type T } from "./core";

/** Язык запроса: его ставит proxy.ts по приставке адреса (/en, /ar). Без приставки страница русская. */
export async function getLang(): Promise<Lang> {
  const h = (await headers()).get("x-lang");
  return isLang(h) ? h : DEFAULT_LANG;
}

/** Всё, что нужно странице: язык, переводчик и адреса с языком */
export async function i18n(...dicts: Dict[]): Promise<{ lang: Lang; t: T; L: (href: string) => string }> {
  const lang = await getLang();
  return { lang, t: makeT(lang, ...dicts), L: (href) => localePath(lang, href) };
}

/**
 * Ссылки на ту же страницу на других языках для поисковиков. Нужен полный адрес сайта,
 * поэтому без APP_URL их нет: неверный адрес хуже отсутствующего.
 */
export function altLangs(lang: Lang, path: string): { canonical: string; languages: Record<string, string> } | undefined {
  const base = process.env.APP_URL?.replace(/\/$/, "");
  if (!base) return undefined;
  const url = (l: Lang) => base + (localePath(l, path) === "/" ? "" : localePath(l, path)) || base;
  return { canonical: url(lang), languages: { ru: url("ru"), en: url("en"), ar: url("ar"), "x-default": url("ru") } };
}
