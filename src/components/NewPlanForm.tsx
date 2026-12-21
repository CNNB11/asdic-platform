import { createPlan } from "@/app/actions";
import { ASDIC } from "@/method/asdic";
import { Mark } from "./Mark";
import { DepthChoice } from "./DepthChoice";
import { Submit } from "./Submit";
import { makeT } from "@/i18n/core";
import { i18n } from "@/i18n/server";
import { CABINET } from "@/i18n/dict/cabinet";
import { METHOD } from "@/i18n/dict/method";

/**
 * Новый план: слева чёрная карточка метода с развёрнутым знаком ASDIC™ (здесь о методе рассказывают),
 * справа три коротких блока: о бизнесе, точки A и B, глубина. Цена каждой глубины видна до выбора.
 * Заголовок title приходит уже на языке страницы.
 */
export async function NewPlanForm({ startStage, consultant = false, title }: { startStage?: string; consultant?: boolean; title?: string }) {
  const { t, lang } = await i18n(CABINET);
  const tm = makeT(lang, METHOD);
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
      <div className="method-card">
        <Mark size={112} steps />
        <div className="text-[44px] leading-none">
          <bdi dir="ltr">
            ASDIC<sup className="align-top text-[0.4em]">™</sup>
          </bdi>
        </div>
        <div className="lbl" style={{ color: "#b4b4bc" }}>
          {t("Точка A → точка B · метод {v}", { v: ASDIC.version })}
        </div>
        <p className="mt-auto text-[14.5px]" style={{ color: "#b4b4bc" }}>
          {t("{stages}. Пять шагов от того, где бизнес сейчас, до цели с цифрой.", { stages: ASDIC.stages.map((s) => tm(s.titleRu ?? s.title)).join(lang === "ar" ? "، " : ", ") })}
        </p>
      </div>
      <form action={createPlan} className="card card-p grid gap-5">
        {startStage && <input type="hidden" name="startStage" value={startStage} />}
        <div>
          <div className="lbl">{t("1 · О бизнесе")}</div>
          <h2 className="mt-2">{title ?? t("Новый план")}</h2>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1.5">
            <span>{consultant ? t("Клиент") : t("Компания")}</span>
            <input name="client" className="field" placeholder={t("Короткое имя, например: Зерно")} maxLength={80} />
          </label>
          <label className="grid gap-1.5">
            <span>{t("Название плана")}</span>
            <input name="title" className="field" placeholder={t("Например: Рост продаж 2027")} required />
          </label>
        </div>
        <label className="grid gap-1.5">
          <span>{t("Чем занимается компания")}</span>
          <span className="cap">{t("Что продаёт, кому и где работает. Две-три фразы.")}</span>
          <textarea name="company" className="field" rows={3} />
        </label>
        <div>
          <div className="lbl">{t("2 · Откуда и куда")}</div>
          <div className="mt-3 grid gap-4 md:grid-cols-2">
            <label className="grid gap-1.5">
              <span>{t("Точка A")}</span>
              <span className="cap">{t("Где бизнес сейчас: цифры, главные проблемы.")}</span>
              <textarea name="pointA" className="field" rows={4} />
            </label>
            <label className="grid gap-1.5">
              <span>{t("Точка B")}</span>
              <span className="cap">{t("Куда хотите прийти и к какому сроку.")}</span>
              <textarea name="pointB" className="field" rows={4} />
            </label>
          </div>
        </div>
        <div>
          <div className="lbl">{t("3 · Глубина")}</div>
          <p className="cap mt-2 mb-3">{t("Глубину можно поднять позже. Уже сделанное сохранится.")}</p>
          <DepthChoice value="standard" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Submit>{t("Создать план")}</Submit>
          <span className="cap">{t("Дальше откроется профиль компании: по нему ИИ делает черновики.")}</span>
        </div>
      </form>
    </div>
  );
}
