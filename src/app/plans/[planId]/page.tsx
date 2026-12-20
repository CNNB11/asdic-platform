import Link from "next/link";
import { requirePlan } from "@/lib/access";
import { planClosures, planItems } from "@/lib/data";
import { planProgress } from "@/lib/progress";
import { setDepth } from "@/app/actions";
import { profileGaps } from "@/lib/profile";
import { withChecks } from "@/lib/checks";
import { DEPTHS, DepthChoice } from "@/components/DepthChoice";
import { Submit } from "@/components/Submit";
import { AsdicLockup } from "@/components/Mark";
import { ModeDot } from "@/components/ui";

const LETTERS = "ASDIC";

/** План: прямой путь из точки A в точку B через пять этапов. Нажатие на этап показывает его состав справа. */
export default async function Overview({ params, searchParams }: PageProps<"/plans/[planId]">) {
  const { planId } = await params;
  const sp = await searchParams;
  const { plan, method } = await requirePlan(planId);
  const items = await planItems(planId);
  const prog = planProgress(method, (await withChecks(method, items)).items, await planClosures(planId));
  const cur = prog.current;
  const gaps = profileGaps(plan);
  const base = `/plans/${planId}`;

  const all = prog.stages.flatMap((s) => s.sections);
  const accepted = all.filter((s) => s.complete).length;
  const open = prog.stages.filter((s) => s.unlocked && !s.closure);
  const decide = open.flatMap((s) => s.sections.filter((x) => x.section.mode === "red" && !x.complete));
  const drafts = open.reduce((n, s) => n + s.unreviewed, 0);
  const curIdx = Math.max(0, prog.stages.findIndex((s) => s.stage.key === cur.stage.key));
  // Линия пути дорисована до текущего этапа: между пятью точками четыре отрезка
  const pathShare = prog.stages.length > 1 ? Math.min(1, (curIdx + (cur.closure ? 1 : 0)) / (prog.stages.length - 1)) : 0;

  const picked = prog.stages.find((s) => s.stage.key === sp.s) ?? cur;
  const pIdx = prog.stages.indexOf(picked);
  const pDone = picked.sections.filter((s) => s.complete).length;
  const count = (m: string) => picked.sections.filter((s) => s.section.mode === m).length;
  const who = plan.client.trim() || plan.title;

  return (
    <div className="grid gap-2">
      <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3.5">
            <AsdicLockup size={22} />
            <span className="lbl">
              версия метода {plan.methodVersion} · {plan.depth === "deep" ? "глубокая" : "стандарт"}
            </span>
          </div>
          <h1 className="mt-2.5">{who}</h1>
          {who !== plan.title && <p className="mut mt-1">{plan.title}</p>}
        </div>
        <span className="flex-1" />
        <Link href={`${base}/documents`} className="btn btn-sm">
          Собрать документ
        </Link>
      </div>

      {gaps.length > 0 && (
        <Link href={`${base}/profile`} className="note-warn mt-3 hover:border-head">
          Профиль компании не заполнен: {gaps.map((g) => g.label.toLowerCase()).join(", ")}. Без этого ИИ не делает черновики, чтобы не додумывать.
        </Link>
      )}

      <div className="plang">
        <section className="card card-p flex flex-col">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="min-w-0">
              <div className="lbl">Точка A · сейчас</div>
              <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap">{plan.pointA || "Не описана"}</p>
            </div>
            <div className="min-w-0 sm:text-right">
              <div className="lbl">Точка B · цель</div>
              <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap">{plan.pointB || "Не описана"}</p>
            </div>
          </div>
          <div className="path5" style={{ ["--v" as string]: pathShare }}>
            {prog.stages.map((s, i) => {
              const done = s.sections.filter((x) => x.complete).length;
              const share = s.sections.length ? Math.round((done / s.sections.length) * 100) : 0;
              return (
                <Link
                  key={s.stage.key}
                  href={`${base}?s=${s.stage.key}`}
                  scroll={false}
                  className={`st ${s === picked ? "on" : ""} ${s.unlocked ? "" : "locked"}`}
                  style={{ ["--p" as string]: s.closure ? 100 : share }}
                  aria-label={`${s.stage.titleRu ?? s.stage.title}: принято ${done} из ${s.sections.length}`}
                  aria-current={s === picked ? "true" : undefined}
                >
                  <span className="ring">
                    <span>{LETTERS[i] ?? s.stage.num}</span>
                  </span>
                  <b>{s.stage.titleRu ?? s.stage.title}</b>
                  <small>
                    {done} из {s.sections.length}
                  </small>
                </Link>
              );
            })}
          </div>
          <div className="mut mb-4 flex flex-wrap gap-2 text-[14px]">
            <span>
              Принято {accepted} из {all.length} уровней
            </span>
            <span className="flex-1" />
            <Link href={`${base}/profile`} className="link">
              Профиль компании и точки A и B
            </Link>
          </div>
          {decide.length > 0 || drafts > 0 ? (
            <div className={`pcore mt-auto ${decide.length ? "pcore-red" : ""}`}>
              <span className={`dot ${decide.length ? "dot-red" : "dot-yellow"}`} />
              <div className="min-w-0">
                <h3>
                  {decide.length
                    ? `${decide.length} ${ru(decide.length, "решение ждёт", "решения ждут", "решений ждут")} вас`
                    : `${drafts} ${ru(drafts, "черновик ждёт", "черновика ждут", "черновиков ждут")} проверки`}
                </h3>
                {decide.length > 0 && drafts > 0 && (
                  <div className="mut text-[14px]">
                    и {drafts} {ru(drafts, "черновик", "черновика", "черновиков")} на проверке
                  </div>
                )}
              </div>
              <span className="flex-1" />
              {decide.length > 0 && (
                <Link href={`${base}/s/${decide[0].section.key}/new`} className="btn btn-red btn-sm">
                  Решить
                </Link>
              )}
              {drafts > 0 && (
                <Link href={`${base}/review`} className="btn btn-sm">
                  Проверка <small>{drafts}</small>
                </Link>
              )}
            </div>
          ) : (
            <div className="pcore mt-auto">
              <span className="dot dot-done" />
              <div className="min-w-0">
                <h3>{cur.closure ? "Все этапы закрыты" : cur.complete ? "Этап выполнен: закройте его" : "Сейчас вас ничего не ждёт"}</h3>
                <div className="mut text-[14px]">
                  {cur.closure ? "Можно собрать документ или начать новый круг." : cur.complete ? "Переход к следующему этапу подтверждает человек." : `Осталось уровней в этапе: ${cur.remaining}.`}
                </div>
              </div>
              <span className="flex-1" />
              <Link href={`${base}/${cur.stage.key}`} className="btn btn-primary">
                Открыть этап
              </Link>
            </div>
          )}
        </section>

        <section className="card card-p" aria-live="polite">
          <div className="lbl">
            Этап {LETTERS[pIdx]} · {pIdx + 1} из {prog.stages.length} · {picked.closure ? "пройден" : !picked.unlocked ? "впереди" : "в работе"}
          </div>
          <h2 className="mt-2 text-[30px]">{picked.stage.titleRu ?? picked.stage.title}</h2>
          <div className="ln" style={{ ["--v" as string]: `${picked.sections.length ? Math.round((pDone / picked.sections.length) * 100) : 0}%` }}>
            <i />
          </div>
          <div className="mut flex flex-wrap items-center gap-x-4 gap-y-1 text-[14.5px]">
            <span className="inline-flex items-center gap-2">
              <ModeDot mode="red" />
              {count("red")} решаете
            </span>
            <span className="inline-flex items-center gap-2">
              <ModeDot mode="yellow" />
              {count("yellow")} проверяете
            </span>
            <span className="inline-flex items-center gap-2">
              <ModeDot mode="green" />
              {count("green")} ИИ сам
            </span>
          </div>
          <ul className="lvs">
            {picked.sections.map((x) => {
              const openNow = picked.unlocked && !picked.closure && !x.complete;
              const waits = openNow && (x.section.mode === "red" || x.unreviewed > 0 || x.blocked > 0);
              // Те же состояния, что на странице этапа: уровень с открытыми проверками или без записей не «впереди»
              const word = x.complete ? "принято" : !openNow ? "впереди" : x.section.mode === "red" || x.unreviewed > 0 ? "ждёт вас" : x.blocked > 0 ? `проверки: ${x.blocked}` : x.items.length === 0 ? "пусто" : `нужно ещё ${x.needed}`;
              return (
                <li key={x.section.key} className={x.complete ? "" : waits ? "wait" : "ahead"}>
                  <span className={`dot dot-${x.section.mode} ${x.complete ? "is-done" : ""}`} />
                  <span className="min-w-0 truncate">{x.section.title}</span>
                  <em>{word}</em>
                </li>
              );
            })}
          </ul>
          <Link href={`${base}/${picked.stage.key}`} className={`btn w-full ${picked === cur ? "btn-primary" : ""}`}>
            {picked.unlocked ? "Открыть этап" : "Посмотреть этап"}
          </Link>
        </section>
      </div>

      <details className="card card-p mt-4">
        <summary className="cursor-pointer">
          Глубина стратегии: {DEPTHS.find((d) => d.v === plan.depth)?.t ?? "Стандарт"} <span className="mut">· изменить</span>
        </summary>
        <form action={setDepth.bind(null, planId)} className="mt-5 grid gap-4">
          <DepthChoice value={plan.depth} />
          <p className="cap">Глубокие уровни появятся в этапах и в документах. При возврате на Стандарт они скрываются, но записи в них сохраняются.</p>
          <div>
            <Submit>Сохранить</Submit>
          </div>
        </form>
      </details>
    </div>
  );
}

function ru(n: number, one: string, few: string, many: string) {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
}
