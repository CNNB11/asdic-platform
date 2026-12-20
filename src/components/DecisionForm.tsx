"use client";
import { useActionState, useState } from "react";
import type { FormState } from "@/app/actions";
import { Submit } from "./Submit";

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
  const [state, act] = useActionState(action, undefined);
  const [choice, setChoice] = useState(fix ? "fix" : "fixed");
  const opts = [
    ...(fix ? [{ v: "fix", t: "Применить исправление", d: `${fix.where}: ${fix.label}. ${fix.rationale}` }] : []),
    { v: "fixed", t: "Я исправил записи сам", d: "Вы уже поправили записи по ссылкам выше и подтверждаете, что ошибки больше нет." },
    { v: "accept", t: "Оставить как есть и принять риск", d: "Это не ошибка или вы сознательно идёте на риск. Причина попадёт в документ этапа и в журнал решений." },
  ];
  return (
    <form action={act} className="card card-p sign-card grid grid-cols-1 gap-5">
      <fieldset className="grid gap-2">
        <legend className="lbl redc mb-3">Ваше решение</legend>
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
          <span className="draft-lb">Исправление от ИИ</span>
          <span className="cap">Новое значение. Можно поправить перед подписью.</span>
          <textarea name="value" defaultValue={fix.proposed} rows={3} className="field" />
        </label>
      )}
      <label className="grid gap-1.5">
        <span className="text-head">Почему так</span>
        <span className="cap">Одно-два предложения. К этому вернутся на этапе «Контроль», если что-то пойдёт не так.</span>
        <textarea name="reason" rows={3} className="field" required minLength={10} />
      </label>
      <label className="grid gap-1.5">
        <span className="text-head">Подпись</span>
        <span className="cap">
          Введите своё имя: <span className="text-head">{signerName}</span>
        </span>
        <input name="signature" className="field" autoComplete="off" required />
      </label>
      <label className="flex items-start gap-2.5">
        <input type="checkbox" name="confirm" className="check mt-0.5" required />
        <span>Я понимаю, что на этом решении строится стратегия, и отвечаю за него.</span>
      </label>
      {state?.error && <p className="note-err">{state.error}</p>}
      <Submit className="btn btn-primary btn-plain btn-red w-full" pending="Подписываю…">
        Подписать решение
      </Submit>
    </form>
  );
}
