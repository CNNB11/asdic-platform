"use client";
import { createContext, useContext, useLayoutEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { DEFAULT_LANG, dirOf, langOf, localePath, makeT, makeTN, type Dict, type Lang, type T, type TN } from "./core";

const Ctx = createContext<Lang>(DEFAULT_LANG);

/** Сохранённый выбор языка: читаем в браузере в момент перехода, потому что сервер мог поставить его уже после загрузки макета */
const savedLang = () => (typeof document === "undefined" ? null : (/(?:^|;\s*)lang=(\w+)/.exec(document.cookie)?.[1] ?? null));

/**
 * Язык страницы для клиентских компонентов. Корневой макет ставит его при загрузке и при переходах без перезагрузки
 * не перерисовывается, а новая страница может быть на другом языке (часть кабинета ещё русская). Поэтому после перехода
 * язык считается по адресу тем же правилом, что на сервере, и вместе с ним меняются lang и dir у <html>.
 */
export function LangProvider({ lang: served, children }: { lang: Lang; children: React.ReactNode }) {
  const path = usePathname() ?? "";
  const [first] = useState(path);
  const lang = path === first ? served : langOf(path, savedLang());
  useLayoutEffect(() => {
    const d = document.documentElement;
    if (d.lang !== lang) d.lang = lang;
    if (d.dir !== dirOf(lang)) d.dir = dirOf(lang);
  }, [lang]);
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

/** Переводчик и адреса с языком. Словарь передаёт сам компонент: в браузер уходят только его фразы. */
export function useI18n(...dicts: Dict[]): { lang: Lang; t: T; tn: TN; L: (href: string) => string } {
  const lang = useContext(Ctx);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- словари заданы на уровне модуля и не меняются
  return useMemo(() => ({ lang, t: makeT(lang, ...dicts), tn: makeTN(lang, ...dicts), L: (href: string) => localePath(lang, href) }), [lang]);
}
