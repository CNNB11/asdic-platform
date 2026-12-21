"use client";
import { useState } from "react";
import { useI18n } from "@/i18n/client";
import { CLS } from "@/i18n/dict/classify";

type Ans = "yes" | "no" | "unsure" | null;
type Color = 0 | 1 | 2; // зелёный, жёлтый, красный
const NAMES = ["Зелёный", "Жёлтый", "Красный"];
const DOT = ["dot-green", "dot-yellow", "dot-red"];
const MEANING = [
  "ИИ делает сам, человек проверяет выборочно. Отвечает владелец процесса; записывать ничего не нужно, достаточно журнала.",
  "ИИ предлагает, человек проверяет всё и правит. Факты сверяются с источниками. Отвечает тот, кто проверил; записать, что исправлено.",
  "Решает и отвечает человек по имени, ИИ только помогает думать: три разных варианта, сначала слабые места каждого, потом сильные. Человек записывает причину выбора, к ней возвращаются в Control. Цвет подтверждает второй человек.",
];

const QUESTIONS = [
  { k: "judgment", t: "Суждение", q: "Задача из закрытого списка красных решений: требует выбора по ценностям, вкусу или ответственности?" },
  { k: "reversible", t: "Обратимость", q: "Результат можно отменить быстро и дёшево?" },
  { k: "external", t: "Выход наружу", q: "Результат увидит клиент, аудитория, партнёр или регулятор?" },
  { k: "verifiable", t: "Проверяемость", q: "Результат можно быстро сверить с источником, данными или образцом?" },
] as const;

const RAISE = [
  "Цифры, факты, цитаты, сравнение с конкурентами",
  "Новый рынок, язык или культура",
  "Юридические, медицинские или финансовые утверждения",
  "Личные или конфиденциальные данные",
  "Бренд или продукт делается впервые",
  "ИИ работал с чужими сайтами или файлами",
];
const LOWER = ["Есть утверждённый образец", "Задача повторяется без ошибок", "ИИ работает только с данными, которые ему дали, и ссылается на них"];

export function Classifier({ redList }: { redList: { stage: string; items: string[] }[] }) {
  const { t } = useI18n(CLS);
  const [task, setTask] = useState("");
  const [a, setA] = useState<Record<string, Ans>>({ judgment: null, reversible: null, external: null, verifiable: null });
  const [raise, setRaise] = useState<string[]>([]);
  const [lower, setLower] = useState<string[]>([]);
  const done = Object.values(a).every((v) => v !== null);

  // При сомнении ответ считается худшим: цвет берут на ступень выше
  const judgment = a.judgment !== "no";
  const irreversible = a.reversible !== "yes";
  const external = a.external !== "no";
  const verifiable = a.verifiable === "yes";
  const unsure = Object.values(a).includes("unsure");

  const why: string[] = [];
  let base: Color;
  if (judgment) {
    base = 2;
    why.push(t(a.judgment === "unsure" ? "Неясно, нужен ли выбор человека: при сомнении считаем, что нужен." : "Задача требует суждения: верного ответа нет, есть человек, который отвечает за выбор."));
  } else if (irreversible && external) {
    base = 2;
    why.push(t("Результат необратим и выходит наружу: ошибку ИИ увидят, и вернуть её не получится."));
  } else if (!irreversible && !external && verifiable) {
    base = 0;
    why.push(t("Суждение не нужно, результат обратим, остаётся внутри и проверяется."));
  } else {
    base = 1;
    const r: string[] = [];
    if (irreversible) r.push(t("результат трудно отменить"));
    if (external) r.push(t("результат выходит наружу"));
    if (!verifiable) r.push(t("результат трудно проверить"));
    why.push(t("Суждение не нужно, но {r}.", { r: r.join(t(", ")) }));
  }
  let color = base;
  if (base < 2 && raise.length) {
    color = (color + 1) as Color;
    why.push(t("Поднимает на ступень: {r}.", { r: raise.map((x) => t(x)).join("; ").toLowerCase() }));
  }
  if (base < 2 && lower.length && color > 0) {
    color = (color - 1) as Color;
    why.push(t("Опускает на ступень: {r}.", { r: lower.map((x) => t(x)).join("; ").toLowerCase() }));
  }
  if (base === 2 && lower.length) why.push(t("Красное не опускается: суждение и ответственность не нарабатываются повторением."));
  if (unsure) why.push(t("Были ответы «не уверен»: они засчитаны как худший вариант."));

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  return (
    <div className="grid grid-cols-1 gap-5">
      <label className="grid grid-cols-1 gap-1.5">
        <span className="text-head">{t("Задача")}</span>
        <textarea value={task} onChange={(e) => setTask(e.target.value)} rows={2} className="field" dir="auto" placeholder={t("Например: написать пресс-релиз о запуске в Саудовской Аравии")} />
      </label>

      {QUESTIONS.map((q, i) => (
        <fieldset key={q.k} className="card card-p grid grid-cols-1 gap-3">
          <legend className="sr-only">{t(q.t)}</legend>
          <div>
            <span className="lbl">
              {i + 1}. {t(q.t)}
            </span>
            <p className="mt-1.5 text-head">{t(q.q)}</p>
          </div>
          {q.k === "judgment" && (
            <details>
              <summary className="cursor-pointer text-[14px] text-text hover:text-head">{t("Закрытый список красных решений")}</summary>
              <ul className="mt-2 grid grid-cols-1 gap-1 text-[14px] text-text">
                {redList.map((s) => (
                  <li key={s.stage}>
                    <span className="text-head">{s.stage}:</span> {s.items.join(", ")}
                  </li>
                ))}
              </ul>
              <p className="cap mt-2">{t("Всё, чего нет в списке, красное только если необратимо и выходит наружу.")}</p>
            </details>
          )}
          <div className="seg w-fit" role="group" aria-label={t(q.t)}>
            {(["yes", "no", "unsure"] as const).map((v) => (
              <button key={v} type="button" onClick={() => setA({ ...a, [q.k]: v })} className={a[q.k] === v ? "on" : ""} aria-pressed={a[q.k] === v}>
                {t({ yes: "Да", no: "Нет", unsure: "Не уверен" }[v])}
              </button>
            ))}
          </div>
        </fieldset>
      ))}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <fieldset className="card card-p grid grid-cols-1 content-start gap-2.5">
          <legend className="sr-only">{t("Что поднимает цвет")}</legend>
          <span className="lbl">{t("Поднимает на ступень")}</span>
          {RAISE.map((r) => (
            <label key={r} className="flex items-start gap-2.5">
              <input type="checkbox" checked={raise.includes(r)} onChange={() => toggle(raise, setRaise, r)} className="check mt-0.5" />
              <span>{t(r)}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className="card card-p grid grid-cols-1 content-start gap-2.5">
          <legend className="sr-only">{t("Что опускает цвет")}</legend>
          <span className="lbl">{t("Опускает на ступень")}</span>
          {LOWER.map((r) => (
            <label key={r} className="flex items-start gap-2.5">
              <input type="checkbox" checked={lower.includes(r)} onChange={() => toggle(lower, setLower, r)} className="check mt-0.5" />
              <span>{t(r)}</span>
            </label>
          ))}
        </fieldset>
      </div>

      <section className={`card card-p ${done ? "!border-line-2" : ""}`} aria-live="polite">
        {done ? (
          <>
            <div className="flex items-center gap-3">
              <i className={`dot ${DOT[color]}`} />
              <h2 className="text-[26px] leading-[32px]">{t(NAMES[color])}</h2>
            </div>
            {task && <p className="mt-1 text-[14px] text-text" dir="auto">{task}</p>}
            <p className="mt-3 text-head">{t(MEANING[color])}</p>
            <ul className="lvs !mb-0">
              {why.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
            <p className="cap mt-4">{t("Цвет задаёт не сложность задачи, а цена непроверенной ошибки ИИ: что случится, если ИИ ошибся и никто этого не заметил.")}</p>
          </>
        ) : (
          <p className="text-text">{t("Ответьте на четыре вопроса, чтобы получить цвет.")}</p>
        )}
      </section>
    </div>
  );
}
