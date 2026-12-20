import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { requirePlan, sectionOr404 } from "@/lib/access";
import { ackCritique, applyDraft, applyImprove, discardOp } from "@/app/actions";
import type { CritiqueResult, DraftResult, ImproveResult, OptionsResult } from "@/lib/ai/ops";
import { displayValue, itemTitle } from "@/method";
import { Submit } from "@/components/Submit";
import { EvidenceList, FieldInput, OP_LABEL, ValuesView, fmtDate } from "@/components/ui";
import { LevelHead } from "@/components/LevelHead";
import { i18n } from "@/i18n/server";
import type { T } from "@/i18n/core";
import { trSection } from "@/i18n/method";
import { PLAN } from "@/i18n/dict/plan";
import { RECORD } from "@/i18n/dict/record";
import { AISTEP } from "@/i18n/dict/aistep";

const SEVERITY: Record<string, string> = { high: "серьёзно", medium: "заметно", low: "мелочь" };

/** Результат операции ИИ: человек выбирает, что принять */
export default async function OpPage({ params }: PageProps<"/plans/[planId]/ops/[opId]">) {
  const { planId, opId } = await params;
  const { user, method } = await requirePlan(planId);
  const [op] = await db.select().from(schema.aiOps).where(and(eq(schema.aiOps.id, opId), eq(schema.aiOps.planId, planId)));
  if (!op) notFound();
  const { stage, section: sectionRu } = sectionOr404(method, op.sectionKey);
  const { t, lang } = await i18n(AISTEP, RECORD, PLAN);
  const section = trSection(sectionRu, lang);
  const base = `/plans/${planId}`;
  const [item] = op.itemId ? await db.select().from(schema.items).where(eq(schema.items.id, op.itemId)) : [];
  const back = item ? `${base}/items/${item.id}` : `${base}/${stage.key}`;
  const discard = discardOp.bind(null, planId, op.id);

  const header = (
    <LevelHead stage={stage} section={sectionRu} title={`${t(OP_LABEL[op.kind])}: ${section.title}`} backHref={back} backLabel={item ? t("Назад к записи") : t("Назад к этапу")}>
      <p className="cap">
        {fmtDate(op.createdAt, lang)}
        {op.model && (
          <>
            {" · "}
            <bdi>{op.model}</bdi>
          </>
        )}
        {item && (
          <>
            {" · "}
            <bdi>{itemTitle(section, item.values)}</bdi>
          </>
        )}
      </p>
      {op.guidance && (
        <p className="cap">
          {t("Указания:")} <bdi>{op.guidance}</bdi>
        </p>
      )}
    </LevelHead>
  );

  if (op.status === "failed" || op.status === "running") {
    return (
      <div className="grid max-w-5xl gap-6">
        {header}
        <div className="card card-p">
          <p className="note-err">{op.status === "running" ? t("Шаг ИИ ещё идёт или был прерван.") : t("Шаг ИИ не выполнен. Кредиты за него не списаны.")}</p>
          {op.error && <p className="cap mt-3" dir="auto">{op.error}</p>}
          <Link href={back} className="btn mt-4">
            {t("Вернуться")}
          </Link>
        </div>
      </div>
    );
  }
  if (op.status !== "ready") {
    return (
      <div className="grid max-w-5xl gap-6">
        {header}
        <div className="card p-5">
          <p className="text-head">{op.status === "applied" ? t("Результат уже принят.") : t("Результат отклонён.")}</p>
          {op.outcome && <p className="mt-1" dir="auto">{op.outcome}</p>}
          <Link href={back} className="btn mt-4">
            {t("Вернуться")}
          </Link>
        </div>
      </div>
    );
  }

  const research = (op.result as { research?: DraftResult["research"] }).research;
  const dropped = (op.result as { dropped?: number }).dropped ?? 0;
  const questions = (op.result as { questions?: string[] }).questions ?? [];
  const meta = (
    <>
      {questions.length > 0 && (
        <div className="draft grid gap-2">
          <span className="draft-lb">{t("Вопросы ИИ")}</span>
          <p className="text-head">{t("ИИ не стал додумывать и спрашивает вас")}</p>
          <ul className="grid list-disc gap-1 ps-5">
            {questions.map((q) => (
              <li key={q}>
                <bdi>{q}</bdi>
              </li>
            ))}
          </ul>
          <p className="cap">
            {t("Ответьте в")}{" "}
            <Link href={`/plans/${planId}/profile`} className="link">
              {t("профиле компании")}
            </Link>{" "}
            {t("или загрузите документ с ответом в источники, затем запустите черновик снова. Поля, которые ИИ оставил пустыми, можно заполнить сами.")}
          </p>
        </div>
      )}
      {dropped > 0 && <p className="cap">{t("Отброшено цитат, которых нет в источниках: {n}. Соответствующие утверждения проверьте особенно внимательно.", { n: dropped })}</p>}
      {research && (
        <details className="card card-p">
          <summary className="cursor-pointer text-head">
            {t("Поиск в интернете: запросов {q}, страниц с цитатами {p}", { q: research.queries.length, p: research.urls.length })}
          </summary>
          <ul className="mt-3 grid gap-1 text-sm">
            {research.queries.map((q) => (
              <li key={q} className="cap" dir="auto">
                «{q}»
              </li>
            ))}
            {research.urls.map((u) => (
              <li key={u.url}>
                <a href={u.url} target="_blank" rel="noreferrer" className="link" dir="auto">
                  {u.title}
                </a>
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );

  if (op.kind === "options") {
    const r = op.result as OptionsResult;
    return (
      <div className="grid max-w-5xl gap-6">
        {header}
        <p className="prose-w">
          {t("Это решение остаётся за человеком. ИИ не выбирает за вас: сравните варианты, начиная со слабых мест. Выбранный вариант откроется в форме, где его можно переписать и подписать. Подписывает {name}.", { name: user.name })}
        </p>
        {r.notes && <Notes text={r.notes} planId={planId} t={t} lang={lang} />}
        {meta}
        <div className="grid gap-4 lg:grid-cols-3">
          {r.options.map((o, i) => (
            <div key={i} className="card flex flex-col gap-4 p-5">
              <div>
                <span className="lbl">{t("Вариант {n}", { n: i + 1 })}</span>
                <h3 className="mt-1" dir="auto">{o.title}</h3>
              </div>
              <Block label={t("Слабые места")} text={o.cons} />
              <Block label={t("Сильные стороны")} text={o.pros} />
              <Block label={t("Риски")} text={o.risks} />
              {(o.basedOn?.length ?? 0) > 0 && <p className="cap">{t("Опирается на записей анализа: {n}", { n: o.basedOn!.length })}</p>}
              <details>
                <summary className="cap cursor-pointer">{t("Поля решения и цитаты")}</summary>
                <div className="mt-3">
                  <ValuesView section={section} values={o.values} evidence={o.evidence} compact t={t} lang={lang} />
                </div>
              </details>
              <Link href={`${base}/s/${section.key}/new?op=${op.id}&opt=${i}`} className="btn btn-red mt-auto w-full">
                {t("Выбрать и перейти к подписи")}
              </Link>
            </div>
          ))}
        </div>
        <form action={discard} className="flex flex-wrap gap-3">
          <Link href={`${base}/s/${section.key}/new?op=${op.id}`} className="btn">
            {t("Записать свой вариант")}
          </Link>
          <Link href={back} className="btn btn-ghost">
            {t("Решить позже")}
          </Link>
          <Submit className="btn btn-ghost" pending="…">
            {t("Отклонить все варианты")}
          </Submit>
        </form>
      </div>
    );
  }

  if (op.kind === "draft_sources" || op.kind === "draft_web") {
    const r = op.result as DraftResult;
    return (
      <div className="grid max-w-5xl gap-6">
        {header}
        {r.notes && <Notes text={r.notes} planId={planId} t={t} lang={lang} />}
        {meta}
        {r.items.length === 0 ? (
          <div className="card p-5">
            <p>{t("ИИ не нашёл, что предложить по этим материалам.")}</p>
            <form action={discard} className="mt-4">
              <Submit className="btn">{t("Закрыть")}</Submit>
            </form>
          </div>
        ) : (
          <form action={applyDraft.bind(null, planId, op.id)} className="grid gap-4">
            <p className="cap">{t("Отметьте записи, которые стоит сохранить, и поправьте текст прямо здесь: сохранится то, что в полях. Сохранённые записи появятся в плане со статусом «требует проверки».")}</p>
            {r.items.map((it, i) => (
              <div key={i} className="draft grid gap-4">
                <span className="draft-lb">{t("Черновик ИИ · {n} из {total}", { n: i + 1, total: r.items.length })}</span>
                <label className="flex cursor-pointer items-start gap-3">
                  <input type="checkbox" name="pick" value={i} defaultChecked className="check mt-1" />
                  <h3 dir="auto">{itemTitle(section, it.values)}</h3>
                </label>
                <div className="grid gap-4">
                  <input type="hidden" name={`d${i}__edit`} value="1" />
                  {section.fields.map((f) => {
                    const ev = it.evidence.filter((e) => e.field === f.key);
                    return (
                      <label key={f.key} className="grid gap-1.5">
                        <span className="cap">{f.label}</span>
                        <FieldInput f={f} value={it.values[f.key]} name={`d${i}_${f.key}`} t={t} />
                        {ev.length > 0 && <EvidenceList ev={ev} t={t} />}
                      </label>
                    );
                  })}
                </div>
                {it.evidence.length === 0 && <p className="note-warn">{t("Без цитат из источников: проверьте факты сами.")}</p>}
              </div>
            ))}
            <div className="flex flex-wrap gap-3">
              <Submit className="btn btn-primary btn-plain">{t("Сохранить выбранные")}</Submit>
              <Link href={back} className="btn btn-ghost">
                {t("Решить позже")}
              </Link>
              <button formAction={discard} className="btn btn-ghost">
                {t("Отклонить всё")}
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  if (op.kind === "improve_sources" || op.kind === "improve_web") {
    const r = op.result as ImproveResult;
    const label = (k: string) => section.fields.find((f) => f.key === k)?.label ?? k;
    return (
      <div className="grid max-w-5xl gap-6">
        {header}
        {r.summary && (
          <p className="banner">
            <span dir="auto">{r.summary}</span>
          </p>
        )}
        {meta}
        {section.mode === "red" && r.changes.length > 0 && (
          <p className="banner"><i className="dot dot-red" aria-hidden="true" /><span>{t("Это подписанное решение. После изменений оно снова потребует подписи.")}</span></p>
        )}
        {r.changes.length === 0 ? (
          <div className="card p-5">
            <p>{t("ИИ не нашёл, что улучшить по этим материалам.")}</p>
            <form action={discard} className="mt-4">
              <Submit className="btn">{t("Закрыть")}</Submit>
            </form>
          </div>
        ) : (
          <form action={applyImprove.bind(null, planId, op.id)} className="grid gap-4">
            <p className="cap">{t("Предложенный текст можно поправить прямо здесь: применится то, что в поле.")}</p>
            {r.changes.map((c) => {
              const f = section.fields.find((x) => x.key === c.field);
              return (
                <div key={c.field} className="draft grid gap-3">
                  <span className="draft-lb">{t("Предложение ИИ")}</span>
                  <label className="flex cursor-pointer items-start gap-3">
                    <input type="checkbox" name="pick" value={c.field} defaultChecked className="check mt-1" />
                    <h3>{label(c.field)}</h3>
                  </label>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div>
                      <div className="cap">{t("Сейчас")}</div>
                      <p className="mt-1 whitespace-pre-wrap" dir="auto">{displayValue(section, c.field, c.current, lang) || t("пусто")}</p>
                    </div>
                    <label className="grid content-start gap-1">
                      <span className="cap">{t("Предлагается")}</span>
                      {f && <input type="hidden" name={`p__${c.field}`} value="1" />}
                      {f ? <FieldInput f={f.type === "text" ? { ...f, type: "longtext" } : f} value={c.proposed} name={`p_${c.field}`} t={t} /> : <p className="mt-1 whitespace-pre-wrap text-head" dir="auto">{String(c.proposed)}</p>}
                    </label>
                  </div>
                  <p className="cap">
                    {t("Почему:")} <bdi>{c.rationale}</bdi>
                  </p>
                  {c.evidence.length > 0 && <EvidenceList ev={c.evidence} t={t} />}
                </div>
              );
            })}
            <div className="flex flex-wrap gap-3">
              <Submit className="btn btn-primary btn-plain">{t("Применить выбранное")}</Submit>
              <Link href={back} className="btn btn-ghost">
                {t("Решить позже")}
              </Link>
              <button formAction={discard} className="btn btn-ghost">
                {t("Отклонить всё")}
              </button>
            </div>
          </form>
        )}
      </div>
    );
  }

  const r = op.result as CritiqueResult;
  return (
    <div className="grid max-w-5xl gap-6">
      {header}
      <p className="banner">
        <span dir="auto">{r.overall}</span>
      </p>
      <div className="grid gap-3">
        {r.findings.map((f, i) => (
          <div key={i} className="card card-p" style={f.severity === "high" ? { borderColor: "var(--head)" } : undefined}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 dir="auto">{f.criterion}</h3>
              <span className={`chip ${f.severity === "high" ? "text-head" : ""}`}>{t(SEVERITY[f.severity])}</span>
            </div>
            <p className="mt-2 text-head" dir="auto">{f.issue}</p>
            <p className="mt-2">
              {t("Что сделать:")} <bdi>{f.suggestion}</bdi>
            </p>
          </div>
        ))}
        {r.findings.length === 0 && <p>{t("Замечаний нет.")}</p>}
      </div>
      <div className="flex flex-wrap gap-3">
        {item && (
          <Link href={`${base}/items/${item.id}/edit`} className="btn">
            {t("Исправить запись")}
          </Link>
        )}
        <form action={ackCritique.bind(null, planId, op.id)}>
          <Submit className="btn btn-ghost">{t("Прочитано")}</Submit>
        </form>
      </div>
    </div>
  );
}

function Block({ label, text }: { label: string; text: string }) {
  if (!text) return null;
  return (
    <div>
      <div className="cap">{label}</div>
      <p className="mt-1 whitespace-pre-wrap" dir="auto">{text}</p>
    </div>
  );
}

/** Заметки ИИ. Если в них есть противоречие, даём перейти к проверке плана, где его можно исправить */
function Notes({ text, planId, t, lang }: { text: string; planId: string; t: T; lang: string }) {
  const conflict = /противореч|не сход|расход|не совпада|несоответств/i.test(text);
  return (
    <div className="banner block">
      <p dir="auto">{text}</p>
      {conflict && (
        <Link href={`/plans/${planId}/check`} className="link mt-2 inline-block text-head">
          {t("Похоже на противоречие в цифрах. Открыть и исправить")} {lang === "ar" ? "←" : "→"}
        </Link>
      )}
    </div>
  );
}
