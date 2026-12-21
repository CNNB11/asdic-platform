"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import type { SurveyFormState } from "@/app/surveys/actions";
import type { SurveyMail } from "@/db/schema";
import { TEMPLATES } from "@/lib/surveys/templates";
import { useI18n } from "@/i18n/client";
import { SURVEYF } from "@/i18n/dict/surveyform";
import { keepForm } from "../keepForm";

function Note({ s }: { s: SurveyFormState }) {
  if (s?.error) return <p className="note-err">{s.error}</p>;
  if (s?.ok) return <p className="note-ok">{s.ok}</p>;
  return null;
}

/** Новая анкета: три вводные и способ сборки (ИИ, шаблон, пустая) */
export function NewSurveyForm({ action, cost }: { action: (s: SurveyFormState, fd: FormData) => Promise<SurveyFormState>; cost: string }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const { t, lang } = useI18n(SURVEYF);
  return (
    <div className="grid grid-cols-1 gap-6">
      <form action={formAction} onSubmit={keepForm(formAction)} className="card card-p grid grid-cols-1 gap-4">
        <div className="lbl">{t("Три вводные")}</div>
        <label className="grid gap-1.5">
          <span className="text-head">{t("Кто клиент и ниша")}</span>
          <span className="cap">{t("Кто проводит опрос, что продаёт, где работает.")}</span>
          <textarea name="client" className="field" dir="auto" rows={2} required placeholder={t("Например: производитель систем автоматики для заводов, работаем по всей России")} />
        </label>
        <label className="grid gap-1.5">
          <span className="text-head">{t("Зачем нужен опрос")}</span>
          <span className="cap">{t("Какие решения примете по ответам.")}</span>
          <textarea name="purpose" className="field" dir="auto" rows={2} required placeholder={t("Понять главные проблемы клиентов и их цену, выбрать сегмент для первого продукта")} />
        </label>
        <label className="grid gap-1.5">
          <span className="text-head">{t("Кому адресован")}</span>
          <textarea name="audience" className="field" dir="auto" rows={2} required placeholder={t("Главные инженеры и технические директора заводов 50–500 человек")} />
        </label>
        <label className="grid gap-1.5">
          <span className="text-head">{t("Дополнительно")}</span>
          <span className="cap">{t("Необязательно: цели, страны, направления. Чем больше вводных, тем точнее вопросы.")}</span>
          <textarea name="extra" className="field" dir="auto" rows={2} />
        </label>
        <fieldset className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <legend className="lbl mb-2">{t("Вид анкеты")}</legend>
          <label className="opt">
            <input type="radio" name="kind" value="customers" defaultChecked className="sr-only" />
            <b className="text-head">{t("Опрос покупателей")}</b>
            <span className="mt-1 block text-[14px]">{t("Короткий, на 5–8 минут. Рассчитан на много ответов и сравнение сегментов.")}</span>
          </label>
          <label className="opt">
            <input type="radio" name="kind" value="brief" className="sr-only" />
            <b className="text-head">{t("Бриф заказчика")}</b>
            <span className="mt-1 block text-[14px]">{t("Подробный, для одного человека. Даёт вводные для этапа «Анализ».")}</span>
          </label>
        </fieldset>
        <Note s={state} />
        <div className="flex flex-wrap items-center gap-3">
          <button name="mode" value="ai" className="btn btn-primary" disabled={pending}>
            {pending ? t("ИИ собирает вопросы…") : `${t("Собрать вопросы с ИИ")} · ${cost}`}
          </button>
          <button name="mode" value="blank" className="btn btn-ghost" disabled={pending} formNoValidate>
            {t("Пустая анкета")}
          </button>
          {pending && <span className="cap animate-pulse">{t("Около минуты")}</span>}
        </div>
      </form>
      <div className="grid grid-cols-1 gap-3" id="templates">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3>{t("Или начать с шаблона")}</h3>
          <a href="/demo/anketa" className="link text-[14px]">
            {t("Посмотреть пример с готовыми результатами")}
          </a>
        </div>
        {lang !== "ru" && <p className="cap">{t("Шаблоны пока на русском языке: вопросы можно перевести в редакторе.")}</p>}
        {TEMPLATES.map((tpl) => (
          <form key={tpl.key} action={formAction} className="card flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="grid gap-1">
              <span className="text-head">{t(tpl.title)}</span>
              <span className="cap">{t(tpl.blurb)}</span>
            </div>
            <button name="mode" value={tpl.key} className="btn btn-sm" disabled={pending}>
              {t("Взять шаблон")}
            </button>
          </form>
        ))}
      </div>
    </div>
  );
}

export function RecipientsForm({ action }: { action: (s: SurveyFormState, fd: FormData) => Promise<SurveyFormState> }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const { t } = useI18n(SURVEYF);
  const form = useRef<HTMLFormElement>(null);
  // После ошибки набранное остаётся (keepForm), после удачной загрузки форма очищается
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={formAction} onSubmit={keepForm(formAction)} className="grid grid-cols-1 gap-3">
      <label className="grid gap-1.5">
        <span className="text-head">{t("Файл Excel или CSV")}</span>
        <span className="cap">{t("Колонки с почтой, именем и компанией найдутся по заголовкам.")}</span>
        <input type="file" name="file" accept=".xlsx,.csv,.txt" className="field" />
      </label>
      <label className="grid gap-1.5">
        <span className="text-head">{t("Или вставьте списком")}</span>
        <span className="cap">{t("По строке на человека: почта; имя; компания.")}</span>
        <textarea name="text" className="field" dir="ltr" rows={4} placeholder={t("ivan@zavod.ru; Иван Петров; Завод Металл\nanna@agro.ru; Анна")} />
      </label>
      <label className="flex items-start gap-2">
        <input type="checkbox" name="consent" className="check mt-0.5" />
        <span className="text-sm">{t("У меня есть контакт или согласие каждого получателя на письма. Покупные базы не использую.")}</span>
      </label>
      <Note s={state} />
      <button className="btn w-fit" disabled={pending}>
        {pending ? t("Загружаю…") : t("Добавить получателей")}
      </button>
    </form>
  );
}

/** Загрузка ответов, собранных в другом сервисе */
export function ImportResponsesForm({ action, defaultOpen }: { action: (s: SurveyFormState, fd: FormData) => Promise<SurveyFormState>; defaultOpen: boolean }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const { t } = useI18n(SURVEYF);
  // Своё состояние, чтобы итог загрузки не прятался, когда страница обновится с новыми ответами
  const [open, setOpen] = useState(defaultOpen);
  return (
    <details className="card card-p" open={open || !!state} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
      <summary className="cursor-pointer text-head">{t("Загрузить ответы из Яндекс Форм, Google Форм или таблицы")}</summary>
      <form action={formAction} className="mt-4 grid grid-cols-1 gap-3">
        <label className="grid gap-1.5">
          <span className="text-head">{t("Файл выгрузки")}</span>
          <span className="cap">{t("Яндекс Формы: «Ответы» → «Скачать» → XLSX. Google Формы: «Ответы» → «Скачать ответы (.csv)». Вопросы сопоставляются по тексту.")}</span>
          <input type="file" name="file" accept=".xlsx,.csv,.tsv,.txt" className="field" required />
        </label>
        <label className="grid gap-1.5">
          <span className="cap">{t("Откуда ответы")}</span>
          <select name="source" className="field w-fit" defaultValue="yandex">
            <option value="yandex">{t("Яндекс Формы")}</option>
            <option value="google">{t("Google Формы")}</option>
            <option value="file">{t("Другая таблица")}</option>
          </select>
        </label>
        <p className="cap">{t("Имена, почты, телефоны и должности не переносятся: они остаются там, где их собирали. Повторная загрузка того же файла не создаёт дублей.")}</p>
        <Note s={state} />
        <button className="btn w-fit" disabled={pending}>
          {pending ? t("Загружаю…") : t("Загрузить ответы")}
        </button>
      </form>
    </details>
  );
}

export function MailForm({ action, mail }: { action: (s: SurveyFormState, fd: FormData) => Promise<SurveyFormState>; mail: SurveyMail }) {
  const [state, formAction, pending] = useActionState(action, undefined);
  const { t } = useI18n(SURVEYF);
  return (
    <form action={formAction} onSubmit={keepForm(formAction)} className="grid grid-cols-1 gap-3">
      <label className="grid gap-1.5">
        <span className="cap">{t("Имя отправителя")}</span>
        <input name="fromName" className="field" dir="auto" defaultValue={mail.fromName ?? ""} placeholder={t("Например: Анна, отдел исследований")} />
      </label>
      <label className="grid gap-1.5">
        <span className="cap">{t("Тема приглашения")}</span>
        <input name="subject" className="field" dir="auto" defaultValue={mail.subject ?? ""} />
      </label>
      <label className="grid gap-1.5">
        <span className="cap">
          {t("Текст приглашения")} (<bdi>{"{{name}}"}</bdi> {t("— имя,")} <bdi>{"{{link}}"}</bdi> {t("— личная ссылка на анкету")})
        </span>
        <textarea name="body" className="field" dir="auto" rows={8} defaultValue={mail.body ?? ""} />
      </label>
      <label className="grid gap-1.5">
        <span className="cap">{t("Тема напоминания")}</span>
        <input name="reminderSubject" className="field" dir="auto" defaultValue={mail.reminderSubject ?? ""} />
      </label>
      <label className="grid gap-1.5">
        <span className="cap">{t("Текст напоминания")}</span>
        <textarea name="reminderBody" className="field" dir="auto" rows={5} defaultValue={mail.reminderBody ?? ""} />
      </label>
      <p className="cap">{t("Ссылка на отписку добавляется в каждое письмо сама.")}</p>
      <Note s={state} />
      <button className="btn w-fit" disabled={pending}>
        {pending ? t("Сохраняю…") : t("Сохранить письмо")}
      </button>
    </form>
  );
}
