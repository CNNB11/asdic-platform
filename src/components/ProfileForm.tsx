"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import { Submit } from "./Submit";

export interface ProfileFieldView {
  key: string;
  label: string;
  help: string;
  required?: boolean;
  rows?: number;
  value: string;
}

/** Профиль компании: обязательные поля отмечены, пустые подсвечены */
export function ProfileForm({ action, title, fields, back }: { action: (s: FormState, fd: FormData) => Promise<FormState>; title: string; fields: ProfileFieldView[]; back?: string }) {
  const [state, act] = useActionState(action, undefined);
  return (
    <form action={act} className="grid gap-5">
      {back && <input type="hidden" name="back" value={back} />}
      <label className="grid gap-1.5">
        <span className="text-head">Название плана</span>
        <input name="title" defaultValue={title} className="field" required />
      </label>
      {fields.map((f) => {
        const empty = f.required && f.value.trim().length < 3;
        return (
          <label key={f.key} className="grid gap-1.5">
            <span className="text-head">
              {f.label} {f.required ? <span className={empty ? "text-amber" : "cap"}>{empty ? "· нужно заполнить" : "· обязательно"}</span> : <span className="cap">· по желанию</span>}
            </span>
            <span className="cap">{f.help}</span>
            {(f.rows ?? 2) > 1 ? (
              <textarea name={f.key} defaultValue={f.value} rows={f.rows ?? 2} className={`field ${empty ? "border-amber/70" : ""}`} />
            ) : (
              <input name={f.key} defaultValue={f.value} className={`field ${empty ? "border-amber/70" : ""}`} />
            )}
          </label>
        );
      })}
      {state?.error && <p className={`rounded-lg border px-3 py-2 text-sm text-head ${state.ok ? "border-amber/60 bg-amber/10" : "border-red/50 bg-red/10"}`}>{state.error}</p>}
      {state?.ok && !state.error && <p className="rounded-lg border border-green/50 bg-green/10 px-3 py-2 text-sm text-head">Сохранено. ИИ будет опираться на этот профиль.</p>}
      <div>
        <Submit>Сохранить профиль</Submit>
      </div>
    </form>
  );
}
