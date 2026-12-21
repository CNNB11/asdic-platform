import Link from "next/link";
import { requirePlan } from "@/lib/access";
import { planItems } from "@/lib/data";
import { saveTeam } from "@/app/actions";
import { Submit } from "@/components/Submit";
import { ROLES } from "@/method/asdic";
import { i18n } from "@/i18n/server";
import { inPhrase, makeT } from "@/i18n/core";
import { TEAM } from "@/i18n/dict/team";
import { METHOD } from "@/i18n/dict/method";

const COVER = [
  { v: "", t: "Как закрыть?" },
  { v: "hire", t: "Нанять в штат" },
  { v: "freelance", t: "Фрилансер" },
  { v: "agency", t: "Подрядчик или агентство" },
  { v: "train", t: "Обучить сотрудника" },
  { v: "owner", t: "Пока делает собственник" },
];

/** Роли, а не имена: видно, кто есть, а кого нет, и на какие действия плана это влияет */
export default async function TeamPage({ params }: PageProps<"/plans/[planId]/team">) {
  const { planId } = await params;
  const { plan } = await requirePlan(planId);
  const { t, lang } = await i18n(TEAM);
  const tm = makeT(lang, METHOD);
  const actions = (await planItems(planId)).filter((i) => i.sectionKey === "action_plan");
  const team = plan.team ?? [];
  const custom = team.filter((r) => r.key.startsWith("custom_"));
  // Роли метода переводятся, свои роли остаются как их написал человек
  const rows = [...ROLES.map((r) => ({ key: r.value, label: tm(r.label) })), ...custom.map((r) => ({ key: r.key, label: r.label }))];
  const used = (key: string) => actions.filter((a) => a.values.owner === key);
  const gaps = rows.filter((r) => used(r.key).length > 0 && team.find((x) => x.key === r.key)?.status !== "have");
  const save = saveTeam.bind(null, planId);
  const have = rows.filter((r) => team.find((x) => x.key === r.key)?.status === "have").length;
  const marked = rows.filter((r) => team.find((x) => x.key === r.key)?.status).length;
  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid grid-cols-1 gap-3">
        <span className="lbl">{t("Команда плана")}</span>
        <h1>{t("Кто будет выполнять план")}</h1>
        <p className="prose-w">
          {t("Отметьте, какие роли у вас есть, а каких нет. Действия плана назначаются на роль, поэтому сразу видно, где дыры. Имена необязательны. ИИ учитывает команду, когда предлагает план действий.")}
        </p>
      </header>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="card card-p">
          <span className="lbl">{t("Роли в команде")}</span>
          <b className="kpi mt-2 text-head">
            {t("{a} из {b}", { a: have, b: rows.length })}
          </b>
          <span className="cap">{t("отмечены как «есть»")}</span>
        </div>
        <div className="card card-p">
          <span className="lbl">{t("Не хватает для плана")}</span>
          <b className="kpi mt-2 text-head">{gaps.length}</b>
          <span className="cap">{gaps.length ? t("на них уже назначены действия") : t("дыр под действия плана нет")}</span>
        </div>
        <div className="card card-p">
          <span className="lbl">{t("Не отмечено")}</span>
          <b className="kpi mt-2 text-head">{rows.length - marked}</b>
          <span className="cap">{t("ролей без ответа")}</span>
        </div>
      </div>

      {gaps.length > 0 && (
        <section className="card card-p">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <i className="dot dot-yellow" aria-hidden="true" />
            <h3>{t("Роли, которых не хватает для плана")}</h3>
          </div>
          <ul className="lvs" style={{ marginBottom: 0 }}>
            {gaps.map((r) => {
              const m = team.find((x) => x.key === r.key);
              return (
                <li key={r.key} className="flex-wrap !items-start">
                  <span className="min-w-0 flex-1 basis-64">
                    <span className="text-head" dir="auto">{r.label}</span>
                    <span className="cap block">
                      {m?.status === "partial" ? t("Есть частично") : m ? t("Нет в команде") : t("Не отмечено")}
                      {m?.cover ? t(", закрываем так: {how}", { how: inPhrase(lang, t(COVER.find((c) => c.v === m.cover)?.t ?? "")) }) : t(", способ закрыть не выбран")}
                    </span>
                    <span className="mt-1 grid gap-0.5">
                      {used(r.key).map((a) => (
                        <Link key={a.id} href={`/plans/${planId}/items/${a.id}`} className="link cap" dir="auto">
                          {String(a.values.what ?? "")}
                        </Link>
                      ))}
                    </span>
                  </span>
                  <em>{t("действий: {n}", { n: used(r.key).length })}</em>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <form action={save} className="card card-p grid grid-cols-1 gap-1">
        <div className="lbl hidden grid-cols-[1.4fr_auto_1fr_1fr] gap-3 pb-3 md:grid">
          <span>{t("Роль")}</span>
          <span className="w-[17rem]">{t("Есть в команде?")}</span>
          <span>{t("Кто")}</span>
          <span>{t("Если нет")}</span>
        </div>
        {rows.map((r) => {
          const m = team.find((x) => x.key === r.key);
          const n = used(r.key).length;
          return (
            <div key={r.key} className="grid grid-cols-1 items-center gap-2 border-t border-line py-3 md:grid-cols-[1.4fr_auto_1fr_1fr] md:gap-3">
              <span className="text-head">
                <span dir="auto">{r.label}</span>
                {n > 0 && <span className="cap block">{t("в плане действий: {n}", { n })}</span>}
              </span>
              <span className="seg w-fit md:w-[17rem]">
                {[
                  ["have", "Есть"],
                  ["partial", "Частично"],
                  ["missing", "Нет"],
                ].map(([v, l]) => (
                  <label key={v} className="flex-1 text-center has-[:checked]:bg-panel-2 has-[:checked]:text-head has-[:checked]:shadow-[inset_0_0_0_1px_var(--line-2)] has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-head">
                    <input type="radio" name={`s_${r.key}`} value={v} defaultChecked={m?.status === v} className="sr-only" />
                    {t(l)}
                  </label>
                ))}
              </span>
              <input name={`n_${r.key}`} defaultValue={m?.name ?? ""} className="field" dir="auto" placeholder={t("Имя, необязательно")} aria-label={`${t("Кто")}: ${r.label}`} />
              <select name={`c_${r.key}`} defaultValue={m?.cover ?? ""} className="field" aria-label={`${t("Если нет")}: ${r.label}`}>
                {COVER.map((c) => (
                  <option key={c.v} value={c.v}>
                    {t(c.t)}
                  </option>
                ))}
              </select>
            </div>
          );
        })}
        <label className="mt-4 grid gap-1.5 border-t border-line pt-4">
          <span className="text-head">{t("Свои роли")}</span>
          <span className="cap">{t("По одной в строке, например «Технолог производства». После сохранения появятся в списке выше.")}</span>
          <textarea name="custom" defaultValue={custom.map((c) => c.label).join("\n")} className="field" dir="auto" rows={2} />
        </label>
        <div className="mt-4">
          <Submit className="btn btn-primary btn-plain">{t("Сохранить команду")}</Submit>
        </div>
      </form>
    </div>
  );
}
