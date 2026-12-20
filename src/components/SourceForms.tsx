"use client";
import { useActionState, useRef, useState } from "react";
import type { FormState } from "@/app/actions";
import { ErrorNote } from "./ui";
import { PendingNote, Submit } from "./Submit";
import { keepForm } from "./keepForm";
import { useI18n } from "@/i18n/client";
import { INPUTS } from "@/i18n/dict/inputs";

type Act = (s: FormState, fd: FormData) => Promise<FormState>;

export function UploadForm({ action }: { action: Act }) {
  const ref = useRef<HTMLFormElement>(null);
  const [names, setNames] = useState<string[]>([]);
  const [over, setOver] = useState(false);
  const { t } = useI18n(INPUTS);
  const [state, act] = useActionState(async (s: FormState, fd: FormData) => {
    const r = await action(s, fd);
    if (!r?.error) {
      ref.current?.reset();
      setNames([]);
    }
    return r;
  }, undefined);
  return (
    <form ref={ref} action={act} className="card card-p grid grid-cols-1 gap-4">
      <div>
        <h3>{t("Загрузить файлы")}</h3>
        <p className="cap mt-1">{t("Исследования, интервью, отчёты, прайсы, отзывы клиентов.")}</p>
      </div>
      <label className={`drop relative block cursor-pointer ${over ? "border-head" : ""}`} onDragEnter={() => setOver(true)} onDragLeave={() => setOver(false)} onDrop={() => setOver(false)}>
        <input
          type="file"
          name="files"
          multiple
          accept=".pdf,.docx,.md,.txt,.csv"
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          onChange={(e) => setNames(Array.from(e.target.files ?? []).map((f) => f.name))}
        />
        {names.length ? (
          <span className="block text-head" dir="auto">
            {names.slice(0, 4).join(", ")}
            {names.length > 4 ? ` ${t("и ещё {n}", { n: names.length - 4 })}` : ""}
          </span>
        ) : (
          <span className="block">
            {t("Перетащите файлы сюда или")} <u className="text-head">{t("выберите")}</u>
          </span>
        )}
        <span className="cap mt-1 block">{t("PDF, DOCX, MD, TXT, CSV до 20 МБ. Сканы без текстового слоя пока не читаются.")}</span>
      </label>
      <ErrorNote text={state?.error} />
      <div>
        <Submit className="btn btn-primary btn-plain" pending={t("Загружаю и читаю…")}>
          {t("Загрузить")}
        </Submit>
        <PendingNote text={t("Текст извлекается, ИИ делает краткое описание каждого файла.")} />
      </div>
    </form>
  );
}

export function NoteForm({ action }: { action: Act }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, act, pending] = useActionState(async (s: FormState, fd: FormData) => {
    const r = await action(s, fd);
    if (!r?.error) ref.current?.reset();
    return r;
  }, undefined);
  const { t } = useI18n(INPUTS);
  return (
    <form ref={ref} action={act} onSubmit={keepForm(act)} className="card card-p grid grid-cols-1 gap-4">
      <div>
        <h3>{t("Заметка или фрагмент страницы")}</h3>
        <p className="cap mt-1">{t("Вставьте текст: выдержку из статьи, итоги разговора с клиентом, данные из CRM. Ссылка необязательна.")}</p>
      </div>
      <input name="title" className="field" placeholder={t("Название")} dir="auto" required />
      <input name="url" className="field" placeholder={t("https://… (необязательно)")} dir="ltr" />
      <textarea name="text" rows={6} className="field" placeholder={t("Текст")} dir="auto" required />
      <ErrorNote text={state?.error} />
      <div>
        <button type="submit" className="btn" disabled={pending}>
          {pending ? t("Сохраняю…") : t("Добавить заметку")}
        </button>
      </div>
    </form>
  );
}
