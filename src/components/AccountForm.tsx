"use client";
import { useActionState } from "react";
import { saveAccount } from "@/app/actions";
import { useI18n } from "@/i18n/client";
import { SHELL } from "@/i18n/dict/shell";
import { Submit } from "./Submit";

/** Профиль в настройках: имя, которым подписаны решения и документы */
export function AccountForm({ name, email }: { name: string; email: string }) {
  const [state, action] = useActionState(saveAccount, undefined);
  const { t } = useI18n(SHELL);
  return (
    <form action={action} className="grid gap-4">
      <div className="grid gap-4 md:grid-cols-2">
        <label className="grid gap-1.5">
          <span>{t("Имя")}</span>
          <input name="name" className="field" defaultValue={name} maxLength={80} required aria-invalid={state?.error ? true : undefined} />
        </label>
        <label className="grid gap-1.5">
          <span>{t("Почта")}</span>
          <input className="field" value={email} disabled readOnly dir="ltr" />
        </label>
      </div>
      <p className="cap">{t("Этим именем подписываются решения и закрытые этапы. Почта служит для входа и не меняется здесь.")}</p>
      {state?.error && <p className="field-err">{t(state.error)}</p>}
      {state?.ok && <p className="note-ok">{t("Сохранено.")}</p>}
      <div>
        <Submit>{t("Сохранить")}</Submit>
      </div>
    </form>
  );
}
