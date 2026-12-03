"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "", label: "Вопросы" },
  { href: "/send", label: "Рассылка" },
  { href: "/results", label: "Результаты" },
  { href: "/plan", label: "В план ASDIC" },
];

export function SurveyTabs({ base }: { base: string }) {
  const path = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto border-b border-line">
      {TABS.map((t) => {
        const href = base + t.href;
        const on = t.href === "" ? path === base : path.startsWith(href);
        return (
          <Link key={t.href} href={href} className={`whitespace-nowrap border-b-2 px-3 py-2 text-sm ${on ? "border-head text-head" : "border-transparent hover:text-head"}`}>
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
