import Link from "next/link";
import { logout } from "@/app/actions";
import { MainNav, MainNavMobile } from "./MainNav";
import { PLATFORM_NAME, POWERED_BY } from "@/lib/platform";
import { currentUser } from "@/lib/auth";
import { wallet } from "@/lib/billing/credits";

export function TopBar({ userName, children }: { userName: string; children?: React.ReactNode }) {
  return (
    <>
      <header className="flex items-center gap-4 border-b border-line px-4 py-3 md:px-6">
        <Link href="/home" className="flex flex-col leading-none text-head" title={`${PLATFORM_NAME}: главная`}>
          <span className="text-[19px] tracking-[0.04em]">{PLATFORM_NAME}</span>
          {POWERED_BY && <span className="mt-1 text-[10px] uppercase tracking-[0.14em] text-[#9a9a96]">{POWERED_BY}</span>}
        </Link>
        <MainNav />
        <div className="min-w-0 flex-1">{children}</div>
        <CreditBadge />
        <span className="hidden text-[15px] text-head sm:inline">{userName}</span>
        <form action={logout}>
          <button className="text-[15px] text-[#d6d6d6] hover:text-head">Выйти</button>
        </form>
      </header>
      <MainNavMobile />
    </>
  );
}

/** Остаток кредитов в шапке; ведёт на страницу тарифа */
async function CreditBadge() {
  const u = await currentUser();
  if (!u) return null;
  const w = await wallet(u.id);
  return (
    <Link href="/billing" className={`chip hover:text-head ${!w.unlimited && w.total <= 0 ? "border-red text-red" : ""}`} title="Тариф и кредиты">
      {w.unlimited ? "Админ · ∞" : `${w.tier.name} · ${Math.max(0, w.total)} кр.`}
    </Link>
  );
}
