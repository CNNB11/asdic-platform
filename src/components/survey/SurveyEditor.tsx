"use client";
import { useActionState, useState } from "react";
import type { SurveyQuestion, SurveyScoring } from "@/db/schema";
import { DEFAULT_SCORING, QTYPE_LABEL, qid } from "@/lib/surveys/logic";
import type { SurveyFormState } from "@/app/surveys/actions";
import { useI18n } from "@/i18n/client";
import { inPhrase } from "@/i18n/core";
import { SURVEYF } from "@/i18n/dict/surveyform";
import { keepForm } from "../keepForm";

interface Props {
  action: (s: SurveyFormState, fd: FormData) => Promise<SurveyFormState>;
  title: string;
  intro: string;
  thanks: string;
  questions: SurveyQuestion[];
  scoring: SurveyScoring | null;
  levels: { key: string; label: string }[];
}

const CHOICE = (t: SurveyQuestion["type"]) => t === "single" || t === "multi";

/** Редактор анкеты: вопросы, варианты с баллами горячести, ветвление, уровни ASDIC */
export function SurveyEditor(p: Props) {
  const { t, lang } = useI18n(SURVEYF);
  const [qs, setQs] = useState<SurveyQuestion[]>(p.questions);
  const [open, setOpen] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [state, formAction, pending] = useActionState(async (s: SurveyFormState, fd: FormData) => {
    const r = await p.action(s, fd);
    if (r?.ok) setDirty(false);
    return r;
  }, undefined);
  const sc = p.scoring ?? DEFAULT_SCORING;

  const upd = (i: number, patch: Partial<SurveyQuestion>) => {
    setDirty(true);
    setQs((cur) => cur.map((q, j) => (j === i ? { ...q, ...patch } : q)));
  };
  const move = (i: number, d: number) => {
    setDirty(true);
    setQs((cur) => {
      const n = [...cur];
      const j = i + d;
      if (j < 0 || j >= n.length) return cur;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });
  };
  const add = (after: number) => {
    const q: SurveyQuestion = { id: qid(), type: "single", text: t("Новый вопрос"), block: qs[after]?.block, options: [{ id: qid(), label: t("Вариант 1") }, { id: qid(), label: t("Вариант 2") }] };
    setDirty(true);
    setQs((cur) => [...cur.slice(0, after + 1), q, ...cur.slice(after + 1)]);
    setOpen(q.id);
  };
  const remove = (i: number) => {
    const id = qs[i].id;
    setDirty(true);
    // Условия, которые ссылались на удалённый вопрос, снимаются
    setQs((cur) => cur.filter((_, j) => j !== i).map((q) => (q.showIf?.q === id ? { ...q, showIf: null } : q)));
  };

  return (
    <form action={formAction} onSubmit={keepForm(formAction)} className="grid grid-cols-1 gap-6" onChange={() => setDirty(true)}>
      <input type="hidden" name="questions" value={JSON.stringify(qs)} />
      <section className="card card-p grid grid-cols-1 gap-4">
        <label className="grid gap-1.5">
          <span className="lbl">{t("Название")}</span>
          <input name="title" className="field" dir="auto" defaultValue={p.title} />
        </label>
        <label className="grid gap-1.5">
          <span className="lbl">{t("Вступление для участника")}</span>
          <span className="text-[14px]">{t("Кто спрашивает, зачем, что человек получит взамен, сколько минут, как используются ответы.")}</span>
          <textarea name="intro" className="field" dir="auto" rows={4} defaultValue={p.intro} />
        </label>
        <label className="grid gap-1.5">
          <span className="lbl">{t("Текст после отправки")}</span>
          <input name="thanks" className="field" dir="auto" defaultValue={p.thanks} />
        </label>
      </section>

      <section className="card" style={{ padding: "18px 18px 14px" }}>
        <div className="flex flex-wrap items-baseline justify-between gap-2 px-1.5 pb-3">
          <h3>
            {t("Вопросы")} <span className="dim num">{qs.filter((q) => q.type !== "info").length}</span>
          </h3>
          <span className="text-[14px]">{t("Строка раскрывается по нажатию. Баллы у вариантов считают горячесть контакта.")}</span>
        </div>
        {qs.length === 0 && (
          <button type="button" className="btn btn-sm mx-1.5 mb-2 w-fit" onClick={() => add(-1)}>
            {t("Добавить первый вопрос")}
          </button>
        )}
        {qs.map((q, i) => {
          const isOpen = open === q.id;
          const prior = qs.slice(0, i).filter((x) => CHOICE(x.type) && x.options?.length);
          const parent = prior.find((x) => x.id === q.showIf?.q);
          const showBlock = q.block && q.block !== qs[i - 1]?.block;
          return (
            <div key={q.id}>
              {showBlock && <div className="lbl px-1.5 pb-2 pt-5" dir="auto">{q.block}</div>}
              <details className="lv" open={isOpen}>
                <summary
                  onClick={(e) => {
                    e.preventDefault();
                    setOpen(isOpen ? null : q.id);
                  }}
                >
                  <span className="cap num">{i + 1}</span>
                  <span className="min-w-0">
                    <bdi>{q.text}</bdi>
                    <small>
                      {[
                        inPhrase(lang, t(QTYPE_LABEL[q.type])),
                        q.showIf ? t("видят не все: если «{q}…»", { q: (qs.find((x) => x.id === q.showIf!.q)?.text ?? "").slice(0, 40) }) : "",
                        q.segment ? t("сегмент") : "",
                        q.personal ? t("личные данные") : "",
                        q.callReady ? t("готов к звонку") : "",
                        q.options?.some((o) => o.points) ? t("баллы") : "",
                        q.level ? t("в план: {level}", { level: p.levels.find((l) => l.key === q.level)?.label ?? "" }) : "",
                      ]
                        .filter(Boolean)
                        .join(" · ")}
                    </small>
                  </span>
                  {q.type !== "info" && <span className="chip">{q.required ? t("Обязательный") : t("По желанию")}</span>}
                </summary>
                {isOpen && (
                  <div className="lv-body">
                    <label className="grid gap-1.5">
                      <span className="cap">{t("Вопрос")}</span>
                      <textarea className="field" dir="auto" rows={2} value={q.text} onChange={(e) => upd(i, { text: e.target.value })} />
                    </label>
                    <label className="grid gap-1.5">
                      <span className="cap">{t("Подсказка или пример ответа")}</span>
                      <input className="field" dir="auto" value={q.help ?? ""} onChange={(e) => upd(i, { help: e.target.value })} />
                    </label>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                      <label className="grid gap-1.5">
                        <span className="cap">{t("Тип ответа")}</span>
                        <select
                          className="field"
                          value={q.type}
                          onChange={(e) => {
                            const ty = e.target.value as SurveyQuestion["type"];
                            upd(i, {
                              type: ty,
                              options: CHOICE(ty) ? (q.options?.length ? q.options : [{ id: qid(), label: t("Вариант 1") }]) : undefined,
                              scale: ty === "scale" ? (q.scale ?? { min: 1, max: 10 }) : undefined,
                            });
                          }}
                        >
                          {Object.entries(QTYPE_LABEL).map(([k, v]) => (
                            <option key={k} value={k}>
                              {t(v)}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="grid gap-1.5">
                        <span className="cap">{t("Блок (экран)")}</span>
                        <input className="field" dir="auto" value={q.block ?? ""} onChange={(e) => upd(i, { block: e.target.value })} />
                      </label>
                      <label className="grid gap-1.5">
                        <span className="cap">{t("Куда ложится в ASDIC")}</span>
                        <select className="field" value={q.level ?? ""} onChange={(e) => upd(i, { level: e.target.value || undefined })}>
                          <option value="">{t("Никуда")}</option>
                          {p.levels.map((l) => (
                            <option key={l.key} value={l.key}>
                              {l.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {CHOICE(q.type) && (
                      <div className="grid gap-2">
                        <span className="cap">{t("Варианты и баллы горячести (0 — не влияет)")}</span>
                        {(q.options ?? []).map((o, k) => (
                          <div key={o.id} className="flex items-center gap-2">
                            <input
                              className="field"
                              dir="auto"
                              value={o.label}
                              onChange={(e) => upd(i, { options: q.options!.map((x, m) => (m === k ? { ...x, label: e.target.value } : x)) })}
                            />
                            <select
                              className="field w-20"
                              aria-label={t("Баллы")}
                              value={o.points ?? 0}
                              onChange={(e) => upd(i, { options: q.options!.map((x, m) => (m === k ? { ...x, points: Number(e.target.value) || undefined } : x)) })}
                            >
                              {[-2, -1, 0, 1, 2, 3].map((n) => (
                                <option key={n} value={n}>
                                  {n > 0 ? `+${n}` : n}
                                </option>
                              ))}
                            </select>
                            <button type="button" className="btn btn-ghost btn-sm px-2" aria-label={t("Удалить вариант")} onClick={() => upd(i, { options: q.options!.filter((_, m) => m !== k) })}>
                              ×
                            </button>
                          </div>
                        ))}
                        <div className="flex flex-wrap items-center gap-4">
                          <button type="button" className="btn btn-sm w-fit" onClick={() => upd(i, { options: [...(q.options ?? []), { id: qid(), label: "" }] })}>
                            {t("Добавить вариант")}
                          </button>
                          <label className="flex items-center gap-2 text-sm">
                            <input type="checkbox" className="check" checked={!!q.other} onChange={(e) => upd(i, { other: e.target.checked || undefined })} />
                            {t("«Другое: уточните»")}
                          </label>
                          {q.type === "single" && (
                            <label className="flex items-center gap-2 text-sm">
                              <input type="checkbox" className="check" checked={!!q.segment} onChange={(e) => upd(i, { segment: e.target.checked || undefined })} />
                              {t("Сегмент для фильтров и сравнения")}
                            </label>
                          )}
                        </div>
                      </div>
                    )}

                    {q.type === "scale" && q.scale && (
                      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                        {(["min", "max"] as const).map((k) => (
                          <label key={k} className="grid gap-1.5">
                            <span className="cap">{k === "min" ? t("От") : t("До")}</span>
                            <input type="number" className="field" value={q.scale![k]} onChange={(e) => upd(i, { scale: { ...q.scale!, [k]: Number(e.target.value) } })} />
                          </label>
                        ))}
                        {(["minLabel", "maxLabel"] as const).map((k) => (
                          <label key={k} className="grid gap-1.5">
                            <span className="cap">{k === "minLabel" ? t("Подпись слева") : t("Подпись справа")}</span>
                            <input className="field" dir="auto" value={q.scale![k] ?? ""} onChange={(e) => upd(i, { scale: { ...q.scale!, [k]: e.target.value } })} />
                          </label>
                        ))}
                      </div>
                    )}

                    <div className="grid gap-2">
                      <span className="cap">{t("Показывать вопрос")}</span>
                      <select
                        className="field"
                        value={q.showIf?.q ?? ""}
                        onChange={(e) => upd(i, { showIf: e.target.value ? { q: e.target.value, anyOf: [] } : null })}
                      >
                        <option value="">{t("Всем")}</option>
                        {prior.map((x) => (
                          <option key={x.id} value={x.id}>
                            {t("Если в вопросе «{q}» выбрано…", { q: x.text.slice(0, 70) })}
                          </option>
                        ))}
                      </select>
                      {parent && (
                        <div className="flex flex-wrap gap-2">
                          {[...(parent.options ?? []), ...(parent.other ? [{ id: "__other", label: t("Другое") }] : [])].map((o) => (
                            <label key={o.id} className="chip cursor-pointer">
                              <input
                                type="checkbox"
                                className="check"
                                checked={q.showIf!.anyOf.includes(o.id)}
                                onChange={(e) => upd(i, { showIf: { q: parent.id, anyOf: e.target.checked ? [...q.showIf!.anyOf, o.id] : q.showIf!.anyOf.filter((x) => x !== o.id) } })}
                              />
                              <bdi>{o.label}</bdi>
                            </label>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-4 text-sm">
                      <label className="flex items-center gap-2">
                        <input type="checkbox" className="check" checked={!!q.required} onChange={(e) => upd(i, { required: e.target.checked || undefined })} />
                        {t("Обязательный")}
                      </label>
                      <label className="flex items-center gap-2">
                        <input type="checkbox" className="check" checked={!!q.callReady} onChange={(e) => upd(i, { callReady: e.target.checked || undefined })} />
                        {t("Вопрос «готовы к звонку»")}
                      </label>
                      <label className="flex items-center gap-2">
                        {t("Личные данные")}
                        <select className="field w-36 py-1" value={q.personal ?? ""} onChange={(e) => upd(i, { personal: (e.target.value || null) as SurveyQuestion["personal"] })}>
                          <option value="">{t("нет")}</option>
                          <option value="name">{t("имя")}</option>
                          <option value="company">{t("компания")}</option>
                          <option value="email">{t("почта")}</option>
                          <option value="phone">{t("телефон")}</option>
                        </select>
                      </label>
                    </div>

                    <div className="flex flex-wrap gap-2 border-t border-line pt-3">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, -1)} disabled={i === 0}>
                        {t("Выше")}
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => move(i, 1)} disabled={i === qs.length - 1}>
                        {t("Ниже")}
                      </button>
                      <button type="button" className="btn btn-sm" onClick={() => add(i)}>
                        {t("Добавить вопрос ниже")}
                      </button>
                      <button type="button" className="btn btn-ghost btn-sm ms-auto" onClick={() => remove(i)}>
                        {t("Удалить вопрос")}
                      </button>
                    </div>
                  </div>
                )}
              </details>
            </div>
          );
        })}
        {qs.length > 0 && (
          <div className="border-t border-line px-1.5 pt-3">
            <button type="button" className="btn btn-sm w-fit" onClick={() => add(qs.length - 1)}>
              {t("Добавить вопрос")}
            </button>
          </div>
        )}
      </section>

      <section className="card card-p grid grid-cols-1 gap-3">
        <h3>{t("Горячий, тёплый, холодный")}</h3>
        <p className="text-[14px]">{t("Сумма баллов за выбранные варианты. Рядом с каждым участником в результатах видно, за что начислены баллы.")}</p>
        <div className="flex flex-wrap gap-4">
          <label className="grid gap-1.5">
            <span className="lbl">{t("Горячий от")}</span>
            <input name="hot" type="number" min={1} className="field w-28" defaultValue={sc.hot} />
          </label>
          <label className="grid gap-1.5">
            <span className="lbl">{t("Тёплый от")}</span>
            <input name="warm" type="number" min={1} className="field w-28" defaultValue={sc.warm} />
          </label>
        </div>
      </section>

      <div className="savebar">
        <button className="btn btn-primary btn-plain" disabled={pending}>
          {pending ? t("Сохраняю…") : t("Сохранить анкету")}
        </button>
        {dirty && !pending && <span className="text-[14px]">{t("Есть несохранённые изменения")}</span>}
        {!dirty && state?.ok && <span className="text-[14px] text-head">{state.ok}</span>}
        {state?.error && <span className="field-err">{state.error}</span>}
      </div>
    </form>
  );
}
