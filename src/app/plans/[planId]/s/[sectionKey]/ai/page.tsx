import Link from "next/link";
import { requirePlan, sectionOr404 } from "@/lib/access";
import { planSources } from "@/lib/data";
import { startDraft } from "@/app/actions";
import { capabilities } from "@/lib/ai/provider";
import { PendingNote, Submit } from "@/components/Submit";
import { ScopePicker } from "@/components/ui";
import { LevelHead } from "@/components/LevelHead";
import { Cost } from "@/components/Cost";
import { draftKind, estimate } from "@/lib/billing/tiers";
import { i18n } from "@/i18n/server";
import { trSection } from "@/i18n/method";
import { PLAN } from "@/i18n/dict/plan";
import { RECORD } from "@/i18n/dict/record";
import { AISTEP } from "@/i18n/dict/aistep";

/** Запуск ИИ для уровня: черновики (жёлтый/зелёный) или три варианта решения (красный) */
export default async function SectionAiPage({ params, searchParams }: PageProps<"/plans/[planId]/s/[sectionKey]/ai">) {
  const { planId, sectionKey } = await params;
  const sp = await searchParams;
  const { method } = await requirePlan(planId);
  const { stage, section: sectionRu } = sectionOr404(method, sectionKey);
  const { t, lang } = await i18n(AISTEP, RECORD, PLAN);
  const section = trSection(sectionRu, lang);
  const { webSearch } = await capabilities();
  const web = sp.web === "1" && webSearch && !section.ai?.approvedOnly;
  const sources = await planSources(planId);
  const red = section.mode === "red";
  const base = `/plans/${planId}`;

  const kind = draftKind(red, web);
  const cta = red ? t("Получить варианты") : (section.ai?.cta ?? t("Получить черновик"));
  return (
    <div className="max-w-6xl">
      <LevelHead
        stage={stage}
        section={sectionRu}
        title={red ? t("Варианты решения: {level}", { level: section.title }) : (section.ai?.cta ?? t("Черновик: {level}", { level: section.title }))}
        desc={
          red
            ? t("ИИ предложит три разных варианта. У каждого сначала слабые места, потом сильные и риски. Выбирать и подписывать будете вы; можно записать и свой вариант.")
            : section.ai?.intro
              ? `${section.ai.intro} ${t("Вы выберете, какие записи сохранить; сохранённые нужно будет проверить.")}`
              : t("ИИ предложит до {n} записей. Вы выберете, какие сохранить; сохранённые записи нужно будет проверить.", { n: section.draftLimit })
        }
        backHref={`${base}/${stage.key}`}
      />
      <form action={startDraft.bind(null, planId, section.key, web)} className="dcg">
        <div className="card card-p grid min-w-0 grid-cols-1 gap-6">
          <label className="grid gap-1.5">
            <span className="text-head">{t("Указания для ИИ, необязательно")}</span>
            <span className="cap">{t("Что учесть, на чём сделать акцент, чего избегать")}</span>
            <textarea name="guidance" rows={4} className="field" maxLength={4000} placeholder={t("Например: рынок Швейцарии, B2B, без рекламы в соцсетях")} dir="auto" />
          </label>
          <ScopePicker t={t} />
          {lang !== "ru" && <p className="cap">{t("ИИ пока отвечает на русском языке.")}</p>}
        </div>
        <aside className="dcg-side">
          <div className="card card-p grid gap-3">
            <span className="lbl">{t("Шаг ИИ")}</span>
            <span className="kpi text-head">{t("{n} кр.", { n: estimate(kind) })}</span>
            <Cost kind={kind} />
            <Submit className="btn btn-primary w-full" pending={t("ИИ работает…")}>
              {cta}
            </Submit>
            <Link href={`${base}/s/${section.key}/new`} className="btn w-full">
              {t("Сделаю сам")} <small>0</small>
            </Link>
            <PendingNote text={web ? t("Поиск и анализ занимают 1–3 минуты. Не закрывайте страницу.") : t("Обычно это занимает до минуты. Не закрывайте страницу.")} />
          </div>
          <div className="card card-p grid gap-2">
            <span className="lbl">{t("На что опирается")}</span>
            <p className="cap">
              {web
                ? t("ИИ сначала поищет в интернете. Найденные страницы с цитатами сохранятся в источники плана.")
                : sources.length
                  ? t("Источники плана: {n}. Факты без цитаты из источника ИИ помечает осторожно, непроверяемые цитаты отбрасываются.", { n: sources.length })
                  : t("В плане пока нет источников. ИИ будет опираться только на записи плана. Лучше загрузить материалы или выбрать поиск в интернете.")}
            </p>
            <Link href={`${base}/sources`} className="link text-[14px]">
              {t("Источники плана")}
            </Link>
          </div>
        </aside>
      </form>
    </div>
  );
}
