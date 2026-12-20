import { ASDIC } from "@/method/asdic";
import { methodForDepth } from "@/method";
import { planCost } from "@/lib/billing/tiers";

/** Что входит в глубокую стратегию: уровни с depth: "deep" */
export const DEEP_LEVELS = ASDIC.stages.flatMap((s) => s.sections.filter((x) => x.depth === "deep").map((x) => x.title));

export const DEPTHS = [
  {
    v: "standard",
    t: "Стандарт",
    time: "1–2 часа",
    d: "Анализ с проблемами ниши, расчёт цели, цели с цифрами, ценностное предложение, план действий с ролями и Контроль. Для малого бизнеса и первого круга.",
  },
  {
    v: "deep",
    t: "Глубокая",
    time: "1–2 дня",
    d: `Всё из Стандарта и ещё: ${DEEP_LEVELS.map((x) => x.toLowerCase()).join(", ")}.`,
  },
];

/** Выбор глубины: карточки с ценой и числом уровней до выбора. Переключить можно в любой момент, записи не теряются. */
export function DepthChoice({ value }: { value: string }) {
  return (
    <div className="grid gap-2.5">
      {DEPTHS.map((o) => {
        const m = methodForDepth(ASDIC, o.v);
        const levels = m.stages.reduce((n, st) => n + st.sections.length, 0);
        const red = m.stages.reduce((n, st) => n + st.sections.filter((x) => x.mode === "red").length, 0);
        const cost = planCost(m);
        return (
          <label key={o.v} className="opt">
            <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <input type="radio" name="depth" value={o.v} defaultChecked={value === o.v} className="check" />
              <span>{o.t}</span>
              <span className="flex-1" />
              <span className="lbl">
                от {cost.min} кр. · {o.time}
              </span>
            </span>
            <span className="mut mt-1.5 block text-[14.5px]">{o.d}</span>
            <span className="dim mt-1.5 flex items-center gap-2 text-[14px]">
              <i className="dot dot-red" />
              Уровней {levels}, из них {red} решает человек: их нельзя поручить ИИ.
            </span>
          </label>
        );
      })}
    </div>
  );
}
