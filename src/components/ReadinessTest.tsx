"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { QUESTIONS, STAGES, type Answers } from "@/lib/readiness";
import { submitReadiness } from "@/app/test/actions";
import { ErrorNote } from "./ui";
import { Submit } from "./Submit";

/** Тест по одному вопросу на экран; после последнего вопроса спрашиваем почту, потом показываем результат */
export function ReadinessTest() {
  const [answers, setAnswers] = useState<Answers>({});
  const [step, setStep] = useState(0);
  const [state, act] = useActionState(submitReadiness, undefined);
  const total = QUESTIONS.length;
  const onEmail = step >= total;
  const q = QUESTIONS[Math.min(step, total - 1)];
  const stage = STAGES.find((s) => s.key === q.stage)!;
  const done = Object.keys(answers).length;

  const pick = (i: number) => {
    setAnswers((a) => ({ ...a, [q.id]: i }));
    setStep((s) => s + 1);
  };

  return (
    <div className="grid gap-6">
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-3">
          <span className="lbl">{onEmail ? "Почти готово" : `Вопрос ${step + 1} из ${total} · ${stage.title[0]} ${stage.ru}`}</span>
          <span className="cap num">{onEmail ? "остался один шаг" : `осталось около ${Math.max(1, Math.ceil(((total - step) * 18) / 60))} мин`}</span>
        </div>
        <div className="ln" style={{ "--v": `${Math.round((done / total) * 100)}%`, margin: 0 } as React.CSSProperties} aria-hidden="true">
          <i />
        </div>
      </div>

      {!onEmail ? (
        <div className="card grid gap-5 p-5 md:p-7">
          <div>
            <h2 className="text-[22px] leading-[30px] md:text-[27px] md:leading-[34px]">{q.q}</h2>
            {q.hint && <p className="cap mt-2">{q.hint}</p>}
          </div>
          <div className="grid gap-2.5">
            {q.options.map((o, i) => (
              <button
                key={o}
                type="button"
                onClick={() => pick(i)}
                className={`opt w-full text-left text-[16px] text-head ${answers[q.id] === i ? "on" : ""}`}
              >
                {o}
              </button>
            ))}
          </div>
          {step > 0 && (
            <div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setStep((s) => s - 1)}>
                Назад
              </button>
            </div>
          )}
        </div>
      ) : (
        <form action={act} className="card grid gap-5 p-5 md:p-7">
          <div>
            <h2 className="text-[22px] leading-[30px] md:text-[27px] md:leading-[34px]">Куда сохранить результат?</h2>
            <p className="mt-2">Результат по каждому из пяти этапов появится на следующем экране. По почте мы найдём его, когда вы начнёте план, и перенесём в него.</p>
          </div>
          <input type="hidden" name="answers" value={JSON.stringify(answers)} />
          <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden="true" />
          <label className="grid gap-1.5">
            <span className="cap">Рабочая почта</span>
            <input name="email" type="email" className="field" required autoComplete="email" placeholder="name@company.ru" />
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="consent_data" required className="check mt-0.5 flex-none" />
            <span className="text-[14px] leading-[21px]">
              Даю согласие на обработку моей почты, чтобы сохранить результат теста. <Link className="link" href="/trust#data" target="_blank">Как мы храним данные</Link>
            </span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="consent_news" className="check mt-0.5 flex-none" />
            <span className="text-[14px] leading-[21px]">Хочу получать письма ASDIC™ о стратегии и новых инструментах, не чаще раза в месяц. Можно отказаться в любой момент.</span>
          </label>
          <ErrorNote text={state?.error} />
          <div className="flex flex-wrap items-center gap-4">
            <Submit pending="Считаю…">Показать результат</Submit>
            <button type="button" className="btn btn-ghost" onClick={() => setStep(total - 1)}>
              К вопросам
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
