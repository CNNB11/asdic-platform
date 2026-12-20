"use client";
import { useActionState } from "react";
import Link from "next/link";
import type { FormState } from "@/app/actions";
import { useI18n } from "@/i18n/client";
import { SITE } from "@/i18n/dict/site";
import { ErrorNote } from "./ui";
import { Submit } from "./Submit";

export function AuthForm({ mode, action, needCode, next }: { mode: "login" | "signup"; action: (s: FormState, fd: FormData) => Promise<FormState>; needCode?: boolean; next?: string }) {
  const [state, act] = useActionState(action, undefined);
  const { t, L } = useI18n(SITE);
  return (
    <form action={act} className="grid gap-4">
      {next && <input type="hidden" name="next" value={next} />}
      {mode === "signup" && (
        <label className="grid gap-1.5">
          <span>{t("Имя")}</span>
          <input name="name" className="field" required autoComplete="name" />
        </label>
      )}
      <label className="grid gap-1.5">
        <span>{t("Почта")}</span>
        <input name="email" type="email" className="field" required autoComplete="email" />
      </label>
      <label className="grid gap-1.5">
        <span>{t("Пароль")}</span>
        <input name="password" type="password" className="field" required minLength={mode === "signup" ? 8 : undefined} autoComplete={mode === "signup" ? "new-password" : "current-password"} />
      </label>
      {mode === "signup" && needCode && (
        <label className="grid gap-1.5">
          <span>{t("Код приглашения")}</span>
          <input name="code" className="field" required />
        </label>
      )}
      <ErrorNote text={state?.error ? t(state.error) : undefined} />
      <Submit pending={t("Подождите…")} className="btn btn-primary w-full">{mode === "login" ? t("Войти") : t("Создать аккаунт")}</Submit>
      <p className="cap">
        {mode === "login" ? (
          <>
            {t("Нет аккаунта?")} <Link className="link" href={L(next ? `/signup?next=${encodeURIComponent(next)}` : "/signup")}>{t("Зарегистрироваться")}</Link>
          </>
        ) : (
          <>
            {t("Уже есть аккаунт?")} <Link className="link" href={L(next ? `/login?next=${encodeURIComponent(next)}` : "/login")}>{t("Войти")}</Link>
          </>
        )}
      </p>
    </form>
  );
}
