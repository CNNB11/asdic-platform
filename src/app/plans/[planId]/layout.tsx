import Link from "next/link";
import { requirePlan } from "@/lib/access";
import { planClosures, planItems } from "@/lib/data";
import { planProgress } from "@/lib/progress";
import { TopBar } from "@/components/TopBar";
import { SubNav, type NavSub } from "@/components/SideNav";
import { db, schema } from "@/db";
import { eq } from "drizzle-orm";
import { overdue } from "@/lib/control";
import { hasSection } from "@/method";
import { withChecks } from "@/lib/checks";

export default async function PlanLayout({ children, params }: LayoutProps<"/plans/[planId]">) {
  const { planId } = await params;
  const { user, plan, method } = await requirePlan(planId);
  const items = await planItems(planId);
  const checked = await withChecks(method, items);
  const prog = planProgress(method, checked.items, await planClosures(planId));
  const toReview = checked.items.filter((i) => (i.reviewStatus === "unreviewed" || i.openChecks > 0) && hasSection(method, i.sectionKey)).length;
  const goals = items.filter((i) => i.sectionKey === "goals" && i.reviewStatus === "signed").map((i) => i.id);
  const late = plan.control ? overdue(plan.control, goals, await db.select({ itemId: schema.goalCheckins.itemId, periodDate: schema.goalCheckins.periodDate }).from(schema.goalCheckins).where(eq(schema.goalCheckins.planId, planId))) : null;
  const base = `/plans/${planId}`;
  const LETTERS = "ASDIC";
  // Меню плана: на компьютере оно стоит слева под ASDIC™, на телефоне лентой под шапкой
  const sub: NavSub[] = [
    { href: base, label: "План", exact: true },
    ...prog.stages.map((s, i) => ({
      href: `${base}/${s.stage.key}`,
      label: `${LETTERS[i] ?? s.stage.num} · ${s.stage.titleRu ?? s.stage.title}`,
      sign: s.closure ? ("done" as const) : undefined,
      locked: !s.unlocked,
      // Этап «Контроль» и страница сверок это один адрес: напоминание о факте стоит на нём
      badge: s.stage.key === "control" && late ? "факт" : undefined,
    })),
    { href: `${base}/review`, label: "Проверка", badge: toReview > 0 ? String(toReview) : undefined },
    { href: `${base}/check`, label: "Противоречия" },
    { href: `${base}/sources`, label: "Источники" },
    { href: `${base}/documents`, label: "Документы" },
    { href: `${base}/items`, label: "Все записи" },
    { href: `${base}/profile`, label: "Профиль компании" },
    { href: `${base}/team`, label: "Команда" },
  ];
  const who = plan.client.trim();
  return (
    <>
      <TopBar userName={user.name} sub={sub}>
        <div className="crumbs">
          <Link href="/plans">Планы</Link>
          <span>/</span>
          {who && who !== plan.title && (
            <>
              <span className="truncate">{who}</span>
              <span>/</span>
            </>
          )}
          <b className="truncate">{plan.title}</b>
          <span className="chip hidden xl:inline-flex">
            Этап {LETTERS[prog.stages.findIndex((s) => s.stage.key === prog.current.stage.key)] ?? ""} · {prog.current.stage.titleRu ?? prog.current.stage.title}
          </span>
          <span className="chip hidden xl:inline-flex">{plan.depth === "deep" ? "Глубокая" : "Стандарт"}</span>
        </div>
      </TopBar>
      <SubNav items={sub} />
      <main className="page">
        {late && (
          <Link href={`${base}/control`} className="note-warn mb-6 flex max-w-5xl hover:border-head">
            Контроль: пора внести факт по целям за {new Date(late.date).toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: "UTC" })}
          </Link>
        )}
        {children}
      </main>
    </>
  );
}
