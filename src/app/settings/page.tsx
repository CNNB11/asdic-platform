import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { logout } from "@/app/actions";
import { wallet } from "@/lib/billing/credits";
import { fmtCredits } from "@/lib/billing/tiers";
import { PLATFORM_NAME } from "@/lib/platform";
import { TopBar } from "@/components/TopBar";
import { ThemeChoice } from "@/components/ThemeToggle";
import { AccountForm } from "@/components/AccountForm";

export const metadata: Metadata = { title: `Настройки · ${PLATFORM_NAME}` };

/** Настройки: тема, профиль, тариф. Здесь живёт выбор темы: светлая, тёмная или как в системе. */
export default async function SettingsPage() {
  const user = await requireUser();
  const w = await wallet(user.id);
  return (
    <>
      <TopBar userName={user.name}>
        <b>Настройки</b>
      </TopBar>
      <main className="page">
        <h1>Настройки</h1>
        <div className="mt-6 grid items-start gap-4 lg:grid-cols-2">
          <section className="card card-p">
            <h3>Оформление</h3>
            <p className="mut mt-1.5 mb-4 text-[14.5px]">Тёмная тема для работы вечером и на большом мониторе. Светлая для долгого чтения, проектора и печати.</p>
            <ThemeChoice />
            <h3 className="mt-7">Движение</h3>
            <p className="mut mt-1.5 text-[14.5px]">Глобус вращается медленно и останавливается сам, если в системе включено «Уменьшить движение».</p>
            <h3 className="mt-7">Язык</h3>
            <p className="mut mt-1.5 text-[14.5px]">Сейчас кабинет работает на русском. Английский и арабский готовятся.</p>
          </section>
          <div className="grid gap-4">
            <section className="card card-p">
              <h3 className="mb-4">Профиль</h3>
              <AccountForm name={user.name} email={user.email} />
            </section>
            <section className="card card-p">
              <h3>Тариф и кредиты</h3>
              <div className="kv mt-3">
                <div>
                  Тариф<b>{w.tier.name}</b>
                </div>
                <div>
                  Кредиты<b>{w.unlimited ? "без лимита" : fmtCredits(Math.max(0, w.total))}</b>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-2.5">
                <Link href="/billing" className="btn btn-sm">
                  Тариф и пополнение
                </Link>
                <form action={logout}>
                  <button className="btn btn-ghost btn-sm">Выйти</button>
                </form>
              </div>
            </section>
          </div>
        </div>
      </main>
    </>
  );
}
