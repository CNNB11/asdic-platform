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
  aside,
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
  /** Справочные карточки под подписью: готовятся на сервере */
  aside?: React.ReactNode;
}) {
  const [state, act] = useActionState(action, undefined);
  const red = section.mode === "red";
  return (
    <form action={act} className="dcg">
      <div className="grid min-w-0 grid-cols-1 gap-6">
        {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <div className="card card-p">
          <FormFields section={section} values={values} />
        </div>
        {linkOptions && linkOptions.length > 0 && (
          <details className="card card-p" open={red || (links?.length ?? 0) > 0}>
            <summary className="cursor-pointer text-head">
              На какие записи опирается {red ? "решение" : "запись"} <span className="cap">· выбрано {links?.length ?? 0}</span>
            </summary>
            <input type="hidden" name="links__present" value="1" />
            <p className="cap mt-2">Связи видны в записи и в документе: по ним понятно, из каких фактов анализа вырос вывод.</p>
            <div className="mt-3 grid max-h-72 gap-2 overflow-y-auto">
              {linkOptions.map((o) => (
                <label key={o.id} className="flex items-start gap-2.5">
                  <input type="checkbox" name="links" value={o.id} defaultChecked={links?.includes(o.id)} className="check mt-0.5" />
                  <span>
                    {o.title} <span className="cap">· {o.level}</span>
                  </span>
                </label>
              ))}
            </div>
          </details>
        )}
      </div>
      <aside className="dcg-side">
        {red ? (
          <div className="card card-p sign-card grid gap-3">
            <span className="lbl">Подпись</span>
            <h3>{signerName}</h3>
            <p className="cap">
              Решение принимает и отвечает за него человек по имени. Причину выбора запишите в поле «Обоснование»: к ней вернутся на этапе «Контроль».
            </p>
            <label className="grid gap-1.5">
              <span className="cap">Подтвердил второй человек, необязательно</span>
              <input name="confirmedBy" defaultValue={confirmedBy} className="field" placeholder="Имя и роль, например заказчик" />
            </label>
            <ErrorNote text={state?.error} />
            <Submit className="btn btn-primary btn-plain btn-red w-full" pending="Подписываю…">
              Подписать решение
            </Submit>
            <a href={cancelHref} className="btn btn-ghost w-full">
              Отмена
            </a>
          </div>
        ) : (
          <div className="card card-p grid gap-3">
            <span className="lbl">Сохранение</span>
            <p className="cap">Сохраняя запись, вы подтверждаете, что проверили её содержание. Сохраняет: {signerName}.</p>
            <ErrorNote text={state?.error} />
            <Submit className="btn btn-primary btn-plain w-full">Сохранить</Submit>
            <a href={cancelHref} className="btn btn-ghost w-full">
              Отмена
            </a>
          </div>
        )}
        {aside}
      </aside>
    </form>
  );
}
