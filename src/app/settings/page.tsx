import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions";
import { wallet } from "@/lib/billing/credits";
import { PLATFORM_NAME } from "@/lib/platform";
import { TopBar } from "@/components/TopBar";
import { ThemeChoice } from "@/components/ThemeToggle";
import { AccountForm } from "@/components/AccountForm";
import { LangSwitch } from "@/components/LangSwitch";
import { numLocale } from "@/i18n/core";
import { i18n } from "@/i18n/server";
import { CABINET } from "@/i18n/dict/cabinet";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(CABINET);
  return { title: `${t("Настройки")} · ${PLATFORM_NAME}` };
}

/** Настройки: тема, язык, профиль, тариф. Здесь живёт выбор темы (светлая, тёмная или как в системе) и языка кабинета. */
export default async function SettingsPage() {
  const user = await requireUser();
  const { t, tn, lang } = await i18n(CABINET);
  const w = await wallet(user.id);
  return (
    <>
      <TopBar userName={user.name}>
        <b>{t("Настройки")}</b>
      </TopBar>
      <main className="page">
        <h1>{t("Настройки")}</h1>
        <div className="mt-6 grid items-start gap-4 lg:grid-cols-2">
          <section className="card card-p">
            <h3>{t("Оформление")}</h3>
            <p className="mut mt-1.5 mb-4 text-[14.5px]">{t("Тёмная тема для работы вечером и на большом мониторе. Светлая для долгого чтения, проектора и печати.")}</p>
            <ThemeChoice />
            <h3 className="mt-7">{t("Движение")}</h3>
            <p className="mut mt-1.5 text-[14.5px]">{t("Глобус вращается медленно и останавливается сам, если в системе включено «Уменьшить движение».")}</p>
            <h3 className="mt-7">{t("Язык")}</h3>
            <p className="mut mt-1.5 mb-4 text-[14.5px]">{t("На выбранном языке уже работают меню, главная, планы, клиенты, настройки, новый план и весь план стратегии: этапы, записи, проверка, документы, контроль и команда. Из инструментов уже переведены анкеты, калькулятор цели, визуалы и контент; светофор решений и оплата пока на русском: их переводим по очереди.")}</p>
            <LangSwitch path="/settings" names />
          </section>
          <div className="grid gap-4">
            <section className="card card-p">
              <h3 className="mb-4">{t("Профиль")}</h3>
              <AccountForm name={user.name} email={user.email} />
            </section>
            <section className="card card-p">
              <h3>{t("Тариф и кредиты")}</h3>
              <div className="kv mt-3">
                <div>
                  {t("Тариф")}
                  <b>{t(w.tier.name)}</b>
                </div>
                <div>
                  {t("Кредиты")}
                  <b>{w.unlimited ? t("без лимита") : tn(Math.max(0, w.total), "{n} кредит|{n} кредита|{n} кредитов", { n: Math.max(0, w.total).toLocaleString(numLocale(lang)) })}</b>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link href="/billing" className="btn btn-sm">
                  {t("Тариф и пополнение")}
                </Link>
                <form action={logout}>
                  <button className="btn btn-ghost btn-sm">{t("Выйти")}</button>
                </form>
              </div>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
