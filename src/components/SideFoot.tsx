"use client";
import Link from "next/link";
import { dateLocale } from "@/i18n/core";
import { useI18n } from "@/i18n/client";
import { SHELL } from "@/i18n/dict/shell";

/**
 * Счётчик кредитов внизу бокового меню. Меню внутри плана не перерисовывается при переходах,
 * поэтому подписи переводит браузер, а с сервера приходят только числа.
 */
export function SideMeter({ total, cap, unlimited, resetAt, tier }: { total: number; cap: number; unlimited: boolean; resetAt: string | null; tier: string }) {
  const { t, lang } = useI18n(SHELL);
  const pct = unlimited ? 100 : cap > 0 ? Math.max(0, Math.min(100, Math.round((total / cap) * 100))) : total > 0 ? 100 : 0;
  const q = Math.round(cap / 4);
  const reset = resetAt ? new Date(resetAt).toLocaleDateString(dateLocale(lang), { day: "numeric", month: "long", timeZone: "UTC" }) : null;
  return (
    <div className="side-meter">
      <div className="flex items-center gap-2 whitespace-nowrap">
        <span>{t("Кредиты")}</span>
        <span className="flex-1" />
        <span className="mut num">{unlimited ? t("без лимита") : cap > 0 ? `${total} / ${cap}` : total}</span>
      </div>
      <div className="ln" style={{ "--v": `${pct}%` } as React.CSSProperties}>
        <i />
        {cap > 0 && !unlimited && (
          <div className="tk">
            <span>0</span>
            <span>{q}</span>
            <span>{q * 2}</span>
            <span>{q * 3}</span>
            <span>{cap}</span>
          </div>
        )}
      </div>
      <div className="mut flex items-center gap-2 whitespace-nowrap">
        <span>{unlimited ? t("Админ") : reset ? t("До {date}", { date: reset }) : t(tier)}</span>
        <span className="flex-1" />
        <Link href="/billing" className="link">
          {unlimited ? t("Тариф") : t("Пополнить")}
        </Link>
      </div>
    </div>
  );
}

/** Остаток кредитов в шапке на телефоне */
export function CreditsChip({ total, unlimited }: { total: number; unlimited: boolean }) {
  const { t } = useI18n(SHELL);
  return (
    <Link href="/billing" className="chip only-mobile num" title={t("Тариф и кредиты")}>
      {unlimited ? "∞" : t("{n} кр.", { n: total })}
    </Link>
  );
}
