import Link from "next/link";
import { requirePlan } from "@/lib/access";
import { planItems } from "@/lib/data";
import { approveItem } from "@/app/actions";
import { itemTitle } from "@/method";
import { Submit } from "@/components/Submit";
import { ItemBadge, ORIGIN_LABEL, ValuesView } from "@/components/ui";
import { levelCode } from "@/components/LevelHead";
import { blocking, itemChecks } from "@/lib/checks";

/** Очередь записей, которые сделал ИИ и ещё не проверил человек */
export default async function ReviewPage({ params }: PageProps<"/plans/[planId]/review">) {
  const { planId } = await params;
  const { method } = await requirePlan(planId);
  const all = await planItems(planId);
  const checks = await itemChecks(method, all);
  const open = (id: string) => blocking(checks.get(id));
  const items = all.filter((i) => checks.has(i.id) && (i.reviewStatus === "unreviewed" || open(i.id).length > 0));
  const base = `/plans/${planId}`;
  const red = items.filter((i) => method.stages.some((st) => st.sections.some((s) => s.key === i.sectionKey && s.mode === "red")) && i.reviewStatus === "unreviewed");
  const blocked = items.filter((i) => open(i.id).length > 0);
  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid grid-cols-1 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="lbl">Очередь проверки</span>
          <Link href={`${base}/check`} className="btn btn-ghost btn-sm">
            Противоречия в плане
          </Link>
        </div>
        <h1>Что ждёт вашей проверки</h1>
        <p className="prose-w">
          Черновик ИИ не засчитывается в план, пока его не принял человек. Решения со знаком «Решение за вами» засчитываются только после подписи. Обязательные проверки не дают закрыть этап, пока запись не исправлена или проверка не отклонена с причиной.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="card card-p">
          <span className="lbl">Всего в очереди</span>
          <b className="kpi mt-2 text-head">{items.length}</b>
          <span className="cap">{items.length ? "записей ждут человека" : "всё проверено"}</span>
        </div>
        <div className="card card-p">
          <span className="lbl">Ждут подписи</span>
          <b className="kpi mt-2 text-head">{red.length}</b>
          <span className="cap">решения, которые принимаете вы</span>
        </div>
        <div className="card card-p">
          <span className="lbl">Не дают закрыть этап</span>
          <b className="kpi mt-2 text-head">{blocked.length}</b>
          <span className="cap">записи с обязательной проверкой</span>
        </div>
      </div>

      {items.length === 0 && <p className="note-ok">Всё проверено. Новые черновики ИИ появятся здесь.</p>}
      {method.stages.map((stage) => {
        const list = items.filter((i) => stage.sections.some((s) => s.key === i.sectionKey));
        if (!list.length) return null;
        return (
          <section key={stage.key} className="grid grid-cols-1 gap-3">
            <div className="flex items-baseline gap-3">
              <h2>
                <span className="mut">{stage.title[0]} ·</span> {stage.titleRu}
              </h2>
              <span className="cap">{list.length}</span>
            </div>
            {list.map((it) => {
              const section = stage.sections.find((s) => s.key === it.sectionKey)!;
              const isRed = section.mode === "red";
              const waits = it.reviewStatus === "unreviewed";
              return (
                <div key={it.id} className={waits && !isRed ? "draft" : `card card-p ${isRed && waits ? "sign-card" : ""}`}>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <i className={`dot dot-${section.mode}`} aria-hidden="true" />
                    <span className={waits && !isRed ? "draft-lb" : "lbl"}>
                      {section.title} · {levelCode(stage, section)}
                    </span>
                    <span className="cap">{ORIGIN_LABEL[it.origin] ?? it.origin}</span>
                    <span className="ml-auto">
                      <ItemBadge red={isRed} status={it.reviewStatus} />
                    </span>
                  </div>
                  <Link href={`${base}/items/${it.id}`} className="link mt-3 block text-[19px] leading-snug text-head">
                    {itemTitle(section, it.values)}
                  </Link>
                  {open(it.id).length > 0 && (
                    <ul className="mt-3 grid gap-2">
                      {open(it.id).map((c) => (
                        <li key={c.key} className="note-warn">
                          {c.title}
                        </li>
                      ))}
                    </ul>
                  )}
                  <details className="mt-3">
                    <summary className="cap cursor-pointer">Показать поля</summary>
                    <div className="mt-3">
                      <ValuesView section={section} values={it.values} compact />
                    </div>
                  </details>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {!waits ? (
                      <Link href={`${base}/items/${it.id}#checks`} className="btn">
                        Исправить или отклонить с причиной
                      </Link>
                    ) : isRed ? (
                      <Link href={`${base}/items/${it.id}/edit`} className="btn btn-red">
                        Проверить и подписать
                      </Link>
                    ) : (
                      <form action={approveItem.bind(null, planId, it.id)}>
                        <Submit className="btn" pending="…">
                          Принять
                        </Submit>
                      </form>
                    )}
                    <Link href={`${base}/items/${it.id}`} className="btn btn-ghost">
                      Открыть с цитатами
                    </Link>
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
