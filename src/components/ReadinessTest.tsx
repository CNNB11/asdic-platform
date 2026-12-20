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
          <span className="cap">{onEmail ? "Почти готово" : `Вопрос ${step + 1} из ${total} · ${stage.title} · ${stage.ru}`}</span>
          <span className="cap">{Math.round((done / total) * 100)}%</span>
        </div>
        <div className="flex gap-1" aria-hidden="true">
          {QUESTIONS.map((x, i) => (
            <span key={x.id} className="h-1 flex-1" style={{ background: i < done ? "var(--head)" : i === step ? "#555" : "var(--line)" }} />
          ))}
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
                className={`w-full rounded-[10px] border px-4 py-3 text-left text-[15px] transition-colors hover:border-[#777] ${answers[q.id] === i ? "border-head text-head" : "border-line text-text"}`}
              >
                {o}
              </button>
            ))}
          </div>
          {step > 0 && (
            <div>
              <button type="button" className="cap hover:text-head" onClick={() => setStep((s) => s - 1)}>
                ← Назад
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
            <input type="checkbox" name="consent_data" required className="mt-1 size-4 flex-none accent-white" />
            <span className="text-[14px] leading-[21px]">
              Даю согласие на обработку моей почты, чтобы сохранить результат теста. <Link className="link" href="/trust#data" target="_blank">Как мы храним данные</Link>
            </span>
          </label>
          <label className="flex items-start gap-3">
            <input type="checkbox" name="consent_news" className="mt-1 size-4 flex-none accent-white" />
            <span className="text-[14px] leading-[21px]">Хочу получать письма ASDIC™ о стратегии и новых инструментах, не чаще раза в месяц. Можно отказаться в любой момент.</span>
          </label>
          <ErrorNote text={state?.error} />
          <div className="flex flex-wrap items-center gap-4">
            <Submit pending="Считаю…">Показать результат</Submit>
            <button type="button" className="cap hover:text-head" onClick={() => setStep(total - 1)}>
              ← К вопросам
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
