import Link from "next/link";
import { requirePlan } from "@/lib/access";
import { planItems } from "@/lib/data";
import { approveItem } from "@/app/actions";
import { itemTitle } from "@/method";
import { Submit } from "@/components/Submit";
import { ItemBadge, ORIGIN_LABEL, ValuesView } from "@/components/ui";
import { levelCode } from "@/components/LevelHead";
import { blocking, itemChecks } from "@/lib/checks";
import { i18n } from "@/i18n/server";
import { makeT } from "@/i18n/core";
import { trSection } from "@/i18n/method";
import { PLAN } from "@/i18n/dict/plan";
import { RECORD } from "@/i18n/dict/record";
import { REVIEW } from "@/i18n/dict/review";
import { METHOD } from "@/i18n/dict/method";

/** Очередь записей, которые ждут человека: черновики, решения на подпись и обязательные проверки */
export default async function ReviewPage({ params, searchParams }: PageProps<"/plans/[planId]/review">) {
  const { planId } = await params;
  const sp = await searchParams;
  const { method } = await requirePlan(planId);
  const all = await planItems(planId);
  const checks = await itemChecks(method, all);
  const open = (id: string) => blocking(checks.get(id));
  const modeOf = new Map(method.stages.flatMap((st) => st.sections.map((s) => [s.key, s.mode] as const)));
  const queue = all.filter((i) => checks.has(i.id) && (i.reviewStatus === "unreviewed" || open(i.id).length > 0));
  const base = `/plans/${planId}`;
  const red = queue.filter((i) => modeOf.get(i.sectionKey) === "red" && i.reviewStatus === "unreviewed");
  const drafts = queue.filter((i) => modeOf.get(i.sectionKey) !== "red" && i.reviewStatus === "unreviewed");
  const blocked = queue.filter((i) => open(i.id).length > 0);
  const { t, lang } = await i18n(REVIEW, RECORD, PLAN);
  const tm = makeT(lang, METHOD);
  const FILTERS = [
    { key: "", label: t("Все"), list: queue },
    { key: "sign", label: t("Ждут подписи"), list: red },
    { key: "draft", label: t("Черновики"), list: drafts },
    { key: "block", label: t("Не дают закрыть этап"), list: blocked },
  ];
  const f = FILTERS.find((x) => x.key === sp.f) ?? FILTERS[0];
  const items = f.list;
  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid grid-cols-1 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="lbl">{t("Очередь проверки")}</span>
          <Link href={`${base}/check`} className="btn btn-ghost btn-sm">
            {t("Противоречия в плане")}
          </Link>
        </div>
        <h1>{t("Что ждёт вашей проверки")}</h1>
        <p className="prose-w">
          {t("Черновик не засчитывается в план, пока его не принял человек. Решения со знаком «Решение за вами» засчитываются только после подписи. Обязательные проверки не дают закрыть этап, пока запись не исправлена или проверка не отклонена с причиной.")}
        </p>
      </header>

      {queue.length === 0 ? (
        <p className="note-ok">{t("Всё проверено. Новые черновики ИИ появятся здесь.")}</p>
      ) : (
        <div className="flex flex-wrap items-center gap-3">
          <nav className="seg w-fit" aria-label={t("Что показать")}>
            {FILTERS.map((x) => (
              <Link key={x.key} href={x.key ? `${base}/review?f=${x.key}` : `${base}/review`} aria-current={x === f ? "page" : undefined}>
                {x.label}
                <span className="num dim"> {x.list.length}</span>
              </Link>
            ))}
          </nav>
          <nav className="flex flex-wrap gap-x-4 gap-y-1 text-[14.5px]" aria-label={t("Этапы")}>
            {method.stages.map((stage) => {
              const n = items.filter((i) => stage.sections.some((s) => s.key === i.sectionKey)).length;
              return n ? (
                <a key={stage.key} href={`#q-${stage.key}`} className="link jump">
                  <bdi>{stage.title[0]}</bdi> · {tm(stage.titleRu)} <span className="num dim">{n}</span>
                </a>
              ) : null;
            })}
          </nav>
        </div>
      )}
      {queue.length > 0 && items.length === 0 && <p className="empty">{t("В этой группе пусто.")}</p>}

      {method.stages.map((stage) => {
        const list = items.filter((i) => stage.sections.some((s) => s.key === i.sectionKey));
        if (!list.length) return null;
        return (
          <section key={stage.key} id={`q-${stage.key}`} className="grid scroll-mt-24 grid-cols-1 gap-3">
            <div className="flex items-baseline gap-3">
              <h2>
                <span className="mut">
                  <bdi>{stage.title[0]}</bdi> ·
                </span>{" "}
                {tm(stage.titleRu)}
              </h2>
              <span className="cap">{list.length}</span>
            </div>
            {stage.sections.map((sectionRu) => {
              const rows = list.filter((i) => i.sectionKey === sectionRu.key);
              if (!rows.length) return null;
              const section = trSection(sectionRu, lang);
              const isRed = section.mode === "red";
              return (
                <div key={section.key} className="card overflow-hidden">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-[22px] pb-3 pt-4">
                    <i className={`dot dot-${section.mode}`} aria-hidden="true" />
                    <Link href={`${base}/${stage.key}#${section.key}`} className="lbl">
                      {section.title} · <bdi>{levelCode(stage, sectionRu)}</bdi>
                    </Link>
                    <span className="cap ms-auto">{rows.length}</span>
                  </div>
                  <ul>
                    {rows.map((it) => {
                      const waits = it.reviewStatus === "unreviewed";
                      const cs = open(it.id);
                      return (
                        <li key={it.id} className="rq">
                          <div className="min-w-0">
                            <Link href={`${base}/items/${it.id}`} className="link text-[16.5px] leading-snug text-head" dir="auto">
                              {itemTitle(section, it.values)}
                            </Link>
                            {cs.length > 0 && (
                              <p className="rq-chk">
                                <i aria-hidden="true" />
                                {cs.map((c) => t(c.title)).join(" · ")}
                              </p>
                            )}
                            <details className="mt-1.5">
                              <summary className="cap cursor-pointer">
                                {t("Показать поля")} <span className="dim">· {t(ORIGIN_LABEL[it.origin] ?? it.origin)}</span>
                              </summary>
                              <div className="mt-3 pb-1">
                                <ValuesView section={section} values={it.values} compact t={t} lang={lang} />
                              </div>
                            </details>
                          </div>
                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <ItemBadge red={isRed} status={it.reviewStatus} t={t} />
                            {!waits ? (
                              <Link href={`${base}/items/${it.id}#checks`} className="btn btn-sm">
                                {t("Исправить или отклонить")}
                              </Link>
                            ) : isRed ? (
                              <Link href={`${base}/items/${it.id}/edit`} className="btn btn-red btn-sm">
                                {t("Проверить и подписать")}
                              </Link>
                            ) : (
                              <form action={approveItem.bind(null, planId, it.id)}>
                                <Submit className="btn btn-sm" pending="…">
                                  {t("Принять")}
                                </Submit>
                              </form>
                            )}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
