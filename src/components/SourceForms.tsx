"use client";
import { useActionState, useRef, useState } from "react";
import type { FormState } from "@/app/actions";
import { ErrorNote } from "./ui";
import { PendingNote, Submit } from "./Submit";

type Act = (s: FormState, fd: FormData) => Promise<FormState>;

export function UploadForm({ action }: { action: Act }) {
  const ref = useRef<HTMLFormElement>(null);
  const [names, setNames] = useState<string[]>([]);
  const [over, setOver] = useState(false);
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
        <h3>Загрузить файлы</h3>
        <p className="cap mt-1">Исследования, интервью, отчёты, прайсы, отзывы клиентов.</p>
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
          <span className="block text-head">
            {names.slice(0, 4).join(", ")}
            {names.length > 4 ? ` и ещё ${names.length - 4}` : ""}
          </span>
        ) : (
          <span className="block">
            Перетащите файлы сюда или <u className="text-head">выберите</u>
          </span>
        )}
        <span className="cap mt-1 block">PDF, DOCX, MD, TXT, CSV до 20 МБ. Сканы без текстового слоя пока не читаются.</span>
      </label>
      <ErrorNote text={state?.error} />
      <div>
        <Submit className="btn btn-primary btn-plain" pending="Загружаю и читаю…">
          Загрузить
        </Submit>
        <PendingNote text="Текст извлекается, ИИ делает краткое описание каждого файла." />
      </div>
    </form>
  );
}

export function NoteForm({ action }: { action: Act }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, act] = useActionState(async (s: FormState, fd: FormData) => {
    const r = await action(s, fd);
    if (!r?.error) ref.current?.reset();
    return r;
  }, undefined);
  return (
    <form ref={ref} action={act} className="card card-p grid grid-cols-1 gap-4">
      <div>
        <h3>Заметка или фрагмент страницы</h3>
        <p className="cap mt-1">Вставьте текст: выдержку из статьи, итоги разговора с клиентом, данные из CRM. Ссылка необязательна.</p>
      </div>
      <input name="title" className="field" placeholder="Название" required />
      <input name="url" className="field" placeholder="https://… (необязательно)" />
      <textarea name="text" rows={6} className="field" placeholder="Текст" required />
      <ErrorNote text={state?.error} />
      <div>
        <Submit className="btn">Добавить заметку</Submit>
      </div>
    </form>
  );
}
