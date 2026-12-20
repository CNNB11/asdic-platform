import Link from "next/link";
import { PlatformLockup } from "./Mark";

/** Вход и регистрация: одна карточка по центру, сверху имя платформы */
export function AuthShell({ title, kicker, hint, children }: { title: string; kicker?: string; hint?: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto grid min-h-screen max-w-[440px] content-center gap-7 px-4 py-10">
      <Link href="/" className="justify-self-start" title="На главную">
        <PlatformLockup size={22} />
      </Link>
      <div className="card card-p grid gap-5">
        <div>
          {kicker && <div className="lbl">{kicker}</div>}
          <h2 className="mt-2">{title}</h2>
          <p className="mut mt-1 text-[14.5px]">{hint ?? "Красным отмечены решения, которые принимает только человек."}</p>
        </div>
        {children}
      </div>
    </main>
  );
}
