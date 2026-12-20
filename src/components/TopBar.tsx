import Link from "next/link";
import { count, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { logout } from "@/app/actions";
import { currentUser } from "@/lib/auth";
import { isAdminEmail, wallet } from "@/lib/billing/credits";
import { dateLocale } from "@/i18n/core";
import { i18n } from "@/i18n/server";
import { CABINET } from "@/i18n/dict/cabinet";
import { PlatformLockup } from "./Mark";
import { MobileBar, SideNav, type NavSub } from "./SideNav";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Оболочка кабинета. Слева боковое меню (на телефоне оно уходит вниз, под большой палец),
 * сверху шапка с «хлебными крошками». Дети TopBar = «хлебные крошки» текущей страницы,
 * sub = подменю под ASDIC™, когда открыт план (этапы и рабочие разделы).
 */
export async function TopBar({ userName, children, sub }: { userName: string; children?: React.ReactNode; sub?: NavSub[] }) {
  const u = await currentUser();
  if (!u) return null;
  const { t, lang } = await i18n(CABINET);
  const admin = isAdminEmail(u.email);
  const w = await wallet(u.id);
  const consultant = w.tier.key === "consultant";
  const team = w.tier.key === "team";
  const [{ n: plans }] = await db.select({ n: count() }).from(schema.plans).where(eq(schema.plans.ownerId, u.id));
  const [last] = await db.select({ id: schema.plans.id }).from(schema.plans).where(eq(schema.plans.ownerId, u.id)).orderBy(desc(schema.plans.updatedAt)).limit(1);
  let clients = 0;
  if (consultant) {
    const rows = await db.selectDistinct({ c: schema.plans.client }).from(schema.plans).where(eq(schema.plans.ownerId, u.id));
    clients = rows.filter((r) => r.c.trim()).length;
  }
  const cap = w.tier.credits;
  const pct = w.unlimited ? 100 : cap > 0 ? Math.max(0, Math.min(100, Math.round((w.total / cap) * 100))) : w.total > 0 ? 100 : 0;
  const q = Math.round(cap / 4);
  const reset = w.resetAt ? new Date(w.resetAt).toLocaleDateString(dateLocale(lang), { day: "numeric", month: "long", timeZone: "UTC" }) : null;
  const initials = (userName || "?")
    .split(/\s+/)
    .map((x) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const data = {
    consultant,
    team,
    admin,
    plans,
    clients,
    asdicHref: last ? `/plans/${last.id}` : "/start",
  };
  return (
    <>
      <aside className="app-side">
        <Link href="/home" title={t("Главная")}>
          <PlatformLockup size={19} />
        </Link>
        <SideNav data={data} sub={sub} />
        <div className="side-meter">
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span>{t("Кредиты")}</span>
            <span className="flex-1" />
            <span className="mut num">{w.unlimited ? t("без лимита") : cap > 0 ? `${Math.max(0, w.total)} / ${cap}` : Math.max(0, w.total)}</span>
          </div>
          <div className="ln" style={{ "--v": `${pct}%` } as React.CSSProperties}>
            <i />
            {cap > 0 && !w.unlimited && (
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
            <span>{w.unlimited ? t("Админ") : reset ? t("До {date}", { date: reset }) : t(w.tier.name)}</span>
            <span className="flex-1" />
            <Link href="/billing" className="link">
              {w.unlimited ? t("Тариф") : t("Пополнить")}
            </Link>
          </div>
        </div>
        <div className="side-me">
          <span className="av">{initials}</span>
          <Link href="/settings" className="min-w-0 flex-1 truncate hover:text-head" title={t("Настройки")}>
            {userName}
          </Link>
          <ThemeToggle />
          <form action={logout}>
            <button className="theme-btn" aria-label={t("Выйти")} title={t("Выйти")}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
                <path d="M6 2H3v12h3M10 5l3 3-3 3M13 8H6" />
              </svg>
            </button>
          </form>
        </div>
      </aside>
      <header className="app-top">
        <Link href="/home" className="only-mobile" title={t("Главная")}>
          <PlatformLockup size={17} by={false} />
        </Link>
        <div className="min-w-0 flex-1">{children}</div>
        <Link href="/billing" className="chip only-mobile num" title={t("Тариф и кредиты")}>
          {w.unlimited ? "∞" : t("{n} кр.", { n: Math.max(0, w.total) })}
        </Link>
        <span className="only-mobile">
          <ThemeToggle />
        </span>
      </header>
      <MobileBar consultant={consultant} />
    </>
  );
}
