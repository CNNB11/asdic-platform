import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { PLATFORM_NAME } from "@/lib/platform";
import { SITE } from "@/i18n/dict/site";
import { i18n } from "@/i18n/server";
import { LangSwitch } from "./LangSwitch";
import { PlatformLockup } from "./Mark";
import { ThemeToggle } from "./ThemeToggle";

/** Шапка публичных страниц: главная, тест, доверие. path: адрес страницы без языка, по нему строятся ссылки на другие языки. */
export async function SiteHeader({ path = "/" }: { path?: string }) {
  const user = await currentUser();
  const { t, L } = await i18n(SITE);
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 md:px-6">
        <Link href={L("/")} className="flex items-center text-head" title={t("На главную")}>
          <PlatformLockup size={19} />
        </Link>
        <nav className="ms-auto hidden items-center gap-6 text-[15px] text-head lg:flex">
          <Link href={L("/") + "#why"} className="hover:text-text">{t("Почему не чат")}</Link>
          <Link href={L("/") + "#how"} className="hover:text-text">{t("Как это работает")}</Link>
          <Link href={L("/") + "#tools"} className="hover:text-text">{t("Инструменты")}</Link>
          <Link href={L("/") + "#pricing"} className="hover:text-text">{t("Тарифы")}</Link>
          <Link href={L("/trust")} className="hover:text-text">{t("Доверие")}</Link>
        </nav>
        <div className="ms-auto flex items-center gap-2 lg:ms-6">
          <LangSwitch path={path} />
          {/* На телефоне в строке шапки помещаются знак, язык и одна кнопка: смена темы уходит в подвал, подписи кнопок короче */}
          <span className="contents max-sm:hidden">
            <ThemeToggle />
          </span>
          {user ? (
            <Link href="/home" className="btn btn-primary btn-plain">
              <span className="max-sm:hidden">{t("Мой кабинет")}</span>
              <span className="sm:hidden">{t("Кабинет")}</span>
            </Link>
          ) : (
            <>
              <Link href={L("/login")} className="btn btn-ghost hidden sm:inline-flex">{t("Войти")}</Link>
              <Link href={L("/signup")} className="btn">
                <span className="max-sm:hidden">{t("Начать бесплатно")}</span>
                <span className="sm:hidden">{t("Начать")}</span>
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export async function SiteFooter() {
  const { t, L, lang } = await i18n(SITE);
  // Инструменты ниже пока не переведены: на другом языке у ссылки стоит пометка, чтобы русская страница не была неожиданностью
  const ru = lang === "ru" ? "" : " · RU";
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
        <div className="grid content-start gap-3">
          <PlatformLockup size={19} className="justify-self-start" />
          <p className="cap prose-w">{t("Инструмент для планирования. Он не заменяет юридическую, налоговую или финансовую консультацию: решения, отмеченные красным, принимаете вы.")}</p>
        </div>
        <div className="grid content-start gap-2 text-[15px]">
          <span className="cap">{t("Начать")}</span>
          <Link href={L("/test")} className="hover:text-head">{t("Тест готовности стратегии")}</Link>
          <Link href="/classify" className="hover:text-head" title={ru ? t("Эта страница пока на русском") : undefined}>{t("Светофор решений")}{ru}</Link>
          <Link href="/calc" className="hover:text-head" title={ru ? t("Эта страница пока на русском") : undefined}>{t("Калькулятор цели")}{ru}</Link>
          <Link href={L("/signup")} className="hover:text-head">{t("Регистрация")}</Link>
          <Link href={L("/login")} className="hover:text-head">{t("Вход")}</Link>
        </div>
        <div className="grid content-start gap-2 text-[15px]">
          <span className="cap">{t("О платформе")}</span>
          <Link href={L("/trust")} className="hover:text-head">{t("Доверие и данные")}</Link>
          <Link href={L("/trust") + "#subprocessors"} className="hover:text-head">{t("Субподрядчики")}</Link>
          <a href="/primer/zerno-strategiya.pdf" className="hover:text-head">{t("Пример стратегии (PDF)")}</a>
        </div>
      </div>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 pb-8 md:px-6">
        <p className="cap">
          <bdi>
            © {new Date().getFullYear()} {PLATFORM_NAME}.
          </bdi>{" "}
          {t("ASDIC™: методика и платформа SWISSIN.")}
        </p>
        <span className="sm:hidden">
          <ThemeToggle />
        </span>
      </div>
    </footer>
  );
}
