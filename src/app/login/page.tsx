import { redirect } from "next/navigation";
import { login } from "@/app/actions";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { currentUser } from "@/lib/auth";
import { SITE } from "@/i18n/dict/site";
import { i18n } from "@/i18n/server";

export default async function Page({ searchParams }: PageProps<"/login">) {
  const sp = await searchParams;
  const raw = typeof sp.next === "string" ? sp.next : "";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : undefined;
  if (await currentUser()) redirect(next ?? "/home");
  const { t } = await i18n(SITE);
  return (
    <AuthShell path="/login" kicker={t("Вход")} title={t("С возвращением")} hint={t("Войдите, чтобы продолжить план.")}>
      <AuthForm mode="login" action={login} next={next} />
    </AuthShell>
  );
}
