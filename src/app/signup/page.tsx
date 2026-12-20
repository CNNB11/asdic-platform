import { redirect } from "next/navigation";
import { signup } from "@/app/actions";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { currentUser } from "@/lib/auth";
import { SIGNUP_CREDITS } from "@/lib/billing/tiers";

/** С какой дорожки главной пришёл человек: тариф он выберет уже в кабинете */
const AS: Record<string, string> = { consultant: "для консультанта", owner: "для своего бизнеса", team: "для отдела маркетинга" };

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const sp = await searchParams;
  const raw = typeof sp.next === "string" ? sp.next : "";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : undefined;
  if (await currentUser()) redirect(next ?? "/home");
  return (
    <AuthShell kicker={`Регистрация${AS[String(sp.as)] ? ` · ${AS[String(sp.as)]}` : ""}`} title="Создайте аккаунт" hint={`${SIGNUP_CREDITS} кредитов на пробу. Карта не нужна.`}>
      <AuthForm mode="signup" action={signup} needCode={!!process.env.SIGNUP_CODE} next={next} />
    </AuthShell>
  );
}
