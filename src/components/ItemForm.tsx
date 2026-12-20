"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import type { Section } from "@/method";
import { ErrorNote, FormFields } from "./ui";
import { Submit } from "./Submit";
import { useI18n } from "@/i18n/client";
import { FORM } from "@/i18n/dict/form";

/**
 * Форма записи. Для красного уровня кнопка = подпись решения человеком.
 * Уровень (section) приходит с сервера уже на языке страницы: подписи полей и варианты выбора переведены там.
 */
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
  const { t } = useI18n(FORM);
  const red = section.mode === "red";
  return (
    <form action={act} className="dcg">
      <div className="grid min-w-0 grid-cols-1 gap-6">
        {hidden && Object.entries(hidden).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
        <div className="card card-p">
          <FormFields section={section} values={values} t={t} />
        </div>
        {linkOptions && linkOptions.length > 0 && (
          <details className="card card-p" open={red || (links?.length ?? 0) > 0}>
            <summary className="cursor-pointer text-head">
              {red ? t("На какие записи опирается решение") : t("На какие записи опирается запись")} <span className="cap">· {t("выбрано {n}", { n: links?.length ?? 0 })}</span>
            </summary>
            <input type="hidden" name="links__present" value="1" />
            <p className="cap mt-2">{t("Связи видны в записи и в документе: по ним понятно, из каких фактов анализа вырос вывод.")}</p>
            <div className="mt-3 grid max-h-72 gap-2 overflow-y-auto">
              {linkOptions.map((o) => (
                <label key={o.id} className="flex items-start gap-2.5">
                  <input type="checkbox" name="links" value={o.id} defaultChecked={links?.includes(o.id)} className="check mt-0.5" />
                  <span dir="auto">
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
            <span className="lbl">{t("Подпись")}</span>
            <h3 dir="auto">{signerName}</h3>
            <p className="cap">
              {t("Решение принимает и отвечает за него человек по имени. Причину выбора запишите в поле «Обоснование»: к ней вернутся на этапе «Контроль».")}
            </p>
            <label className="grid gap-1.5">
              <span className="cap">{t("Подтвердил второй человек, необязательно")}</span>
              <input name="confirmedBy" defaultValue={confirmedBy} className="field" dir="auto" placeholder={t("Имя и роль, например заказчик")} />
            </label>
            <ErrorNote text={state?.error} />
            <Submit className="btn btn-primary btn-plain btn-red w-full" pending={t("Подписываю…")}>
              {t("Подписать решение")}
            </Submit>
            <a href={cancelHref} className="btn btn-ghost w-full">
              {t("Отмена")}
            </a>
          </div>
        ) : (
          <div className="card card-p grid gap-3">
            <span className="lbl">{t("Сохранение")}</span>
            <p className="cap">{t("Сохраняя запись, вы подтверждаете, что проверили её содержание. Сохраняет: {name}.", { name: signerName })}</p>
            <ErrorNote text={state?.error} />
            <Submit className="btn btn-primary btn-plain w-full">{t("Сохранить")}</Submit>
            <a href={cancelHref} className="btn btn-ghost w-full">
              {t("Отмена")}
            </a>
          </div>
        )}
        {aside}
      </aside>
    </form>
  );
}
