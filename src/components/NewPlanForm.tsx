import { createPlan } from "@/app/actions";
import { ASDIC } from "@/method/asdic";
import { Mark } from "./Mark";
import { DepthChoice } from "./DepthChoice";
import { Submit } from "./Submit";

/**
 * Новый план: слева чёрная карточка метода с развёрнутым знаком ASDIC™ (здесь о методе рассказывают),
 * справа три коротких блока: о бизнесе, точки A и B, глубина. Цена каждой глубины видна до выбора.
 */
export function NewPlanForm({ startStage, consultant = false, title = "Новый план" }: { startStage?: string; consultant?: boolean; title?: string }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <div className="method-card">
        <Mark size={112} steps />
        <div className="text-[44px] leading-none">
          ASDIC<sup className="align-top text-[0.4em]">™</sup>
        </div>
        <div className="lbl" style={{ color: "#b4b4bc" }}>
          Точка A → точка B · метод {ASDIC.version}
        </div>
        <p className="mt-auto text-[14.5px]" style={{ color: "#b4b4bc" }}>
          {ASDIC.stages.map((s) => s.titleRu ?? s.title).join(", ")}. Пять шагов от того, где бизнес сейчас, до цели с цифрой.
        </p>
      </div>
      <form action={createPlan} className="card card-p grid gap-5">
        {startStage && <input type="hidden" name="startStage" value={startStage} />}
        <div>
          <div className="lbl">1 · О бизнесе</div>
          <h2 className="mt-2">{title}</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1.5">
            <span>{consultant ? "Клиент" : "Компания"}</span>
            <input name="client" className="field" placeholder="Короткое имя, например: Зерно" maxLength={80} />
          </label>
          <label className="grid gap-1.5">
            <span>Название плана</span>
            <input name="title" className="field" placeholder="Например: Рост продаж 2027" required />
          </label>
        </div>
        <label className="grid gap-1.5">
          <span>Чем занимается компания</span>
          <span className="cap">Что продаёт, кому и где работает. Две-три фразы.</span>
          <textarea name="company" className="field" rows={3} />
        </label>
        <div>
          <div className="lbl">2 · Откуда и куда</div>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <label className="grid gap-1.5">
              <span>Точка A</span>
              <span className="cap">Где бизнес сейчас: цифры, главные проблемы.</span>
              <textarea name="pointA" className="field" rows={4} />
            </label>
            <label className="grid gap-1.5">
              <span>Точка B</span>
              <span className="cap">Куда хотите прийти и к какому сроку.</span>
              <textarea name="pointB" className="field" rows={4} />
            </label>
          </div>
        </div>
        <div>
          <div className="lbl">3 · Глубина</div>
          <p className="cap mt-2 mb-3">Глубину можно поднять позже. Уже сделанное сохранится.</p>
          <DepthChoice value="standard" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Submit>Создать план</Submit>
          <span className="cap">Дальше откроется профиль компании: по нему ИИ делает черновики.</span>
        </div>
      </form>
    </div>
  );
}
