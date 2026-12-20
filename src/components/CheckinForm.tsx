"use client";
import { useActionState, useEffect, useRef } from "react";
import type { FormState } from "@/app/actions";
import { useI18n } from "@/i18n/client";
import { CHECKIN } from "@/i18n/dict/checkin";
import { ErrorNote } from "./ui";
import { keepForm } from "./keepForm";

/** Ввод факта по целям на дату сверки */
export function CheckinForm({
  action,
  date,
  goals,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  date: string;
  goals: { id: string; title: string; unit: string; last?: string }[];
}) {
  const { t } = useI18n(CHECKIN);
  const [state, act, pending] = useActionState(action, undefined);
  const form = useRef<HTMLFormElement>(null);
  // Форма уходит через keepForm: при ошибке набранные числа остаются. После удачного сохранения поля очищаем сами.
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={act} onSubmit={keepForm(act)} className="grid grid-cols-1 gap-4">
      <label className="grid gap-1.5">
        <span className="cap">{t("Дата сверки")}</span>
        <input type="date" name="periodDate" defaultValue={date} className="field" required />
      </label>
      <div className="grid gap-3">
        {goals.map((g) => (
          <div key={g.id} className="grid grid-cols-1 gap-2 border-t border-line pt-3">
            <span className="text-head">
              <span dir="auto">{g.title}</span>
              {g.last && <span className="cap block">{t("прошлый факт: {v}", { v: g.last })}</span>}
            </span>
            <label className="grid gap-1">
              <span className="cap">
                {t("Факт")}
                {g.unit ? <>, <bdi>{g.unit}</bdi></> : ""}
              </span>
              <input name={`v_${g.id}`} inputMode="decimal" className="field" placeholder={t("число")} />
            </label>
            <input name={`n_${g.id}`} className="field" dir="auto" placeholder={t("Комментарий: что повлияло")} />
          </div>
        ))}
      </div>
      <ErrorNote text={state?.error} />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={pending} className="btn btn-primary btn-plain">
          {pending ? t("Сохраняю…") : t("Сохранить факт")}
        </button>
        {state?.ok && <span className="cap">{t("Сохранено")}</span>}
      </div>
    </form>
  );
}
