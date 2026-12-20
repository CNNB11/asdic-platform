"use client";
import { useActionState, useState } from "react";
import type { FormState } from "@/app/actions";
import { keepForm } from "./keepForm";
import { useI18n } from "@/i18n/client";
import { DECIDE } from "@/i18n/dict/decide";

/** Решение по красному вопросу: исход, причина и подпись своим именем */
export function DecisionForm({
  action,
  signerName,
  fix,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  signerName: string;
  fix?: { where: string; label: string; proposed: string; rationale: string };
}) {
  const { t } = useI18n(DECIDE);
  const [state, act, pending] = useActionState(action, undefined);
  const [choice, setChoice] = useState(fix ? "fix" : "fixed");
  const opts = [
    ...(fix
      ? [
          {
            v: "fix",
            t: t("Применить исправление"),
            d: (
              <>
                <bdi>
                  {fix.where}: {fix.label}.
                </bdi>{" "}
                <bdi>{fix.rationale}</bdi>
              </>
            ),
          },
        ]
      : []),
    { v: "fixed", t: t("Я исправил записи сам"), d: t("Вы уже поправили записи по ссылкам выше и подтверждаете, что ошибки больше нет.") },
    { v: "accept", t: t("Оставить как есть и принять риск"), d: t("Это не ошибка или вы сознательно идёте на риск. Причина попадёт в документ этапа и в журнал решений.") },
  ];
  return (
    <form action={act} onSubmit={keepForm(act)} className="card card-p sign-card grid grid-cols-1 gap-5">
      <fieldset className="grid gap-2">
        <legend className="lbl redc mb-3">{t("Ваше решение")}</legend>
        {opts.map((o) => (
          <label key={o.v} className={`opt ${choice === o.v ? "on" : ""}`}>
            <input type="radio" name="decision" value={o.v} checked={choice === o.v} onChange={() => setChoice(o.v)} className="sr-only" />
            <span className="block text-head">{o.t}</span>
            <span className="cap block">{o.d}</span>
          </label>
        ))}
      </fieldset>
      {fix && choice === "fix" && (
        <label className="draft grid gap-1.5">
          <span className="draft-lb">{t("Исправление от ИИ")}</span>
          <span className="cap">{t("Новое значение. Можно поправить перед подписью.")}</span>
          <textarea name="value" defaultValue={fix.proposed} rows={3} className="field" dir="auto" />
        </label>
      )}
      <label className="grid gap-1.5">
        <span className="text-head">{t("Почему так")}</span>
        <span className="cap">{t("Одно-два предложения. К этому вернутся на этапе «Контроль», если что-то пойдёт не так.")}</span>
        <textarea name="reason" rows={3} className="field" required minLength={10} dir="auto" />
      </label>
      <label className="grid gap-1.5">
        <span className="text-head">{t("Подпись")}</span>
        <span className="cap">
          {t("Введите своё имя:")}{" "}
          <bdi className="text-head">{signerName}</bdi>
        </span>
        <input name="signature" className="field" autoComplete="off" required dir="auto" />
      </label>
      <label className="flex items-start gap-2.5">
        <input type="checkbox" name="confirm" className="check mt-0.5" required />
        <span>{t("Я понимаю, что на этом решении строится стратегия, и отвечаю за него.")}</span>
      </label>
      {state?.error && <p className="note-err">{state.error}</p>}
      <button type="submit" disabled={pending} className="btn btn-primary btn-plain btn-red w-full">
        {pending ? t("Подписываю…") : t("Подписать решение")}
      </button>
    </form>
  );
}
