import Link from "next/link";
import { SITE } from "@/i18n/dict/site";
import { i18n } from "@/i18n/server";
import { LangSwitch } from "./LangSwitch";
import { PlatformLockup } from "./Mark";

/** Вход и регистрация: одна карточка по центру, сверху имя платформы */
export async function AuthShell({ title, kicker, hint, path, children }: { title: string; kicker?: string; hint?: string; path?: string; children: React.ReactNode }) {
  const { t, L, lang } = await i18n(SITE);
  return (
    <main className="mx-auto grid min-h-screen max-w-[440px] content-center gap-7 px-4 py-10">
      <div className="flex items-center justify-between gap-4">
        <Link href={L("/")} title={t("На главную")}>
          <PlatformLockup size={22} />
        </Link>
        {path && <LangSwitch path={path} />}
      </div>
      <div className="card card-p grid gap-5">
        <div>
          {kicker && <div className="lbl">{kicker}</div>}
          <h2 className="mt-2">{title}</h2>
          <p className="mut mt-1 text-[14.5px]">{hint ?? t("Красным отмечены решения, которые принимает только человек.")}</p>
        </div>
        {children}
      </div>
      {lang !== "ru" && <p className="cap">{t("В кабинете на вашем языке уже работают меню, главная, планы, клиенты, настройки и весь план стратегии: этапы, записи, проверка, документы, контроль и команда. Из инструментов уже переведены анкеты, калькулятор цели, визуалы и контент; светофор решений и оплата пока на русском.")}</p>}
    </main>
  );
}
