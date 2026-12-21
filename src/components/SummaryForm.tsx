"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import type { StageSummaryData } from "@/db/schema";
import { SUMMARY_LIMITS as L } from "@/lib/summary";
import { ErrorNote } from "./ui";
import { keepForm } from "./keepForm";
import { useI18n } from "@/i18n/client";
import { INPUTS } from "@/i18n/dict/inputs";

/** Форма вывода этапа: тезис, пояснение, три цифры, один график, три задачи. Подписывает человек. */
export function SummaryForm({ action, data, signerName, cancelHref, aiDraft, aside }: { action: (s: FormState, fd: FormData) => Promise<FormState>; data: StageSummaryData; signerName: string; cancelHref: string; aiDraft: boolean; aside?: React.ReactNode }) {
  const [state, act, pending] = useActionState(action, undefined);
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  const { t } = useI18n(INPUTS);
  return (
    <div className="dcg">
      <form id="summary-form" action={act} onSubmit={keepForm(act)} className="grid min-w-0 grid-cols-1 gap-6">
        <div className={`${aiDraft ? "draft" : "card card-p"} grid grid-cols-1 gap-5`}>
          {aiDraft && <span className="draft-lb">{t("Черновик ИИ: проверьте каждую цифру и срок по записям этапа")}</span>}
          <label className="grid gap-1.5">
            <span className="text-head">{t("Главный вывод одной фразой")}</span>
            <span className="cap">{t("Вывод, а не тема: не «Анализ рынка», а «Рынок растёт, но лидеры теряют клиентов на сроках». До {n} знаков.", { n: L.thesis })}</span>
            <textarea name="thesis" defaultValue={data.thesis} rows={2} maxLength={L.thesis} className="field text-[19px]" dir="auto" />
          </label>
          <label className="grid gap-1.5">
            <span className="text-head">{t("Пояснение")}</span>
            <span className="cap">{t("Одно-два предложения: на чём вывод стоит и что из него следует. До {n} знаков.", { n: L.takeaway })}</span>
            <textarea name="takeaway" defaultValue={data.takeaway} rows={3} maxLength={L.takeaway} className="field" dir="auto" />
          </label>
        </div>

        <fieldset className="card card-p grid grid-cols-1 gap-3">
          <legend className="sr-only">{t("Три цифры")}</legend>
          <div>
            <span className="text-head">{t("Три главные цифры")}</span>
            <p className="cap mt-1">{t("Только те, что есть в записях этапа. В первом поле само число, во втором что оно значит.")}</p>
          </div>
          {range(L.numbers).map((i) => (
            <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-[150px_minmax(0,1fr)]">
              <input name={`n${i}v`} defaultValue={data.numbers[i]?.value} maxLength={L.numValue} className="field num" placeholder={t(["9 из 23", "до 100 тыс. ₽", "90 дней"][i])} aria-label={t("Цифра {n}", { n: i + 1 })} dir="auto" />
              <input name={`n${i}l`} defaultValue={data.numbers[i]?.label} maxLength={L.numLabel} className="field" placeholder={t(["тёплых контактов из анкеты", "цена первого шага", "до первого клиента на подписке"][i])} aria-label={t("Подпись к цифре {n}", { n: i + 1 })} dir="auto" />
            </div>
          ))}
        </fieldset>

        <fieldset className="card card-p grid grid-cols-1 gap-3">
          <legend className="sr-only">{t("График")}</legend>
          <div>
            <span className="text-head">{t("Один график")}</span>
            <p className="cap mt-1">{t("От двух до шести полос в одной единице измерения: доли сегментов, ответы опроса, ступени цен. Нечего сравнивать: оставьте пустым, график не появится.")}</p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_150px]">
            <input name="c_title" defaultValue={data.chart?.title} maxLength={L.chartTitle} className="field" placeholder={t("Что сравниваем")} aria-label={t("Название графика")} dir="auto" />
            <input name="c_unit" defaultValue={data.chart?.unit} maxLength={L.chartUnit} className="field" placeholder={t("Единица: шт., %, ₽")} aria-label={t("Единица измерения")} dir="auto" />
          </div>
          {range(L.rows).map((i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_110px] gap-2">
              <input name={`r${i}l`} defaultValue={data.chart?.rows[i]?.label} maxLength={L.rowLabel} className="field" placeholder={t("Полоса {n}", { n: i + 1 })} aria-label={t("Подпись полосы {n}", { n: i + 1 })} dir="auto" />
              <input name={`r${i}v`} defaultValue={data.chart?.rows[i]?.value ?? ""} inputMode="decimal" className="field num" placeholder={t("Число")} aria-label={t("Значение полосы {n}", { n: i + 1 })} />
            </div>
          ))}
        </fieldset>

        <fieldset className="card card-p grid grid-cols-1 gap-3">
          <legend className="sr-only">{t("Задачи")}</legend>
          <div>
            <span className="text-head">{t("Три главные задачи")}</span>
            <p className="cap mt-1">{t("Что следует из этапа. У задачи есть человек или роль и срок, иначе это пожелание.")}</p>
          </div>
          {range(L.tasks).map((i) => (
            <div key={i} className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1fr)_190px_170px]">
              <input name={`t${i}t`} defaultValue={data.tasks[i]?.title} maxLength={L.taskTitle} className="field" placeholder={t("Задача {n}: начните с глагола", { n: i + 1 })} aria-label={t("Задача {n}", { n: i + 1 })} dir="auto" />
              <input name={`t${i}o`} defaultValue={data.tasks[i]?.owner} maxLength={L.owner} className="field" placeholder={t("Кто отвечает")} aria-label={t("Кто отвечает за задачу {n}", { n: i + 1 })} dir="auto" />
              <input name={`t${i}d`} defaultValue={data.tasks[i]?.due} type="date" className="field" aria-label={t("Срок задачи {n}", { n: i + 1 })} />
            </div>
          ))}
        </fieldset>
      </form>
      <aside className="dcg-side">
        <div className="card card-p sign-card grid gap-3">
          <span className="lbl">{t("Подпись")}</span>
          <h3 dir="auto">{signerName}</h3>
          <p className="cap">{t("Вывод встанет на первую страницу этапа в документе. За него отвечает человек по имени, поэтому в документ попадает только подписанный вывод.")}</p>
          <ErrorNote text={state?.error} />
          <button type="submit" form="summary-form" name="intent" value="sign" disabled={pending} className="btn btn-primary btn-plain btn-red w-full">
            {pending ? t("Сохраняю…") : t("Подписать вывод")}
          </button>
          <button type="submit" form="summary-form" name="intent" value="draft" disabled={pending} className="btn w-full">
            {t("Сохранить черновик")}
          </button>
          <a href={cancelHref} className="btn btn-ghost w-full">
            {t("Отмена")}
          </a>
        </div>
        {aside}
      </aside>
    </div>
  );
}
