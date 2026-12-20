import Link from "next/link";
import { currentUser } from "@/lib/auth";
import { PLATFORM_NAME } from "@/lib/platform";
import { PlatformLockup } from "./Mark";
import { ThemeToggle } from "./ThemeToggle";

/** Шапка публичных страниц: главная, тест, доверие */
export async function SiteHeader() {
  const user = await currentUser();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-3 md:px-6">
        <Link href="/" className="flex items-center text-head" title="На главную">
          <PlatformLockup size={19} />
        </Link>
        <nav className="ml-auto hidden items-center gap-6 text-[15px] text-head md:flex">
          <Link href="/#why" className="hover:text-text">Почему не чат</Link>
          <Link href="/#how" className="hover:text-text">Как это работает</Link>
          <Link href="/#tools" className="hover:text-text">Инструменты</Link>
          <Link href="/#pricing" className="hover:text-text">Тарифы</Link>
          <Link href="/trust" className="hover:text-text">Доверие</Link>
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-6">
          <ThemeToggle />
          {user ? (
            <Link href="/home" className="btn btn-primary btn-plain">Мой кабинет</Link>
          ) : (
            <>
              <Link href="/login" className="btn btn-ghost hidden sm:inline-flex">Войти</Link>
              <Link href="/signup" className="btn">Начать бесплатно</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 md:grid-cols-[1.4fr_1fr_1fr] md:px-6">
        <div className="grid content-start gap-3">
          <PlatformLockup size={19} />
          <p className="cap prose-w">
            Инструмент для планирования. Он не заменяет юридическую, налоговую или финансовую консультацию: решения, отмеченные красным, принимаете вы.
          </p>
        </div>
        <div className="grid content-start gap-2 text-[15px]">
          <span className="cap">Начать</span>
          <Link href="/test" className="hover:text-head">Тест готовности стратегии</Link>
          <Link href="/classify" className="hover:text-head">Светофор решений</Link>
          <Link href="/calc" className="hover:text-head">Калькулятор цели</Link>
          <Link href="/signup" className="hover:text-head">Регистрация</Link>
          <Link href="/login" className="hover:text-head">Вход</Link>
        </div>
        <div className="grid content-start gap-2 text-[15px]">
          <span className="cap">О платформе</span>
          <Link href="/trust" className="hover:text-head">Доверие и данные</Link>
          <Link href="/trust#subprocessors" className="hover:text-head">Субподрядчики</Link>
          <a href="/primer/zerno-strategiya.pdf" className="hover:text-head">Пример стратегии (PDF)</a>
        </div>
      </div>
      <div className="mx-auto max-w-6xl px-4 pb-8 md:px-6">
        <p className="cap">© {new Date().getFullYear()} {PLATFORM_NAME}. ASDIC™: методика и платформа SWISSIN.</p>
      </div>
    </footer>
  );
}
