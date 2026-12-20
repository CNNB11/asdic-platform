import Link from "next/link";
import type { PlanBrief } from "@/lib/queue";
import { fmtDate } from "./ui";

/** Линия пути плана со шкалой A S D I C: единственный вид прогресса в системе */
export function PathLine({ b }: { b: Pick<PlanBrief, "percent" | "letter"> }) {
  return (
    <div className="ln" style={{ ["--v" as string]: `${b.percent}%` }}>
      <i />
      <div className="tk tk-5">
        {"ASDIC".split("").map((c) => (
          <span key={c} className={c === b.letter ? "on" : ""}>
            {c}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Что ждёт человека в плане: красные решения и жёлтые черновики */
export function Waits({ red, yellow }: { red: number; yellow: number }) {
  if (!red && !yellow) return <span className="mut">никого</span>;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      {red > 0 && (
        <>
          <i className="dot dot-red" title="Решений ждут вас" />
          {red}
        </>
      )}
      {yellow > 0 && (
        <>
          <i className="dot dot-yellow" title="Черновиков на проверке" />
          {yellow}
        </>
      )}
    </span>
  );
}

/** Таблица планов: выдерживает длинные названия и десятки строк */
export function PlanTable({ briefs, showClient = false }: { briefs: PlanBrief[]; showClient?: boolean }) {
  return (
    <div className="tb-wrap">
      <table className="tb tb-stack">
        <thead>
          <tr>
            <th>План</th>
            <th style={{ width: "30%" }}>Путь</th>
            <th>Ждёт</th>
            <th className="n">Изменён</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {briefs.map((b) => (
            <tr key={b.plan.id}>
              <td className="max-w-[320px]">
                <Link href={`/plans/${b.plan.id}`} className="block truncate hover:underline" title={b.plan.title}>
                  {b.plan.title}
                </Link>
                <div className="mut truncate text-[14px]">
                  {showClient && b.plan.client ? `${b.plan.client} · ` : ""}
                  этап {b.letter} · {b.stageTitle}
                </div>
              </td>
              <td className="wide">
                <PathLine b={b} />
              </td>
              <td>
                <Waits red={b.red} yellow={b.yellow} />
              </td>
              <td className="n mut">{fmtDate(b.plan.updatedAt)}</td>
              <td className="n end">
                <Link href={`/plans/${b.plan.id}/${b.stageKey}`} className="btn btn-sm">
                  Открыть
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
