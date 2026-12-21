import Link from "next/link";
import type { PlanBrief } from "@/lib/queue";
import { makeT } from "@/i18n/core";
import { i18n } from "@/i18n/server";
import { CABINET } from "@/i18n/dict/cabinet";
import { METHOD } from "@/i18n/dict/method";
import { fmtDate } from "./ui";

/** Линия пути плана со шкалой A S D I C: единственный вид прогресса в системе. Идёт слева направо на любом языке, как сам знак. */
export function PathLine({ b }: { b: Pick<PlanBrief, "percent" | "letter"> }) {
  return (
    <div className="ln" dir="ltr" style={{ ["--v" as string]: `${b.percent}%` }}>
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
export async function Waits({ red, yellow }: { red: number; yellow: number }) {
  const { t } = await i18n(CABINET);
  if (!red && !yellow) return <span className="mut">{t("никого")}</span>;
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      {red > 0 && (
        <>
          <i className="dot dot-red" title={t("Решений ждут вас")} />
          {red}
        </>
      )}
      {yellow > 0 && (
        <>
          <i className="dot dot-yellow" title={t("Черновиков на проверке")} />
          {yellow}
        </>
      )}
    </span>
  );
}

/** Таблица планов: выдерживает длинные названия и десятки строк */
export async function PlanTable({ briefs, showClient = false }: { briefs: PlanBrief[]; showClient?: boolean }) {
  const { t, lang } = await i18n(CABINET);
  const tm = makeT(lang, METHOD);
  return (
    <div className="tb-wrap">
      <table className="tb tb-stack">
        <thead>
          <tr>
            <th>{t("План")}</th>
            <th style={{ width: "30%" }}>{t("Путь")}</th>
            <th>{t("Ждёт")}</th>
            <th className="n">{t("Изменён")}</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {briefs.map((b) => (
            <tr key={b.plan.id}>
              <td className="max-w-[320px]">
                <Link href={`/plans/${b.plan.id}`} className="block truncate hover:underline" title={b.plan.title} dir="auto">
                  {b.plan.title}
                </Link>
                <div className="mut truncate text-[14px]">
                  {showClient && b.plan.client ? `${b.plan.client} · ` : ""}
                  {t("этап {letter} · {title}", { letter: b.letter, title: tm(b.stageTitle) })}
                </div>
              </td>
              <td className="wide">
                <PathLine b={b} />
              </td>
              <td>
                <Waits red={b.red} yellow={b.yellow} />
              </td>
              <td className="n mut">{fmtDate(b.plan.updatedAt, lang)}</td>
              <td className="n end">
                <Link href={`/plans/${b.plan.id}/${b.stageKey}`} className="btn btn-sm">
                  {t("Открыть")}
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
