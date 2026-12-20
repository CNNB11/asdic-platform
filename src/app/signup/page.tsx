import { redirect } from "next/navigation";
import { signup } from "@/app/actions";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { currentUser } from "@/lib/auth";
import { SIGNUP_CREDITS } from "@/lib/billing/tiers";
import { SITE } from "@/i18n/dict/site";
import { i18n } from "@/i18n/server";

/** С какой дорожки главной пришёл человек: тариф он выберет уже в кабинете */
const AS: Record<string, string> = { consultant: "для консультанта", owner: "для своего бизнеса", team: "для отдела маркетинга" };

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const sp = await searchParams;
  const raw = typeof sp.next === "string" ? sp.next : "";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : undefined;
  if (await currentUser()) redirect(next ?? "/home");
  const { t } = await i18n(SITE);
  return (
    <AuthShell path="/signup" kicker={`${t("Регистрация")}${AS[String(sp.as)] ? ` · ${t(AS[String(sp.as)])}` : ""}`} title={t("Создайте аккаунт")} hint={t("{n} кредитов на пробу. Карта не нужна.", { n: SIGNUP_CREDITS })}>
      <AuthForm mode="signup" action={signup} needCode={!!process.env.SIGNUP_CODE} next={next} />
    </AuthShell>
  );
}
