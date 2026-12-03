import { redirect } from "next/navigation";
import { signup } from "@/app/actions";
import { AuthForm } from "@/components/AuthForm";
import { AuthShell } from "@/components/AuthShell";
import { currentUser } from "@/lib/auth";

export default async function Page({ searchParams }: PageProps<"/signup">) {
  const sp = await searchParams;
  const raw = typeof sp.next === "string" ? sp.next : "";
  const next = raw.startsWith("/") && !raw.startsWith("//") ? raw : undefined;
  if (await currentUser()) redirect(next ?? "/plans");
  return (
    <AuthShell title="Регистрация">
      <AuthForm mode="signup" action={signup} needCode={!!process.env.SIGNUP_CODE} next={next} />
    </AuthShell>
  );
}
