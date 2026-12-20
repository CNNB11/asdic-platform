"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin/billing", label: "Оплата и клиенты" },
  { href: "/admin/ai", label: "Журнал ИИ" },
  { href: "/admin/leads", label: "Тест готовности" },
];

/** Вкладки админки: одни и те же на всех трёх страницах */
export function AdminTabs() {
  const path = usePathname() ?? "";
  return (
    <nav className="seg w-fit" aria-label="Разделы админки">
      {TABS.map((t) => (
        <Link key={t.href} href={t.href} aria-current={path.startsWith(t.href) ? "page" : undefined}>
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
