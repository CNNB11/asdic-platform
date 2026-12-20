"use client";
import { LANGS, LANG_NAME, LANG_SHORT, localePath, type Lang } from "@/i18n/core";
import { useLang } from "@/i18n/client";

function remember(l: Lang) {
  document.cookie = `lang=${l}; path=/; max-age=31536000; samesite=lax`;
}

/** Выбор языка в шапке сайта. Выбор запоминается, чтобы главная в следующий раз открылась на нём же. */
export function LangSwitch({ path }: { path: string }) {
  const cur = useLang();
  return (
    <div className="lang" role="group" aria-label="Язык · Language · اللغة">
      {LANGS.map((l) => (
        // Обычная ссылка, не Link: язык и направление письма задаёт корневой макет, ему нужна полная загрузка страницы
        <a key={l} href={localePath(l, path)} hrefLang={l} lang={l} title={LANG_NAME[l]} aria-current={l === cur ? "true" : undefined} onClick={() => remember(l)}>
          {LANG_SHORT[l]}
        </a>
      ))}
    </div>
  );
}
