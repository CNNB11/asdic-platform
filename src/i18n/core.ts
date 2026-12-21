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
/** Фраза с числом: формы через «|». Русский: один | два-четыре | много. В {n} встаёт само число. */
export type TN = (n: number, ru: string, vars?: Vars) => string;

const fill = (s: string, vars?: Vars) => (vars ? s.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : s);

/** Переводчик для выбранного языка. Фразы, которой в словарях нет, остаётся русской: пропуск видно на странице, а не в ошибке. */
export function makeT(lang: Lang, ...dicts: Dict[]): T {
  if (lang === "ru") return fill;
  // В арабской строке знак ™ после латинского слова уходит на другую сторону слова: невидимая метка направления держит его на месте
  const fix = lang === "ar" ? (s: string) => s.replace(/([A-Za-z])™/g, "$1™\u200E") : (s: string) => s;
  // Подстановки не на арабском (имя, название записи, дата, код уровня) встают в арабскую фразу отдельным куском слева направо:
  // иначе точки, запятые и цифры рядом с ними переставляются. Знаки U+2066 и U+2069 невидимы.
  // Метки направления U+200E/U+200F, которые браузер ставит в арабскую дату «1/12/2027», внутри куска убираем: иначе дата рассыпается.
  const iso = (vars?: Vars): Vars | undefined =>
    lang === "ar" && vars ? Object.fromEntries(Object.entries(vars).map(([k, v]) => [k, typeof v === "string" && v && !/[\u0600-\u06FF]/.test(v) ? `\u2066${v.replace(/[\u200e\u200f]/g, "")}\u2069` : v])) : vars;
  return (ru, vars) => {
    for (const d of dicts) {
      const hit = d[ru]?.[lang];
      if (hit) return fix(fill(hit, iso(vars)));
    }
    return fill(ru, vars);
  };
}

/** Русская форма слова по числу: 1 план, 2 плана, 5 планов */
const ruForm = (n: number) => {
  const m10 = Math.abs(n) % 10;
  const m100 = Math.abs(n) % 100;
  return m10 === 1 && m100 !== 11 ? 0 : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? 1 : 2;
};
// Порядок форм в словаре. Английский: одна | много. Арабский: одна | две | 3–10 | 11–99 | остальное; ноль идёт как 3–10.
const AR_ORDER = ["one", "two", "few", "many", "other"];
const arRules = new Intl.PluralRules("ar");
const pick = (forms: string[], i: number) => forms[Math.min(i, forms.length - 1)].trim();

/**
 * Переводчик фраз с числом. Русская фраза с формами через «|» служит ключом словаря целиком,
 * перевод хранит свои формы в порядке своего языка. Форм меньше, чем нужно: берётся последняя.
 */
export function makeTN(lang: Lang, ...dicts: Dict[]): TN {
  const t = makeT(lang, ...dicts);
  return (n, ru, vars) => {
    const all = { n, ...vars };
    if (lang !== "ru") {
      const hit = dicts.find((d) => d[ru]?.[lang])?.[ru][lang];
      if (hit) {
        const forms = hit.split("|");
        const cat = arRules.select(n);
        const i = lang === "en" ? (Math.abs(n) === 1 ? 0 : 1) : cat === "zero" ? 2 : AR_ORDER.indexOf(cat);
        // makeT доделывает остальное: подстановку и метку направления после ™
        return makeT(lang, { [ru]: { en: pick(forms, i), ar: pick(forms, i) } })(ru, all);
      }
    }
    return t(pick(ru.split("|"), ruForm(n)), all);
  };
}

/**
 * Страницы, у которых уже есть перевод: только они открываются по адресам /en и /ar.
 * Остальные пока работают на русском, и адрес с языком ведёт на обычный.
 */
const TRANSLATED = ["/", "/login", "/signup", "/test", "/trust", "/calc", "/classify"];
export const isTranslated = (path: string) => TRANSLATED.some((p) => (p === "/" ? path === "/" : path === p || path.startsWith(p + "/")));

/**
 * Переведённые страницы кабинета. У них нет адресов с языком: кабинет закрыт входом, ссылками на него не делятся,
 * поэтому язык берётся из выбора человека (cookie lang). Остальные страницы кабинета пока русские целиком, вместе с меню.
 * Список повторён в matcher файла proxy.ts: там нужны буквальные строки.
 */
const CABINET = [/^\/home$/, /^\/plans$/, /^\/clients(\/[^/]+)?$/, /^\/settings$/, /^\/start$/, /^\/plans\/[^/]+$/, /^\/plans\/[^/]+\/(analysis|strategy|design|interaction)$/, /^\/plans\/[^/]+\/(review|sources|profile|check|documents|control|team)$/, /^\/plans\/[^/]+\/[^/]+\/summary$/, /^\/plans\/[^/]+\/items(\/[^/]+(\/(edit|ai))?)?$/, /^\/plans\/[^/]+\/s\/[^/]+\/(new|ai)$/, /^\/plans\/[^/]+\/ops\/[^/]+$/, /^\/plans\/[^/]+\/decide\/[^/]+\/[^/]+$/, /^\/surveys$/, /^\/surveys\/[^/]+$/, /^\/surveys\/[^/]+\/(send|results|plan)$/, /^\/surveys\/[^/]+\/r\/[^/]+$/, /^\/calc(\/save)?$/, /^\/(visuals|content|laws|team|billing)$/];
export const isCabinetTranslated = (path: string) => CABINET.some((r) => r.test(path));

/**
 * Язык страницы по её адресу и сохранённому выбору человека. Одно правило на сервер (proxy.ts) и на браузер:
 * при переходе без перезагрузки корневой макет не перерисовывается, и браузер сам решает, на каком языке новая страница.
 */
export function langOf(pathname: string, saved: string | null | undefined): Lang {
  const { lang, path } = splitLocale(pathname);
  if (lang !== "ru") return isTranslated(path) ? lang : "ru";
  return (saved === "en" || saved === "ar") && isCabinetTranslated(pathname) ? saved : "ru";
}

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
/** Название поля внутри фразы: со строчной первой буквы («точка A» остаётся с большой A), по-арабски как есть */
export const inPhrase = (lang: Lang, s: string) => (lang === "ar" ? s : s.charAt(0).toLowerCase() + s.slice(1));

export const numLocale = (lang: Lang) => (lang === "ru" ? "ru-RU" : "en-US");
/** Даты: месяцы и дни недели на языке страницы, календарь григорианский, цифры западные */
export const dateLocale = (lang: Lang) => (lang === "ru" ? "ru-RU" : lang === "ar" ? "ar-u-ca-gregory-nu-latn" : "en-GB");
