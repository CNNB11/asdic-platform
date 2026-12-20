import Link from "next/link";
import type { DecisionMode, Section, Stage } from "@/method";

const WHO: Record<DecisionMode, string> = {
  red: "Решение за вами",
  yellow: "ИИ делает, вы проверяете",
  green: "ИИ делает сам",
};

/** Код уровня: буква этапа и номер уровня в нём, например S3 */
export function levelCode(stage: Stage, section: Section) {
  const i = stage.sections.findIndex((s) => s.key === section.key);
  return `${stage.title[0]}${i >= 0 ? i + 1 : ""}`;
}

/** Шапка страницы уровня: знак «кто решает», код уровня, заголовок, пояснение и возврат */
export function LevelHead({
  stage,
  section,
  title,
  desc,
  backHref,
  backLabel = "Назад к этапу",
  done,
  children,
}: {
  stage: Stage;
  section: Section;
  title: string;
  desc?: React.ReactNode;
  backHref: string;
  backLabel?: string;
  /** Уровень уже принят или подписан: знак становится серым */
  done?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <header className="grid grid-cols-1 gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <i className={`dot dot-${section.mode} ${done ? "is-done" : ""}`} aria-hidden="true" />
          <span className={`lbl ${section.mode === "red" && !done ? "redc" : ""}`}>
            {WHO[section.mode]} · {levelCode(stage, section)}
          </span>
        </div>
        <Link href={backHref} className="btn btn-ghost btn-sm">
          {backLabel}
        </Link>
      </div>
      <h1>{title}</h1>
      {desc && <p className="prose-w">{desc}</p>}
      {children}
    </header>
  );
}

/** Уровни, которые идут в этапе следом: что откроется после этой записи */
export function NextLevels({ stage, section, limit = 4 }: { stage: Stage; section: Section; limit?: number }) {
  const i = stage.sections.findIndex((s) => s.key === section.key);
  const next = stage.sections.slice(i + 1, i + 1 + limit);
  if (!next.length) return null;
  return (
    <div className="card card-p">
      <span className="lbl">Следом в этапе</span>
      <ul className="lvs" style={{ marginBottom: 0 }}>
        {next.map((s) => (
          <li key={s.key}>
            <i className={`dot dot-${s.mode}`} aria-hidden="true" />
            {s.title}
          </li>
        ))}
      </ul>
    </div>
  );
}
