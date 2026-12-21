"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { SURVEYF } from "@/i18n/dict/surveyform";

/** Вкладки анкеты со счётчиками: сколько вопросов, скольким отправлено, сколько ответов */
export function SurveyTabs({ base, counts }: { base: string; counts: { questions: number; sent: number; done: number } }) {
  const path = usePathname();
  const { t } = useI18n(SURVEYF);
  const tabs = [
    { href: "", label: t("Вопросы"), n: counts.questions },
    { href: "/send", label: t("Отправка"), n: counts.sent },
    { href: "/results", label: t("Ответы"), n: counts.done },
    { href: "/plan", label: t("В план ASDIC™"), n: null },
  ];
  return (
    <nav className="seg w-fit" aria-label={t("Разделы анкеты")}>
      {tabs.map((x) => {
        const href = base + x.href;
        const on = x.href === "" ? path === base : path.startsWith(href) || (x.href === "/results" && path.startsWith(`${base}/r/`));
        return (
          <Link key={x.href} href={href} aria-current={on ? "page" : undefined}>
            {x.label}
            {x.n != null && <span className="num dim"> {x.n}</span>}
          </Link>
        );
      })}
    </nav>
  );
}
