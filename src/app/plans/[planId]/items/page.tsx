import Link from "next/link";
import { requirePlan } from "@/lib/access";
import { planItems } from "@/lib/data";
import { itemTitle } from "@/method";
import { ItemBadge, ORIGIN_LABEL, fmtDate } from "@/components/ui";
import { levelCode } from "@/components/LevelHead";

export default async function AllItemsPage({ params }: PageProps<"/plans/[planId]/items">) {
  const { planId } = await params;
  const { method } = await requirePlan(planId);
  const items = await planItems(planId);
  const base = `/plans/${planId}`;
  const waits = items.filter((i) => i.reviewStatus === "unreviewed").length;
  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid grid-cols-1 gap-3">
        <span className="lbl">Все записи плана</span>
        <h1>Всё, что уже записано</h1>
        <p className="prose-w">
          Записей: {items.length}. {waits ? `Из них ждут проверки человеком: ${waits}.` : items.length ? "Все приняты человеком." : ""}
        </p>
      </header>
      {items.length === 0 && (
        <div className="empty">
          <span>Записей пока нет. Начните с первого этапа.</span>
          <Link href={`${base}/${method.stages[0].key}`} className="btn btn-primary">
            Открыть этап {method.stages[0].title[0]}
          </Link>
        </div>
      )}
      {method.stages.map((stage) => {
        const secs = stage.sections.filter((s) => items.some((i) => i.sectionKey === s.key));
        if (!secs.length) return null;
        return (
          <section key={stage.key} className="card card-p">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2>
                <span className="mut">{stage.title[0]} ·</span> {stage.titleRu}
              </h2>
              <Link href={`${base}/${stage.key}`} className="btn btn-ghost btn-sm">
                Открыть этап
              </Link>
            </div>
            <div className="tb-wrap mt-3">
              <table className="tb tb-stack">
                <thead>
                  <tr>
                    <th>Запись</th>
                    <th>Уровень</th>
                    <th>Кто написал</th>
                    <th className="n">Изменена</th>
                    <th className="n">Состояние</th>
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
                              <Link href={`${base}/items/${it.id}`} className="link min-w-0 truncate text-head">
                                {itemTitle(sec, it.values)}
                              </Link>
                            </span>
                          </td>
                          <td className="whitespace-nowrap">
                            {sec.title} · {levelCode(stage, sec)}
                          </td>
                          <td className="whitespace-nowrap">{ORIGIN_LABEL[it.origin] ?? it.origin}</td>
                          <td className="n">{fmtDate(it.updatedAt)}</td>
                          <td className="n end">
                            <ItemBadge red={sec.mode === "red"} status={it.reviewStatus} />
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
