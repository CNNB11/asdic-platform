/** Языки интерфейса. Русский текст в коде остаётся исходником: переводы лежат в словарях и ищутся по русской фразе. */
export const LANGS = ["ru", "en", "ar"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "ru";

/** Название языка на нём самом: так его узнаёт тот, кто других языков не читает */
export const LANG_NAME: Record<Lang, string> = { ru: "Русский", en: "English", ar: "العربية" };
export const LANG_SHORT: Record<Lang, string> = { ru: "RU", en: "EN", ar: "ع" };

export const isLang = (s: unknown): s is Lang => typeof s === "string" && (LANGS as readonly string[]).includes(s);
export const dirOf = (lang: Lang): "rtl" | "ltr" => (lang === "ar" ? "rtl" : "ltr");

/** Словарь: русская фраза → перевод на оба языка. Языки стоят рядом, чтобы пропуск был виден сразу. */
export type Dict = Record<string, { en: string; ar: string }>;
export type Vars = Record<string, string | number>;
export type T = (ru: string, vars?: Vars) => string;

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s);

/** Переводчик для выбранного языка. Фразы, которой в словарях нет, остаётся русской: пропуск видно на странице, а не в ошибке. */
export function makeT(lang: Lang, ...dicts: Dict[]): T {
  if (lang === "ru") return fill;
  // В арабской строке знак ™ после латинского слова уходит на другую сторону слова: невидимая метка направления держит его на месте
  const fix = lang === "ar" ? (s: string) => s.replace(/([A-Za-z])™/g, "$1™\u200E") : (s: string) => s;
  return (ru, vars) => {
    for (const d of dicts) {
      const hit = d[ru]?.[lang];
      if (hit) return fix(fill(hit, vars));
    }
    return fill(ru, vars);
  };
}

/**
 * Страницы, у которых уже есть перевод: только они открываются по адресам /en и /ar.
 * Остальные пока работают на русском, и адрес с языком ведёт на обычный.
 */
const TRANSLATED = ["/", "/login", "/signup", "/test", "/trust"];
export const isTranslated = (path: string) => TRANSLATED.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(p + "/")));

/** Адрес страницы на выбранном языке: «/test» → «/en/test». У русского приставки нет. */
export function localePath(lang: Lang, href: string): string {
  if (lang === "ru" || !href.startsWith("/") || href.startsWith("//")) return href;
  const path = href.split(/[?#]/)[0];
  if (!isTranslated(path)) return href;
  return `/${lang}${href === "/" ? "" : href}`;
}

/** Обратно: «/en/test» → { lang: "en", path: "/test" } */
export function splitLocale(pathname: string): { lang: Lang; path: string } {
  const m = /^\/(en|ar)(?=\/|$)/.exec(pathname);
  if (!m) return { lang: "ru", path: pathname };
  return { lang: m[1] as Lang, path: pathname.slice(m[0].length) || "/" };
}

/** Числа: в арабском интерфейсе остаются западные цифры, как принято в деловых документах Саудовской Аравии */
export const numLocale = (lang: Lang) => (lang === "ru" ? "ru-RU" : "en-US");
