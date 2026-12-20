import Link from "next/link";
import { and, desc, eq, inArray } from "drizzle-orm";
import { db, schema } from "@/db";
import { requireSurvey, loadResponses } from "@/lib/surveys/data";
import { linkPlanOnly, transferToPlan } from "@/app/surveys/actions";
import { Submit, PendingNote } from "@/components/Submit";
import { ASDIC } from "@/method/asdic";
import { draftKind, estimate, fmtCredits } from "@/lib/billing/tiers";
import { ModeDot } from "@/components/ui";

/** Перенос результатов в план ASDIC: источник с агрегатами и черновики по уровням, которые ждут проверки */
export default async function PlanTransfer({ params, searchParams }: PageProps<"/surveys/[surveyId]/plan">) {
  const { surveyId } = await params;
  const sp = await searchParams;
  const { user, survey } = await requireSurvey(surveyId);
  const plans = await db.select().from(schema.plans).where(eq(schema.plans.ownerId, user.id)).orderBy(desc(schema.plans.updatedAt));
  const rs = await loadResponses(surveyId);
  const n = rs.filter((r) => r.status === "completed").length;
  const sections = ASDIC.stages.flatMap((st) => st.sections.map((s) => ({ stage: st.titleRu ?? st.title, s })));
  const used = [...new Set(survey.questions.map((q) => q.level).filter((x): x is string => !!x))]
    .map((k) => sections.find((x) => x.s.key === k))
    .filter((x): x is NonNullable<typeof x> => !!x && !x.s.visuals);

  if (typeof sp.done === "string" || sp.failed) {
    const ids = String(sp.done ?? "").split(",").filter(Boolean);
    const planId = String(sp.plan ?? "");
    const ops = ids.length ? await db.select({ id: schema.aiOps.id, sectionKey: schema.aiOps.sectionKey, status: schema.aiOps.status }).from(schema.aiOps).where(and(eq(schema.aiOps.planId, planId), inArray(schema.aiOps.id, ids))) : [];
    return (
      <section className="card card-p grid grid-cols-1 gap-4">
        <h3>Перенесено в план</h3>
        <p className="prose-w">
          Сводка анкеты добавлена в источники плана, и по {ops.length} уровням готовы черновики. Они ждут вашей проверки: откройте каждый, примите нужное или отклоните.
          {sp.failed && sp.failed !== "0" ? ` По ${String(sp.failed)} уровням черновик не получился, его можно запустить из уровня кнопкой ИИ.` : ""}
        </p>
        <ul className="lvs" style={{ margin: 0 }}>
          {ops.map((o) => {
            const sec = sections.find((x) => x.s.key === o.sectionKey);
            return (
              <li key={o.id}>
                {sec && <ModeDot mode={sec.s.mode} />}
                <Link href={`/plans/${planId}/ops/${o.id}`} className="link">
                  {sec ? `${sec.stage} · ${sec.s.title}` : o.sectionKey}
                </Link>
                <em>{o.status === "failed" ? "не получился" : sec?.s.mode === "red" ? "выбрать вариант" : "проверить и принять"}</em>
              </li>
            );
          })}
        </ul>
        <div className="flex flex-wrap gap-2">
          <Link href={`/plans/${planId}/review`} className="btn btn-primary btn-sm">
            Открыть проверку
          </Link>
          <Link href={`/plans/${planId}/sources`} className="btn btn-sm">
            Источник в плане
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      {sp.err === "noanswers" && <p className="note-err">Пока нет законченных анкет: переносить нечего.</p>}
      <section className="card card-p grid grid-cols-1 gap-4">
        <h3>Перенести ответы в план ASDIC™</h3>
        <p className="prose-w">
          Одной кнопкой сводка анкеты станет источником плана с подписью «анкета, {n} ответов, {new Date().toLocaleDateString("ru-RU")}». В план идут только обобщённые цифры и темы, без отдельных ответов и личных данных. По каждому выбранному уровню ИИ подготовит черновик из этой сводки: жёлтые уровни ждут проверки, а по красным (решает человек) придут варианты в экран «Решение».
        </p>
        {plans.length === 0 ? (
          <div className="empty">
            <b className="text-head">Планов пока нет</b>
            <span>Создайте план, и сюда можно будет перенести ответы.</span>
            <Link href="/plans#new" className="btn btn-sm">
              Новый план
            </Link>
          </div>
        ) : (
          <form action={transferToPlan.bind(null, surveyId)} className="grid grid-cols-1 gap-5">
            <label className="grid gap-1.5">
              <span className="lbl">План</span>
              <select name="planId" className="field" style={{ maxWidth: 520 }} defaultValue={survey.planId ?? plans[0].id}>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="grid grid-cols-1">
              <legend className="lbl mb-2">Уровни, куда лягут ответы</legend>
              {used.length === 0 && <p className="note-warn">У вопросов не указаны уровни ASDIC. Укажите их во вкладке «Вопросы» или перенесите только источник.</p>}
              {used.map(({ stage, s }) => (
                <label key={s.key} className="flex cursor-pointer flex-wrap items-center gap-x-3 gap-y-1 border-t border-line py-2.5">
                  <input type="checkbox" name="level" value={s.key} defaultChecked className="check" />
                  <ModeDot mode={s.mode} />
                  <span className="text-head">
                    {stage} · {s.title}
                  </span>
                  <span className="num ml-auto text-[13.5px]">
                    вопросов {survey.questions.filter((q) => q.level === s.key).length} · черновик ИИ {fmtCredits(estimate(draftKind(s.mode === "red", false)))}
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="flex flex-wrap items-center gap-3">
              <Submit pending="Переношу и готовлю черновики…">Перенести в план</Submit>
              <button formAction={linkPlanOnly.bind(null, surveyId)} className="btn">
                Только добавить источник, без ИИ
              </button>
            </div>
            <PendingNote text="Черновики по уровням готовятся параллельно, обычно 1–2 минуты." />
          </form>
        )}
      </section>
    </div>
  );
}
