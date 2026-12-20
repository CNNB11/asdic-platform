"use client";
import { useEffect, useMemo, useState } from "react";
import type { SurveyQuestion } from "@/db/schema";
import { OTHER, isAnswered, otherKey, visibleQuestions, type Answers } from "@/lib/surveys/logic";

interface Props {
  token: string;
  r?: string;
  title: string;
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
export function SurveyRunner({ token, r, title, intro, thanks, questions, live, preview }: Props) {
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
      <Shell title={title}>
        <p>Анкета сейчас не принимает ответы. Спасибо, что заглянули.</p>
      </Shell>
    );
  }

  if (st.done) {
    return (
      <Shell title={title}>
        <p className="text-head">{thanks || "Спасибо! Ответы сохранены."}</p>
        {st.responseId && !preview && (
          <a className="btn mt-4 w-fit" href={`/s/${token}/report/${st.responseId}`}>
            Посмотреть, где вы относительно других
          </a>
        )}
        {preview && (
          <button type="button" className="btn mt-4 w-fit" onClick={() => setSt({ answers: {}, idx: -1 })}>
            Пройти ещё раз
          </button>
        )}
      </Shell>
    );
  }

  if (!q) {
    return (
      <Shell title={title}>
        {intro && <p className="whitespace-pre-wrap">{intro}</p>}
        <p className="cap mt-3">Около {minutes} минут · можно прерваться и продолжить по этой же ссылке</p>
        <button type="button" className="btn btn-primary mt-6 w-fit" onClick={() => persist({ ...st, idx: 0 })} disabled={visible.length === 0}>
          {Object.keys(st.answers).length ? "Продолжить" : "Начать"}
        </button>
      </Shell>
    );
  }

  const progress = Math.round((idx / Math.max(1, visible.length)) * 100);
  const v = st.answers[q.id];
  return (
    <Shell title={title}>
      <div className="h-1 w-full overflow-hidden rounded bg-panel-2" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-1 bg-head transition-all" style={{ width: `${progress}%` }} />
      </div>
      <p className="cap mt-2">
        {q.block ? `${q.block} · ` : ""}
        {idx + 1} из {visible.length}
      </p>
      <div className="mt-6 grid gap-4">
        <h2>{q.text}</h2>
        {q.help && <p className="cap -mt-2 whitespace-pre-wrap">{q.help}</p>}
        {(q.type === "single" || q.type === "multi") && (
          <div className="grid gap-2">
            {[...(q.options ?? []), ...(q.other ? [{ id: OTHER, label: "Другое" }] : [])].map((o) => {
              const checked = q.type === "single" ? v === o.id : Array.isArray(v) && v.includes(o.id);
              return (
                <label key={o.id} className={`card flex cursor-pointer items-start gap-3 px-4 py-3 ${checked ? "border-[#888]" : "hover:border-[#444]"}`}>
                  <input
                    type={q.type === "single" ? "radio" : "checkbox"}
                    name={q.id}
                    checked={!!checked}
                    className="mt-1 accent-white"
                    onChange={(e) => {
                      if (q.type === "single") set(q.id, o.id);
                      else {
                        const cur = Array.isArray(v) ? (v as string[]) : [];
                        set(q.id, e.target.checked ? [...cur, o.id] : cur.filter((x) => x !== o.id));
                      }
                    }}
                  />
                  <span className="text-head">{o.label}</span>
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
                <button key={n} type="button" onClick={() => set(q.id, n)} className={`btn min-w-11 justify-center ${v === n ? "btn-primary" : ""}`}>
                  {n}
                </button>
              ))}
            </div>
            {(q.scale.minLabel || q.scale.maxLabel) && (
              <div className="cap mt-2 flex justify-between">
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
            <input type="checkbox" className="mt-1 size-4 accent-white" checked={v === true} onChange={(e) => set(q.id, e.target.checked)} />
            <span className="text-head">Да, согласен(на)</span>
          </label>
        )}
        {err && <p className="rounded-lg border border-red/50 bg-red/10 px-3 py-2 text-sm text-head">{err}</p>}
        <div className="mt-2 flex items-center gap-3">
          {idx > 0 && (
            <button type="button" className="btn btn-ghost" onClick={() => persist({ ...st, idx: idx - 1 })}>
              Назад
            </button>
          )}
          <button type="button" className="btn btn-primary" onClick={next} disabled={busy}>
            {busy ? "Сохраняю…" : idx === visible.length - 1 ? "Отправить" : "Далее"}
          </button>
          {!q.required && q.type !== "info" && !isAnswered(q, st.answers) && <span className="cap">Можно пропустить</span>}
        </div>
      </div>
    </Shell>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto grid min-h-screen max-w-2xl content-start gap-2 px-4 py-10">
      <p className="cap">{title}</p>
      <div className="mt-4 grid">{children}</div>
    </main>
  );
}
