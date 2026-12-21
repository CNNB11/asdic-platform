import Link from "next/link";
import { requirePlan } from "@/lib/access";
import { planClosures, planItems } from "@/lib/data";
import { isOptionalEmpty, planProgress, tally } from "@/lib/progress";
import { setDepth } from "@/app/actions";
import { profileGaps } from "@/lib/profile";
import { withChecks } from "@/lib/checks";
import { DEPTHS, DepthChoice } from "@/components/DepthChoice";
import { Submit } from "@/components/Submit";
import { AsdicLockup } from "@/components/Mark";
import { ModeDot } from "@/components/ui";
import { i18n } from "@/i18n/server";
import { inPhrase, makeT } from "@/i18n/core";
import { CABINET } from "@/i18n/dict/cabinet";
import { PLAN } from "@/i18n/dict/plan";
import { METHOD } from "@/i18n/dict/method";

const LETTERS = "ASDIC";

/** План: прямой путь из точки A в точку B через пять этапов. Нажатие на этап показывает его состав справа. */
export default async function Overview({ params, searchParams }: PageProps<"/plans/[planId]">) {
  const { planId } = await params;
  const sp = await searchParams;
  const { plan, method } = await requirePlan(planId);
  const { t, tn, lang } = await i18n(CABINET, PLAN);
  const tm = makeT(lang, METHOD);
  const items = await planItems(planId);
  const prog = planProgress(method, (await withChecks(method, items)).items, await planClosures(planId));
  const cur = prog.current;
  const gaps = profileGaps(plan);
  const base = `/plans/${planId}`;

  const all = prog.stages.flatMap((s) => s.sections);
  const total = tally(all);
  const open = prog.stages.filter((s) => s.unlocked && !s.closure);
  const decide = open.flatMap((s) => s.sections.filter((x) => x.section.mode === "red" && !x.complete));
  const drafts = open.reduce((n, s) => n + s.unreviewed, 0);
  const curIdx = Math.max(0, prog.stages.findIndex((s) => s.stage.key === cur.stage.key));
  // Линия пути дорисована до текущего этапа: между пятью точками четыре отрезка
  const pathShare = prog.stages.length > 1 ? Math.min(1, (curIdx + (cur.closure ? 1 : 0)) / (prog.stages.length - 1)) : 0;

  const picked = prog.stages.find((s) => s.stage.key === sp.s) ?? cur;
  const pIdx = prog.stages.indexOf(picked);
  const pTally = tally(picked.sections);
  const count = (m: string) => picked.sections.filter((s) => s.section.mode === m).length;
  const who = plan.client.trim() || plan.title;

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3.5">
            <AsdicLockup size={22} />
            <span className="lbl">
              {t("версия метода {v}", { v: plan.methodVersion })} · {plan.depth === "deep" ? t("глубокая") : t("стандарт")}
            </span>
          </div>
          <h1 className="mt-2.5" dir="auto">{who}</h1>
          {who !== plan.title && <p className="mut mt-1" dir="auto">{plan.title}</p>}
        </div>
        <span className="flex-1" />
        <Link href={`${base}/documents`} className="btn btn-sm">
          {t("Собрать документ")}
        </Link>
      </div>

      {gaps.length > 0 && (
        <Link href={`${base}/profile`} className="note-warn mt-3 hover:border-head">
          {t("Профиль компании не заполнен: {list}. Без этого ИИ не делает черновики, чтобы не додумывать.", { list: gaps.map((g) => inPhrase(lang, t(g.label))).join(", ") })}
        </Link>
      )}

      <div className="plang">
        <section className="card card-p flex flex-col">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <div className="lbl">{t("Точка A · сейчас")}</div>
              <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap" dir="auto">{plan.pointA || t("Не описана")}</p>
            </div>
            <div className="min-w-0 sm:text-end">
              <div className="lbl">{t("Точка B · цель")}</div>
              <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap" dir="auto">{plan.pointB || t("Не описана")}</p>
            </div>
          </div>
          <div className="path5" dir="ltr" style={{ ["--v" as string]: pathShare }}>
            {prog.stages.map((s, i) => {
              const tl = tally(s.sections);
              const share = Math.round(tl.share * 100);
              return (
                <Link
                  key={s.stage.key}
                  href={`${base}?s=${s.stage.key}`}
                  scroll={false}
                  className={`st ${s === picked ? "on" : ""} ${s.unlocked ? "" : "locked"}`}
                  style={{ ["--p" as string]: s.closure ? 100 : share }}
                  aria-label={t("{stage}: принято {done} из {total}", { stage: tm(s.stage.titleRu ?? s.stage.title), done: tl.done, total: tl.total })}
                  aria-current={s === picked ? "true" : undefined}
                >
                  <span className="ring">
                    <span>{LETTERS[i] ?? s.stage.num}</span>
                  </span>
                  <b>{tm(s.stage.titleRu ?? s.stage.title)}</b>
                  <small dir="auto">{t("{done} из {total}", { done: tl.done, total: tl.total })}</small>
                </Link>
              );
            })}
          </div>
          <div className="mut mb-4 flex flex-wrap gap-2 text-[14px]">
            <span>
              {t("Принято {done} из {total} уровней", { done: total.done, total: total.total })}
            </span>
            <span className="flex-1" />
            <Link href={`${base}/profile`} className="link">
              {t("Профиль компании и точки A и B")}
            </Link>
          </div>
          {decide.length > 0 || drafts > 0 ? (
            <div className={`pcore mt-auto ${decide.length ? "pcore-red" : ""}`}>
              <span className={`dot ${decide.length ? "dot-red" : "dot-yellow"}`} />
              <div className="min-w-0">
                <h3>
                  {decide.length
                    ? tn(decide.length, "{n} решение ждёт вас|{n} решения ждут вас|{n} решений ждут вас")
                    : tn(drafts, "{n} черновик ждёт проверки|{n} черновика ждут проверки|{n} черновиков ждут проверки")}
                </h3>
                {decide.length > 0 && drafts > 0 && (
                  <div className="mut text-[14px]">
                    {tn(drafts, "и {n} черновик на проверке|и {n} черновика на проверке|и {n} черновиков на проверке")}
                  </div>
                )}
              </div>
              <span className="flex-1" />
              {decide.length > 0 && (
                <Link href={`${base}/s/${decide[0].section.key}/new`} className="btn btn-red btn-sm">
                  {t("Решить")}
                </Link>
              )}
              {drafts > 0 && (
                <Link href={`${base}/review`} className="btn btn-sm">
                  {t("Проверка")} <small>{drafts}</small>
                </Link>
              )}
            </div>
          ) : (
            <div className="pcore mt-auto">
              <span className="dot dot-done" />
              <div className="min-w-0">
                <h3>{cur.closure ? t("Все этапы закрыты") : cur.complete ? t("Этап выполнен: закройте его") : t("Сейчас вас ничего не ждёт")}</h3>
                <div className="mut text-[14px]">
                  {cur.closure ? t("Можно собрать документ или начать новый круг.") : cur.complete ? t("Переход к следующему этапу подтверждает человек.") : t("Осталось уровней в этапе: {n}.", { n: cur.remaining })}
                </div>
              </div>
              <span className="flex-1" />
              <Link href={`${base}/${cur.stage.key}`} className="btn btn-primary">
                {t("Открыть этап")}
              </Link>
            </div>
          )}
        </section>

        <section className="card card-p" aria-live="polite">
          <div className="lbl">
            {t("Этап {l} · {i} из {n}", { l: LETTERS[pIdx], i: pIdx + 1, n: prog.stages.length })} · {picked.closure ? t("пройден") : !picked.unlocked ? t("впереди") : t("в работе")}
          </div>
          <h2 className="mt-2 text-[30px]">{tm(picked.stage.titleRu ?? picked.stage.title)}</h2>
          <div className="ln" style={{ ["--v" as string]: `${Math.round(pTally.share * 100)}%` }}>
            <i />
          </div>
          <div className="mut flex flex-wrap items-center gap-x-4 gap-y-1 text-[14.5px]">
            <span className="inline-flex items-center gap-2">
              <ModeDot mode="red" t={t} />
              {t("{n} решаете", { n: count("red") })}
            </span>
            <span className="inline-flex items-center gap-2">
              <ModeDot mode="yellow" t={t} />
              {t("{n} проверяете", { n: count("yellow") })}
            </span>
            <span className="inline-flex items-center gap-2">
              <ModeDot mode="green" t={t} />
              {t("{n} ИИ сам", { n: count("green") })}
            </span>
          </div>
          <ul className="lvs">
            {picked.sections.map((x) => {
              const openNow = picked.unlocked && !picked.closure && !x.complete;
              const waits = openNow && (x.section.mode === "red" || x.unreviewed > 0 || x.blocked > 0);
              // Те же состояния, что на странице этапа: уровень с открытыми проверками или без записей не «впереди»
              const word = isOptionalEmpty(x) ? t("необязательно") : x.complete ? t("принято") : !openNow ? t("впереди") : x.section.mode === "red" || x.unreviewed > 0 ? t("ждёт вас") : x.blocked > 0 ? t("проверки: {n}", { n: x.blocked }) : x.items.length === 0 ? t("пусто") : t("нужно ещё {n}", { n: x.needed });
              return (
                <li key={x.section.key} className={x.complete ? "" : waits ? "wait" : "ahead"}>
                  <span className={`dot dot-${x.section.mode} ${x.complete ? "is-done" : ""}`} />
                  <span className="min-w-0 truncate">{tm(x.section.title)}</span>
                  <em>{word}</em>
                </li>
              );
            })}
          </ul>
          <Link href={`${base}/${picked.stage.key}`} className={`btn w-full ${picked === cur ? "btn-primary" : ""}`}>
            {picked.unlocked ? t("Открыть этап") : t("Посмотреть этап")}
          </Link>
        </section>
      </div>

      <details className="card card-p mt-4">
        <summary className="cursor-pointer">
          {t("Глубина стратегии: {v}", { v: t(DEPTHS.find((d) => d.v === plan.depth)?.t ?? "Стандарт") })} <span className="mut">· {t("изменить")}</span>
        </summary>
        <form action={setDepth.bind(null, planId)} className="mt-5 grid gap-4">
          <DepthChoice value={plan.depth} />
          <p className="cap">{t("Глубокие уровни появятся в этапах и в документах. При возврате на Стандарт они скрываются, но записи в них сохраняются.")}</p>
          <div>
            <Submit>{t("Сохранить")}</Submit>
          </div>
        </form>
      </details>
    </div>
  );
}
