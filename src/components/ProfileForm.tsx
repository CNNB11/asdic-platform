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

const GROUPS: { title: string; note: string; keys: string[] }[] = [
  { title: "Компания", note: "Кто вы и где работаете.", keys: ["company", "offer", "countries"] },
  { title: "Точки A и B", note: "Откуда план стартует и куда ведёт. По ним строится путь из пяти этапов.", keys: ["pointA", "pointB"] },
  { title: "По желанию", note: "Чем больше ИИ знает, тем меньше вопросов он задаст.", keys: ["mission", "goals", "size", "website", "notes"] },
];

/** Профиль компании: обязательные поля отмечены, пустые подсвечены */
export function ProfileForm({
  action,
  title,
  client,
  fields,
  back,
}: {
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  title: string;
  client: string;
  fields: ProfileFieldView[];
  back?: string;
}) {
  const [state, act] = useActionState(action, undefined);
  const req = fields.filter((f) => f.required);
  const gaps = req.filter((f) => f.value.trim().length < 3);
  const filled = req.length - gaps.length;
  const rest = fields.filter((f) => !GROUPS.some((g) => g.keys.includes(f.key)));
  const groups = [...GROUPS.map((g) => ({ ...g, list: fields.filter((f) => g.keys.includes(f.key)) })), ...(rest.length ? [{ title: "Ещё", note: "", keys: [], list: rest }] : [])].filter((g) => g.list.length);
  return (
    <form action={act} className="dcg">
      {back && <input type="hidden" name="back" value={back} />}
      <div className="grid grid-cols-1 content-start gap-4">
        <section className="card card-p grid grid-cols-1 gap-4">
          <h3>План</h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <label className="grid gap-1.5">
              <span className="text-head">Название плана</span>
              <input name="title" defaultValue={title} className="field" required />
            </label>
            <label className="grid gap-1.5">
              <span className="text-head">
                Клиент <span className="cap">· по желанию</span>
              </span>
              <input name="client" defaultValue={client} className="field" maxLength={120} placeholder="Для кого этот план" />
            </label>
          </div>
        </section>
        {groups.map((g) => (
          <section key={g.title} className="card card-p grid grid-cols-1 gap-4">
            <div>
              <h3>{g.title}</h3>
              {g.note && <p className="cap mt-1">{g.note}</p>}
            </div>
            {g.list.map((f) => {
              const empty = f.required && f.value.trim().length < 3;
              return (
                <label key={f.key} className="grid gap-1.5">
                  <span className="flex flex-wrap items-center gap-x-2 text-head">
                    {f.label}
                    {f.required ? empty ? <span className="chip chip-draft">нужно заполнить</span> : <span className="cap">· обязательно</span> : null}
                  </span>
                  <span className="cap">{f.help}</span>
                  {(f.rows ?? 2) > 1 ? <textarea name={f.key} defaultValue={f.value} rows={f.rows ?? 2} className="field" /> : <input name={f.key} defaultValue={f.value} className="field" />}
                </label>
              );
            })}
          </section>
        ))}
      </div>
      <aside className="dcg-side grid grid-cols-1 content-start gap-4">
        <div className="card card-p">
          <span className="lbl">Обязательные поля</span>
          <b className="kpi mt-2 text-head">
            {filled} из {req.length}
          </b>
          <div className="ln" style={{ "--v": `${req.length ? Math.round((filled / req.length) * 100) : 0}%` } as React.CSSProperties}>
            <i />
          </div>
          {gaps.length > 0 ? (
            <ul className="lvs" style={{ marginBottom: 0 }}>
              {gaps.map((g) => (
                <li key={g.key}>
                  <i className="dot dot-yellow" aria-hidden="true" />
                  {g.label}
                </li>
              ))}
            </ul>
          ) : (
            <p className="cap">ИИ может работать без догадок.</p>
          )}
        </div>
        <div className="card card-p grid grid-cols-1 gap-3">
          {state?.error && <p className={`${state.ok ? "note-warn" : "note-err"}`}>{state.error}</p>}
          {state?.ok && !state.error && <p className="note-ok">Сохранено. ИИ будет опираться на этот профиль.</p>}
          <Submit className="btn btn-primary btn-plain w-full">Сохранить профиль</Submit>
          <p className="cap">Сохранение бесплатно. Кредиты списываются только за шаги ИИ.</p>
        </div>
      </aside>
    </form>
  );
}
