import Link from "next/link";
import { requirePlan } from "@/lib/access";
import { planItems } from "@/lib/data";
import { itemTitle } from "@/method";
import { ItemBadge, ORIGIN_LABEL, fmtDate } from "@/components/ui";
import { levelCode } from "@/components/LevelHead";
import { i18n } from "@/i18n/server";
import { makeT } from "@/i18n/core";
import { trSection } from "@/i18n/method";
import { PLAN } from "@/i18n/dict/plan";
import { RECORD } from "@/i18n/dict/record";
import { METHOD } from "@/i18n/dict/method";

export default async function AllItemsPage({ params }: PageProps<"/plans/[planId]/items">) {
  const { planId } = await params;
  const { method } = await requirePlan(planId);
  const items = await planItems(planId);
  const base = `/plans/${planId}`;
  const waits = items.filter((i) => i.reviewStatus === "unreviewed").length;
  const { t, lang } = await i18n(RECORD, PLAN);
  const tm = makeT(lang, METHOD);
  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid grid-cols-1 gap-3">
        <span className="lbl">{t("Все записи плана")}</span>
        <h1>{t("Всё, что уже записано")}</h1>
        <p className="prose-w">
          {t("Записей: {n}.", { n: items.length })} {waits ? t("Из них ждут проверки человеком: {n}.", { n: waits }) : items.length ? t("Все приняты человеком.") : ""}
        </p>
      </header>
      {items.length === 0 && (
        <div className="empty">
          <span>{t("Записей пока нет. Начните с первого этапа.")}</span>
          <Link href={`${base}/${method.stages[0].key}`} className="btn btn-primary">
            {t("Открыть этап {l}", { l: method.stages[0].title[0] })}
          </Link>
        </div>
      )}
      {method.stages.map((stage) => {
        const secs = stage.sections.filter((s) => items.some((i) => i.sectionKey === s.key)).map((s) => trSection(s, lang));
        if (!secs.length) return null;
        return (
          <section key={stage.key} className="card card-p">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2>
                <span className="mut">
                  <bdi>{stage.title[0]}</bdi> ·
                </span>{" "}
                {tm(stage.titleRu)}
              </h2>
              <Link href={`${base}/${stage.key}`} className="btn btn-ghost btn-sm">
                {t("Открыть этап")}
              </Link>
            </div>
            <div className="tb-wrap mt-3">
              <table className="tb tb-stack">
                <thead>
                  <tr>
                    <th>{t("Запись")}</th>
                    <th>{t("Уровень")}</th>
                    <th>{t("Кто написал")}</th>
                    <th className="n">{t("Изменена")}</th>
                    <th className="n">{t("Состояние")}</th>
                  </tr>
                </thead>
                <tbody>
                  {secs.flatMap((sec) =>
                    items
                      .filter((i) => i.sectionKey === sec.key)
                      .map((it) => (
                        <tr key={it.id}>
                          <td className="max-w-[26rem]">
                            <span className="flex items-center gap-2.5">
                              <i className={`dot dot-${sec.mode} ${it.reviewStatus !== "unreviewed" ? "is-done" : ""}`} aria-hidden="true" />
                              <Link href={`${base}/items/${it.id}`} className="link min-w-0 truncate text-head" dir="auto">
                                {itemTitle(sec, it.values)}
                              </Link>
                            </span>
                          </td>
                          <td className="whitespace-nowrap">
                            {sec.title} · <bdi>{levelCode(stage, sec)}</bdi>
                          </td>
                          <td className="whitespace-nowrap">{t(ORIGIN_LABEL[it.origin] ?? it.origin)}</td>
                          <td className="n">{fmtDate(it.updatedAt, lang)}</td>
                          <td className="n end">
                            <ItemBadge red={sec.mode === "red"} status={it.reviewStatus} t={t} />
                          </td>
                        </tr>
                      )),
                  )}
                </tbody>
              </table>
            </div>
          </section>
        );
      })}
    </div>
  );
}
