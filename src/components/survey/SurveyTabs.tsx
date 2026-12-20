"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

/** Вкладки анкеты со счётчиками: сколько вопросов, скольким отправлено, сколько ответов */
export function SurveyTabs({ base, counts }: { base: string; counts: { questions: number; sent: number; done: number } }) {
  const path = usePathname();
  const tabs = [
    { href: "", label: "Вопросы", n: counts.questions },
    { href: "/send", label: "Отправка", n: counts.sent },
    { href: "/results", label: "Ответы", n: counts.done },
    { href: "/plan", label: "В план ASDIC™", n: null },
  ];
  return (
    <nav className="seg w-fit" aria-label="Разделы анкеты">
      {tabs.map((t) => {
        const href = base + t.href;
        const on = t.href === "" ? path === base : path.startsWith(href) || (t.href === "/results" && path.startsWith(`${base}/r/`));
        return (
          <Link key={t.href} href={href} aria-current={on ? "page" : undefined}>
            {t.label}
            {t.n != null && <span className="num dim"> {t.n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
