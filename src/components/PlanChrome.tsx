"use client";
import Link from "next/link";
import { dateLocale } from "@/i18n/core";
import { useI18n } from "@/i18n/client";
import { SHELL } from "@/i18n/dict/shell";

/**
 * Шапка открытого плана. Общая рамка плана не перерисовывается при переходе между его страницами,
 * поэтому её подписи переводит браузер: так они всегда на том же языке, что и сама страница.
 */
export function PlanCrumbs({ who, title, letter, stage, deep }: { who: string; title: string; letter: string; stage: string; deep: boolean }) {
  const { t } = useI18n(SHELL);
  return (
    <div className="crumbs">
      <Link href="/plans">{t("Планы")}</Link>
      <span>/</span>
      {who && who !== title && (
        <>
          <span className="truncate" dir="auto">
            {who}
          </span>
          <span>/</span>
        </>
      )}
      <b className="truncate" dir="auto">
        {title}
      </b>
      <span className="chip hidden xl:inline-flex">{t("Этап {l} · {title}", { l: letter, title: t(stage) })}</span>
      <span className="chip hidden xl:inline-flex">{deep ? t("Глубокая") : t("Стандарт")}</span>
    </div>
  );
}

/** Напоминание о сверке целей: стоит над каждой страницей плана, пока факт за период не внесён */
export function LateNote({ href, date }: { href: string; date: string }) {
  const { t, lang } = useI18n(SHELL);
  const day = new Date(date).toLocaleDateString(dateLocale(lang), { day: "numeric", month: "long", timeZone: "UTC" });
  return (
    <Link href={href} className="note-warn mb-6 flex max-w-5xl hover:border-head">
      {t("Контроль: пора внести факт по целям за {date}", { date: day })}
    </Link>
  );
}
