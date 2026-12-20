"use client";
import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LANG, localePath, makeT, type Dict, type Lang, type T } from "./core";

const Ctx = createContext<Lang>(DEFAULT_LANG);

/** Язык страницы для клиентских компонентов: ставится один раз в корневом макете */
export function LangProvider({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return <Ctx.Provider value={lang}>{children}</Ctx.Provider>;
}

export const useLang = () => useContext(Ctx);

/** Переводчик и адреса с языком. Словарь передаёт сам компонент: в браузер уходят только его фразы. */
export function useI18n(...dicts: Dict[]): { lang: Lang; t: T; L: (href: string) => string } {
  const lang = useContext(Ctx);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- словари заданы на уровне модуля и не меняются
  return useMemo(() => ({ lang, t: makeT(lang, ...dicts), L: (href: string) => localePath(lang, href) }), [lang]);
}
