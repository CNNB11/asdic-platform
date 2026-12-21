import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { wallet } from "@/lib/billing/credits";
import { estimate } from "@/lib/billing/tiers";
import { i18n } from "@/i18n/server";
import { PLAN } from "@/i18n/dict/plan";

/** Цена ИИ-операции перед запуском и остаток кредитов */
export async function Cost({ kind, times = 1, note }: { kind: string; times?: number; note?: string }) {
  const user = await requireUser();
  const w = await wallet(user.id);
  const need = estimate(kind) * times;
  const { t, tn } = await i18n(PLAN);
  const cr = (n: number) => tn(n, "{n} кредит|{n} кредита|{n} кредитов");
  if (w.unlimited) return <p className="cap">{t("Стоимость {cost}. Для админа бесплатно.", { cost: cr(need) })}</p>;
  const short = w.total < need;
  return (
    <p className={`cap ${short ? "text-red-text" : ""}`}>
      {t("{what} {cost} · у вас {have}.", { what: t(note ?? "Стоимость"), cost: cr(need), have: cr(Math.max(0, w.total)) })}{" "}
      {short ? (
        <Link href="/billing" className="link">
          {t("Пополнить")}
        </Link>
      ) : (
        t("Спишется только при успехе.")
      )}
    </p>
  );
}
