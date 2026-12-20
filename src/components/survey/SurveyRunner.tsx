"use client";
import { useEffect, useMemo, useState } from "react";
import type { SurveyQuestion } from "@/db/schema";
import { OTHER, isAnswered, otherKey, visibleQuestions, type Answers } from "@/lib/surveys/logic";

interface Props {
  token: string;
  r?: string;
  title: string;
  /** От чьего имени анкета: имя отправителя из письма, если оно задано */
  from?: string;
  intro: string;
  thanks: string;
  questions: SurveyQuestion[];
  live: boolean;
  preview?: boolean;
}

interface Saved {
  responseId?: string;
  answers: Answers;
  idx: number;
  done?: boolean;
}

/** Прохождение анкеты: по одному вопросу на экране, прогресс, ветвление, можно прерваться и продолжить по той же ссылке */
export function SurveyRunner({ token, r, title, from, intro, thanks, questions, live, preview }: Props) {
  const key = `asdic_s_${token}${r ? `_${r}` : ""}`;
  const [st, setSt] = useState<Saved>({ answers: {}, idx: -1 });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (preview) return;
    try {
      const raw = localStorage.getItem(key);
      // Восстанавливаем прерванную анкету после загрузки страницы
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setSt(JSON.parse(raw) as Saved);
    } catch {}
  }, [key, preview]);

  const persist = (s: Saved) => {
    setSt(s);
    if (preview) return;
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch {}
  };

  const visible = useMemo(() => visibleQuestions(questions, st.answers), [questions, st.answers]);
  const idx = Math.min(st.idx, visible.length - 1);
  const q = idx >= 0 ? visible[idx] : null;
  const minutes = Math.max(2, Math.round(questions.filter((x) => x.type !== "info").length / 4));

  async function save(answers: Answers, at: string | null, done: boolean): Promise<{ ok: boolean; responseId?: string; at?: string }> {
    if (preview) return { ok: true };
    const res = await fetch(`/api/s/${token}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ responseId: st.responseId, r, answers, at, done }),
    });
    const j = (await res.json().catch(() => ({}))) as { responseId?: string; error?: string; at?: string };
    if (!res.ok) {
      setErr(j.error ?? "Не удалось сохранить ответ. Проверьте интернет и нажмите ещё раз.");
      return { ok: false, at: j.at };
    }
    return { ok: true, responseId: j.responseId };
  }

  const set = (id: string, v: unknown) => {
    setErr("");
    persist({ ...st, answers: { ...st.answers, [id]: v } });
  };

  async function next() {
    if (!q) return;
    if (q.required && !isAnswered(q, st.answers)) {
      setErr(q.type === "consent" ? "Без согласия анкету отправить нельзя" : "Это обязательный вопрос");
      return;
    }
    const last = idx === visible.length - 1;
    setBusy(true);
    const r1 = await save(st.answers, q.id, last);
    setBusy(false);
    if (!r1.ok) {
      if (r1.at) {
        const i = visible.findIndex((x) => x.id === r1.at);
        if (i >= 0) persist({ ...st, idx: i });
      }
      return;
    }
    persist({ ...st, responseId: r1.responseId ?? st.responseId, idx: last ? idx : idx + 1, done: last || st.done });
    if (typeof window !== "undefined") window.scrollTo({ top: 0 });
  }

  if (!live && !preview) {
    return (
      <Shell title={title} from={from}>
        <div className="my-auto grid gap-2 text-center">
          <h2>Сбор ответов закрыт</h2>
          <p>Анкета сейчас не принимает ответы. Спасибо, что заглянули.</p>
        </div>
      </Shell>
    );
  }

  if (st.done) {
    return (
      <Shell title={title} from={from} step="готово" value={100}>
        <div className="my-auto grid gap-3 py-10 text-center">
          <h2>Спасибо, ответы получены</h2>
          <p className="mx-auto max-w-md">{thanks || "Ответы сохранены."}</p>
        </div>
        {st.responseId && !preview && (
          <a className="btn w-full justify-center" href={`/s/${token}/report/${st.responseId}`}>
            Посмотреть, где вы относительно других
          </a>
        )}
        {preview && (
          <button type="button" className="btn w-full justify-center" onClick={() => setSt({ answers: {}, idx: -1 })}>
            Пройти ещё раз
          </button>
        )}
      </Shell>
    );
  }

  if (!q) {
    return (
      <Shell title={title} from={from} step={`около ${minutes} мин`} value={0}>
        <h1 className="mt-6 text-[28px] leading-[1.15] md:text-[34px]">{title}</h1>
        {intro && <p className="mt-4 whitespace-pre-wrap">{intro}</p>}
        <p className="mt-4 text-[14px]">Вопросов: {visible.filter((x) => x.type !== "info").length}. Можно прерваться и продолжить по этой же ссылке.</p>
        <button type="button" className="btn btn-primary mt-8 w-full justify-center md:w-fit" onClick={() => persist({ ...st, idx: 0 })} disabled={visible.length === 0}>
          {Object.keys(st.answers).length ? "Продолжить" : "Начать"}
        </button>
      </Shell>
    );
  }

  const progress = Math.round((idx / Math.max(1, visible.length)) * 100);
  const v = st.answers[q.id];
  return (
    <Shell title={title} from={from} step={`${idx + 1} из ${visible.length}`} value={progress}>
      {q.block && <p className="lbl mt-5">{q.block}</p>}
      <div className={`${q.block ? "mt-2" : "mt-6"} grid grid-cols-1 gap-4`}>
        <h2 className="text-[22px] leading-snug md:text-[26px]">{q.text}</h2>
        {q.help && <p className="-mt-2 whitespace-pre-wrap text-[14px]">{q.help}</p>}
        {q.type === "multi" && <p className="-mt-2 text-[14px]">Можно выбрать несколько</p>}
        {(q.type === "single" || q.type === "multi") && (
          <div className="grid grid-cols-1 gap-2">
            {[...(q.options ?? []), ...(q.other ? [{ id: OTHER, label: "Другое" }] : [])].map((o) => {
              const checked = q.type === "single" ? v === o.id : Array.isArray(v) && v.includes(o.id);
              return (
                <label key={o.id} className="opt" style={{ padding: "12px 14px" }}>
                  <input
                    type={q.type === "single" ? "radio" : "checkbox"}
                    name={q.id}
                    checked={!!checked}
                    className="sr-only"
                    onChange={(e) => {
                      if (q.type === "single") set(q.id, o.id);
                      else {
                        const cur = Array.isArray(v) ? (v as string[]) : [];
                        set(q.id, e.target.checked ? [...cur, o.id] : cur.filter((x) => x !== o.id));
                      }
                    }}
                  />
                  <span className={checked ? "text-head" : ""}>{o.label}</span>
                </label>
              );
            })}
            {q.other && (q.type === "single" ? v === OTHER : Array.isArray(v) && v.includes(OTHER)) && (
              <input className="field" autoFocus placeholder="Уточните" value={String(st.answers[otherKey(q.id)] ?? "")} onChange={(e) => set(otherKey(q.id), e.target.value)} />
            )}
          </div>
        )}
        {q.type === "scale" && q.scale && (
          <div>
            <div className="flex flex-wrap gap-1.5">
              {Array.from({ length: q.scale.max - q.scale.min + 1 }, (_, i) => q.scale!.min + i).map((n) => (
                <button key={n} type="button" onClick={() => set(q.id, n)} aria-pressed={v === n} className="btn min-w-11 justify-center" style={v === n ? { borderColor: "var(--head)", boxShadow: "inset 0 0 0 1px var(--head)", color: "var(--head)" } : undefined}>
                  {n}
                </button>
              ))}
            </div>
            {(q.scale.minLabel || q.scale.maxLabel) && (
              <div className="mt-2 flex justify-between text-[13.5px]">
                <span>{q.scale.minLabel}</span>
                <span>{q.scale.maxLabel}</span>
              </div>
            )}
          </div>
        )}
        {q.type === "number" && <input className="field max-w-60" inputMode="decimal" value={v == null ? "" : String(v)} onChange={(e) => set(q.id, e.target.value)} />}
        {(q.type === "text" || q.type === "email" || q.type === "phone") && (
          <input className="field" type={q.type === "email" ? "email" : q.type === "phone" ? "tel" : "text"} value={String(v ?? "")} onChange={(e) => set(q.id, e.target.value)} onKeyDown={(e) => e.key === "Enter" && next()} />
        )}
        {q.type === "longtext" && <textarea className="field" rows={5} value={String(v ?? "")} onChange={(e) => set(q.id, e.target.value)} />}
        {q.type === "consent" && (
          <label className="flex items-start gap-3">
            <input type="checkbox" className="check mt-0.5" checked={v === true} onChange={(e) => set(q.id, e.target.checked)} />
            <span className="text-head">Да, согласен(на)</span>
          </label>
        )}
        {err && <p className="note-err">{err}</p>}
        {!q.required && q.type !== "info" && !isAnswered(q, st.answers) && <p className="text-[13.5px]">Вопрос можно пропустить</p>}
      </div>
      <div className="mt-auto grid grid-cols-[auto_minmax(0,1fr)] gap-2 pt-8 md:mt-0 md:flex md:justify-start">
        {idx > 0 ? (
          <button type="button" className="btn justify-center" onClick={() => persist({ ...st, idx: idx - 1 })}>
            Назад
          </button>
        ) : (
          <span className="md:hidden" />
        )}
        <button type="button" className="btn btn-primary justify-center md:min-w-40" onClick={next} disabled={busy}>
          {busy ? "Сохраняю…" : idx === visible.length - 1 ? "Отправить" : "Дальше"}
        </button>
      </div>
    </Shell>
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");

/** Экран участника: сверху от кого анкета и сколько осталось, тонкая линия прогресса; платформа здесь почти не видна */
function Shell({ title, from, step, value, children }: { title: string; from?: string; step?: string; value?: number; children: React.ReactNode }) {
  const who = from?.trim() || title;
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-6 pt-5 md:pb-12 md:pt-8">
      <div className="flex items-center gap-2.5">
        {from?.trim() && <span className="av">{initials(from)}</span>}
        <span className="min-w-0 flex-1 truncate text-[14px]">{who}</span>
        {step && <span className="cap num">{step}</span>}
      </div>
      {value != null && (
        <div className="ln" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} style={{ "--v": `${value}%` } as React.CSSProperties}>
          <i />
        </div>
      )}
      {children}
    </main>
  );
}
