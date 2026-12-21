import { requirePlan } from "@/lib/access";
import { saveProfile } from "@/app/actions";
import { PROFILE_FIELDS, profileGaps, profileValue } from "@/lib/profile";
import { ProfileForm } from "@/components/ProfileForm";
import { i18n } from "@/i18n/server";
import { inPhrase } from "@/i18n/core";
import { PLAN } from "@/i18n/dict/plan";
import { REVIEW } from "@/i18n/dict/review";

/** Профиль компании и точки A/B. Каждый запрос к ИИ начинается с них. */
export default async function ProfilePage({ params, searchParams }: PageProps<"/plans/[planId]/profile">) {
  const { planId } = await params;
  const sp = await searchParams;
  const { plan } = await requirePlan(planId);
  const gaps = profileGaps(plan);
  const { t, lang } = await i18n(REVIEW, PLAN);
  const back = typeof sp.back === "string" && sp.back.startsWith(`/plans/${planId}`) ? sp.back : sp.new ? `/plans/${planId}/analysis` : undefined;
  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid grid-cols-1 gap-3">
        <span className="lbl">{t("Профиль компании")}</span>
        <h1>{sp.new ? t("Расскажите о компании") : t("Компания и точки A и B")}</h1>
        <p className="prose-w">
          {t("Это всё, что ИИ знает о компании. Он читает профиль перед каждым черновиком и ничего не додумывает: если данных не хватает, он задаёт вопрос вместо того, чтобы выдумать ответ.")}
        </p>
        {sp.need && gaps.length > 0 && (
          <p className="note-warn">
            {t("Чтобы ИИ сделал черновик без догадок, сначала заполните: {list}. Кредиты не списаны.", { list: gaps.map((g) => inPhrase(lang, t(g.label))).join(lang === "ar" ? "، " : ", ") })}
          </p>
        )}
      </header>
      <ProfileForm
        action={saveProfile.bind(null, planId)}
        title={plan.title}
        client={plan.client}
        back={back}
        fields={PROFILE_FIELDS.map((f) => ({ key: f.key, label: t(f.label), help: t(f.help), required: f.required, rows: f.rows, value: profileValue(plan, f.key) }))}
      />
    </div>
  );
}
