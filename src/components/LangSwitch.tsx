"use client";
import { LANGS, LANG_NAME, LANG_SHORT, localePath, type Lang } from "@/i18n/core";
import { useLang } from "@/i18n/client";

function remember(l: Lang) {
  document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
}

/**
 * Выбор языка: в шапке сайта три коротких знака, в настройках кабинета полные названия (names).
 * Выбор запоминается: по нему главная открывается в следующий раз и работает кабинет, у которого адрес один на все языки.
 */
export function LangSwitch({ path, names = false }: { path: string; names?: boolean }) {
  const cur = useLang();
  return (
    <div className={names ? "seg" : "lang"} role="group" aria-label="Язык · Language · اللغة">
      {LANGS.map((l) => (
        // Обычная ссылка, не Link: язык и направление письма задаёт корневой макет, ему нужна полная загрузка страницы
        <a key={l} href={localePath(l, path)} hrefLang={l} lang={l} title={LANG_NAME[l]} aria-current={l === cur ? "page" : undefined} onClick={() => remember(l)}>
          {names ? LANG_NAME[l] : LANG_SHORT[l]}
        </a>
      ))}
    </div>
  );
}
