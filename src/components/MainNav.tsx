"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Главное меню платформы: крупное и контрастное, текущий раздел отмечен красной чертой */
const ITEMS = [
  { href: "/home", label: "Главная", match: ["/home"] },
  { href: "/plans", label: "Стратегии", match: ["/plans", "/start"] },
  { href: "/surveys", label: "Анкеты", match: ["/surveys"] },
  { href: "/calc", label: "Калькулятор", match: ["/calc"] },
];

export function MainNav() {
  const path = usePathname() ?? "";
  return (
    <nav className="main-nav hidden items-center gap-1 md:flex" aria-label="Разделы">
      {ITEMS.map((it) => {
        const on = it.match.some((m) => path === m || path.startsWith(m + "/"));
        return (
          <Link key={it.href} href={it.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** То же меню на телефоне: строка под шапкой с прокруткой вбок */
export function MainNavMobile() {
  const path = usePathname() ?? "";
  return (
    <nav className="main-nav flex gap-1 overflow-x-auto border-b border-line px-3 py-2 md:hidden" aria-label="Разделы">
      {ITEMS.map((it) => {
        const on = it.match.some((m) => path === m || path.startsWith(m + "/"));
        return (
          <Link key={it.href} href={it.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
            {it.label}
          </Link>
        );
      })}
    </nav>
  );
}
