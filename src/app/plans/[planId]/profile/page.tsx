import { requirePlan } from "@/lib/access";
import { saveProfile } from "@/app/actions";
import { PROFILE_FIELDS, profileGaps, profileValue } from "@/lib/profile";
import { ProfileForm } from "@/components/ProfileForm";

/** Профиль компании и точки A/B. Каждый запрос к ИИ начинается с них. */
export default async function ProfilePage({ params, searchParams }: PageProps<"/plans/[planId]/profile">) {
  const { planId } = await params;
  const sp = await searchParams;
  const { plan } = await requirePlan(planId);
  const gaps = profileGaps(plan);
  const back = typeof sp.back === "string" && sp.back.startsWith(`/plans/${planId}`) ? sp.back : sp.new ? `/plans/${planId}/analysis` : undefined;
  return (
    <div className="grid max-w-3xl gap-6">
      <div>
        <p className="cap">Профиль компании</p>
        <h1 className="mt-1">{sp.new ? "Расскажите о компании" : "Профиль компании и точки A и B"}</h1>
        <p className="prose-w mt-2">
          Это всё, что ИИ знает о вашей компании. Он читает профиль перед каждым черновиком и ничего не додумывает: если данных не хватает, он задаёт вопрос вместо того, чтобы выдумать ответ.
        </p>
      </div>
      {sp.need && gaps.length > 0 && (
        <p className="card border-amber/60 px-4 py-3 text-head">
          Чтобы ИИ сделал черновик без догадок, сначала заполните: {gaps.map((g) => g.label.toLowerCase()).join(", ")}. Кредиты не списаны.
        </p>
      )}
      <ProfileForm
        action={saveProfile.bind(null, planId)}
        title={plan.title}
        back={back}
        fields={PROFILE_FIELDS.map((f) => ({ key: f.key, label: f.label, help: f.help, required: f.required, rows: f.rows, value: profileValue(plan, f.key) }))}
      />
    </div>
  );
}
