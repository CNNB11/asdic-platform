"use client";
import { useActionState } from "react";
import type { FormState } from "@/app/actions";
import type { StageSummaryData } from "@/db/schema";
import { SUMMARY_LIMITS as L } from "@/lib/summary";
import { ErrorNote } from "./ui";

/** Форма вывода этапа: тезис, пояснение, три цифры, один график, три задачи. Подписывает человек. */
export function SummaryForm({ action, data, signerName, cancelHref, aiDraft, aside }: { action: (s: FormState, fd: FormData) => Promise<FormState>; data: StageSummaryData; signerName: string; cancelHref: string; aiDraft: boolean; aside?: React.ReactNode }) {
  const [state, act, pending] = useActionState(action, undefined);
  const range = (n: number) => Array.from({ length: n }, (_, i) => i);
  return (
    <div className="dcg">
      <form id="summary-form" action={act} className="grid min-w-0 grid-cols-1 gap-6">
        <div className={`${aiDraft ? "draft" : "card card-p"} grid grid-cols-1 gap-5`}>
          {aiDraft && <span className="draft-lb">Черновик ИИ: проверьте каждую цифру и срок по записям этапа</span>}
          <label className="grid gap-1.5">
            <span className="text-head">Главный вывод одной фразой</span>
            <span className="cap">Вывод, а не тема: не «Анализ рынка», а «Рынок растёт, но лидеры теряют клиентов на сроках». До {L.thesis} знаков.</span>
            <textarea name="thesis" defaultValue={data.thesis} rows={2} maxLength={L.thesis} className="field text-[19px]" />
          </label>
          <label className="grid gap-1.5">
            <span className="text-head">Пояснение</span>
            <span className="cap">Одно-два предложения: на чём вывод стоит и что из него следует. До {L.takeaway} знаков.</span>
            <textarea name="takeaway" defaultValue={data.takeaway} rows={3} maxLength={L.takeaway} className="field" />
          </label>
        </div>

        <fieldset className="card card-p grid grid-cols-1 gap-3">
          <legend className="sr-only">Три цифры</legend>
          <div>
            <span className="text-head">Три главные цифры</span>
            <p className="cap mt-1">Только те, что есть в записях этапа. Слева само число, справа что оно значит.</p>
          </div>
          {range(L.numbers).map((i) => (
            <div key={i} className="grid grid-cols-1 gap-2 sm:grid-cols-[150px_minmax(0,1fr)]">
              <input name={`n${i}v`} defaultValue={data.numbers[i]?.value} maxLength={L.numValue} className="field num" placeholder={["9 из 23", "до 100 тыс. ₽", "90 дней"][i]} aria-label={`Цифра ${i + 1}`} />
              <input name={`n${i}l`} defaultValue={data.numbers[i]?.label} maxLength={L.numLabel} className="field" placeholder={["тёплых контактов из анкеты", "цена первого шага", "до первого клиента на подписке"][i]} aria-label={`Подпись к цифре ${i + 1}`} />
            </div>
          ))}
        </fieldset>

        <fieldset className="card card-p grid grid-cols-1 gap-3">
          <legend className="sr-only">График</legend>
          <div>
            <span className="text-head">Один график</span>
            <p className="cap mt-1">От двух до шести полос в одной единице измерения: доли сегментов, ответы опроса, ступени цен. Нечего сравнивать: оставьте пустым, график не появится.</p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_150px]">
            <input name="c_title" defaultValue={data.chart?.title} maxLength={L.chartTitle} className="field" placeholder="Что сравниваем" aria-label="Название графика" />
            <input name="c_unit" defaultValue={data.chart?.unit} maxLength={L.chartUnit} className="field" placeholder="Единица: шт., %, ₽" aria-label="Единица измерения" />
          </div>
          {range(L.rows).map((i) => (
            <div key={i} className="grid grid-cols-[minmax(0,1fr)_110px] gap-2">
              <input name={`r${i}l`} defaultValue={data.chart?.rows[i]?.label} maxLength={L.rowLabel} className="field" placeholder={`Полоса ${i + 1}`} aria-label={`Подпись полосы ${i + 1}`} />
              <input name={`r${i}v`} defaultValue={data.chart?.rows[i]?.value ?? ""} inputMode="decimal" className="field num" placeholder="Число" aria-label={`Значение полосы ${i + 1}`} />
            </div>
          ))}
        </fieldset>

        <fieldset className="card card-p grid grid-cols-1 gap-3">
          <legend className="sr-only">Задачи</legend>
          <div>
            <span className="text-head">Три главные задачи</span>
            <p className="cap mt-1">Что следует из этапа. У задачи есть человек или роль и срок, иначе это пожелание.</p>
          </div>
          {range(L.tasks).map((i) => (
            <div key={i} className="grid grid-cols-1 gap-2 md:grid-cols-[minmax(0,1fr)_190px_170px]">
              <input name={`t${i}t`} defaultValue={data.tasks[i]?.title} maxLength={L.taskTitle} className="field" placeholder={`Задача ${i + 1}: начните с глагола`} aria-label={`Задача ${i + 1}`} />
              <input name={`t${i}o`} defaultValue={data.tasks[i]?.owner} maxLength={L.owner} className="field" placeholder="Кто отвечает" aria-label={`Кто отвечает за задачу ${i + 1}`} />
              <input name={`t${i}d`} defaultValue={data.tasks[i]?.due} type="date" className="field" aria-label={`Срок задачи ${i + 1}`} />
            </div>
          ))}
        </fieldset>
      </form>
      <aside className="dcg-side">
        <div className="card card-p sign-card grid gap-3">
          <span className="lbl">Подпись</span>
          <h3>{signerName}</h3>
          <p className="cap">Вывод встанет на первую страницу этапа в документе. За него отвечает человек по имени, поэтому в документ попадает только подписанный вывод.</p>
          <ErrorNote text={state?.error} />
          <button type="submit" form="summary-form" name="intent" value="sign" disabled={pending} className="btn btn-primary btn-plain btn-red w-full">
            {pending ? "Сохраняю…" : "Подписать вывод"}
          </button>
          <button type="submit" form="summary-form" name="intent" value="draft" disabled={pending} className="btn w-full">
            Сохранить черновик
          </button>
          <a href={cancelHref} className="btn btn-ghost w-full">
            Отмена
          </a>
        </div>
        {aside}
      </aside>
    </div>
  );
}
