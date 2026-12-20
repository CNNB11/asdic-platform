"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import type { Section } from "@/method";
import { ErrorNote, FormFields } from "./ui";
import { Submit } from "./Submit";

/** Форма записи. Для красного уровня кнопка = подпись решения человеком. */
export function ItemForm({
  section,
  values,
  action,
  cancelHref,
  hidden,
  signerName,
  confirmedBy,
  linkOptions,
  links,
}: {
  section: Section;
  values?: Record<string, unknown>;
  action: (s: FormState, fd: FormData) => Promise<FormState>;
  cancelHref: string;
  hidden?: Record<string, string>;
  signerName: string;
  confirmedBy?: string;
  linkOptions?: { id: string; title: string; level: string }[];
  links?: string[];
}) {
  const [state, act] = useActionState(action, undefined);
  const red = section.mode === "red";
  return (
    <form action={act} className="grid gap-6">
      {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <FormFields section={section} values={values} />
      {linkOptions && linkOptions.length > 0 && (
        <details className="card p-4" open={red || (links?.length ?? 0) > 0}>
          <summary className="cursor-pointer text-head">
            На какие записи опирается {red ? "решение" : "запись"} <span className="cap">· выбрано {links?.length ?? 0}</span>
          </summary>
          <input type="hidden" name="links__present" value="1" />
          <p className="cap mt-2">Связи видны в записи и в документе: по ним понятно, из каких фактов анализа вырос вывод.</p>
          <div className="mt-3 grid max-h-72 gap-1.5 overflow-y-auto">
            {linkOptions.map((o) => (
              <label key={o.id} className="flex items-start gap-2.5">
                <input type="checkbox" name="links" value={o.id} defaultChecked={links?.includes(o.id)} className="mt-1.5 accent-white" />
                <span>
                  {o.title} <span className="cap">· {o.level}</span>
                </span>
              </label>
            ))}
          </div>
        </details>
      )}
      {red && (
        <div className="card grid gap-3 border-red/60 p-4">
          <p className="text-head">Подпись решения</p>
          <p className="cap">
            Решение принимает и отвечает за него человек по имени. Подписывает: <span className="text-head">{signerName}</span>. Причину выбора запишите в поле «Обоснование»: к ней вернутся в Control.
          </p>
          <label className="grid gap-1.5">
            <span className="cap">Подтвердил второй человек (в маленькой команде это может быть заказчик), необязательно</span>
            <input name="confirmedBy" defaultValue={confirmedBy} className="field" placeholder="Имя и роль" />
          </label>
        </div>
      )}
      <ErrorNote text={state?.error} />
      <div className="flex flex-wrap gap-3">
        <Submit className={red ? "btn btn-red" : "btn btn-primary"}>{red ? "Подписать решение" : "Сохранить"}</Submit>
        <a href={cancelHref} className="btn btn-ghost">
          Отмена
        </a>
      </div>
      {!red && <p className="cap">Сохраняя запись, вы подтверждаете, что проверили её содержание.</p>}
    </form>
  );
}
