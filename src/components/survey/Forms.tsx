"use client";
import { useActionState, useState } from "react";
import type { SurveyFormState } from "@/app/surveys/actions";
import type { SurveyMail } from "@/db/schema";
import { TEMPLATES } from "@/lib/surveys/templates";

function Note({ s }: { s: SurveyFormState }) {
  if (s?.error)
    return (
      <p className="rounded-lg border border-red/50 bg-red/10 px-3 py-2 text-sm text-head">
        {s.error}
      </p>
    );
  if (s?.ok) return <p className="cap text-head">{s.ok}</p>;
  return null;
}

/** Новая анкета: три вводные и способ сборки (ИИ, шаблон, пустая) */
export function NewSurveyForm({
  action,
  cost,
}: {
  action: (s: SurveyFormState, fd: FormData) => Promise<SurveyFormState>;
  cost: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <div className="grid gap-5">
      <form action={formAction} className="card grid gap-4 p-6">
        <h3>Собрать анкету по трём вводным</h3>
        <label className="grid gap-1.5">
          <span className="text-head">Кто клиент и ниша</span>
          <span className="cap">
            Кто проводит опрос, что продаёт, где работает.
          </span>
          <textarea
            name="client"
            className="field"
            rows={2}
            required
            placeholder="Например: производитель систем автоматики для заводов, Липецк, работаем по всей России"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-head">Зачем нужен опрос</span>
          <span className="cap">Какие решения примете по ответам.</span>
          <textarea
            name="purpose"
            className="field"
            rows={2}
            required
            placeholder="Понять главные проблемы клиентов и их цену, выбрать сегмент для первого продукта"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-head">Кому адресован</span>
          <textarea
            name="audience"
            className="field"
            rows={2}
            required
            placeholder="Главные инженеры и технические директора заводов 50–500 человек"
          />
        </label>
        <label className="grid gap-1.5">
          <span className="text-head">Дополнительно</span>
          <span className="cap">
            Необязательно: цели, страны, направления. Чем больше вводных, тем
            точнее вопросы.
          </span>
          <textarea name="extra" className="field" rows={2} />
        </label>
        <fieldset className="flex flex-wrap gap-4">
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="kind"
              value="customers"
              defaultChecked
              className="accent-white"
            />{" "}
            Опрос покупателей (5–8 минут, много ответов)
          </label>
          <label className="flex items-center gap-2">
            <input
              type="radio"
              name="kind"
              value="brief"
              className="accent-white"
            />{" "}
            Бриф заказчика (подробный)
          </label>
        </fieldset>
        <Note s={state} />
        <div className="flex flex-wrap items-center gap-3">
          <button
            name="mode"
            value="ai"
            className="btn btn-primary"
            disabled={pending}
          >
            {pending
              ? "ИИ собирает вопросы…"
              : `Собрать вопросы с ИИ · ${cost}`}
          </button>
          <button
            name="mode"
            value="blank"
            className="btn btn-ghost"
            disabled={pending}
            formNoValidate
          >
            Пустая анкета
          </button>
          {pending && <span className="cap animate-pulse">Около минуты</span>}
        </div>
      </form>
      <div className="grid gap-3">
        <h3>Или начать с шаблона</h3>
        {TEMPLATES.map((t) => (
          <form
            key={t.key}
            action={formAction}
            className="card flex flex-wrap items-center justify-between gap-3 p-4"
          >
            <div className="grid gap-1">
              <span className="text-head">{t.title}</span>
              <span className="cap">{t.blurb}</span>
            </div>
            <button
              name="mode"
              value={t.key}
              className="btn"
              disabled={pending}
            >
              Взять шаблон
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}

export function RecipientsForm({
  action,
}: {
  action: (s: SurveyFormState, fd: FormData) => Promise<SurveyFormState>;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="grid gap-3">
      <label className="grid gap-1.5">
        <span className="text-head">Файл Excel или CSV</span>
        <span className="cap">
          Колонки с почтой, именем и компанией найдутся по заголовкам.
        </span>
        <input
          type="file"
          name="file"
          accept=".xlsx,.csv,.txt"
          className="field"
        />
      </label>
      <label className="grid gap-1.5">
        <span className="text-head">Или вставьте списком</span>
        <span className="cap">
          По строке на человека: почта; имя; компания.
        </span>
        <textarea
          name="text"
          className="field"
          rows={4}
          placeholder={
            "ivan@zavod.ru; Иван Петров; Завод Металл\nanna@agro.ru; Анна"
          }
        />
      </label>
      <label className="flex items-start gap-2">
        <input type="checkbox" name="consent" className="mt-1 accent-white" />
        <span className="text-sm">
          У меня есть контакт или согласие каждого получателя на письма.
          Покупные базы не использую.
        </span>
      </label>
      <Note s={state} />
      <button className="btn w-fit" disabled={pending}>
        {pending ? "Загружаю…" : "Добавить получателей"}
      </button>
    </form>
  );
}

/** Загрузка ответов, собранных в другом сервисе */
export function ImportResponsesForm({
  action,
  defaultOpen,
}: {
  action: (s: SurveyFormState, fd: FormData) => Promise<SurveyFormState>;
  defaultOpen: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  // Своё состояние, чтобы итог загрузки не прятался, когда страница обновится с новыми ответами
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details
      className="card p-5"
      open={open || !!state}
      onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
    >
      <summary className="cursor-pointer text-head">
        Загрузить ответы из Яндекс Форм, Google Форм или таблицы
      </summary>
      <form action={formAction} className="mt-4 grid gap-3">
        <label className="grid gap-1.5">
          <span className="text-head">Файл выгрузки</span>
          <span className="cap">
            Яндекс Формы: «Ответы» → «Скачать» → XLSX. Google Формы: «Ответы» →
            «Скачать ответы (.csv)». Вопросы сопоставляются по тексту.
          </span>
          <input
            type="file"
            name="file"
            accept=".xlsx,.csv,.tsv,.txt"
            className="field"
            required
          />
        </label>
        <label className="grid gap-1.5">
          <span className="cap">Откуда ответы</span>
          <select name="source" className="field w-fit" defaultValue="yandex">
            <option value="yandex">Яндекс Формы</option>
            <option value="google">Google Формы</option>
            <option value="file">Другая таблица</option>
          </select>
        </label>
        <p className="cap">
          Имена, почты, телефоны и должности не переносятся: они остаются там,
          где их собирали. Повторная загрузка того же файла не создаёт дублей.
        </p>
        <Note s={state} />
        <button className="btn w-fit" disabled={pending}>
          {pending ? "Загружаю…" : "Загрузить ответы"}
        </button>
      </form>
    </details>
  );
}

export function MailForm({
  action,
  mail,
}: {
  action: (s: SurveyFormState, fd: FormData) => Promise<SurveyFormState>;
  mail: SurveyMail;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);
  return (
    <form action={formAction} className="grid gap-3">
      <label className="grid gap-1.5">
        <span className="cap">Имя отправителя</span>
        <input
          name="fromName"
          className="field"
          defaultValue={mail.fromName ?? ""}
          placeholder="Например: Казбек, Арт Автоматика"
        />
      </label>
      <label className="grid gap-1.5">
        <span className="cap">Тема приглашения</span>
        <input
          name="subject"
          className="field"
          defaultValue={mail.subject ?? ""}
        />
      </label>
      <label className="grid gap-1.5">
        <span className="cap">
          Текст приглашения ({"{{name}}"} — имя, {"{{link}}"} — личная ссылка на
          анкету)
        </span>
        <textarea
          name="body"
          className="field"
          rows={8}
          defaultValue={mail.body ?? ""}
        />
      </label>
      <label className="grid gap-1.5">
        <span className="cap">Тема напоминания</span>
        <input
          name="reminderSubject"
          className="field"
          defaultValue={mail.reminderSubject ?? ""}
        />
      </label>
      <label className="grid gap-1.5">
        <span className="cap">Текст напоминания</span>
        <textarea
          name="reminderBody"
          className="field"
          rows={5}
          defaultValue={mail.reminderBody ?? ""}
        />
      </label>
      <p className="cap">Ссылка на отписку добавляется в каждое письмо сама.</p>
      <Note s={state} />
      <button className="btn w-fit" disabled={pending}>
        {pending ? "Сохраняю…" : "Сохранить письмо"}
      </button>
    </form>
  );
}
