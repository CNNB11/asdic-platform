import "server-only";
import { planClosures, planItems } from "@/lib/data";
import { planProgress } from "@/lib/progress";
import { getMethod, methodForDepth } from "@/method";
import type { schema } from "@/db";

type Plan = typeof schema.plans.$inferSelect;

/** Одно дело в очереди: красное решение ждёт человека или жёлтый черновик ждёт проверки. */
export interface QueueEntry {
  kind: "decide" | "review";
  title: string;
  /** Чьё это дело: компания клиента или название плана */
  who: string;
  href: string;
}

export interface PlanBrief {
  plan: Plan;
  who: string;
  /** Буква текущего этапа: A S D I C */
  letter: string;
  stageKey: string;
  stageTitle: string;
  stageNum: string;
  stagesTotal: number;
  /** Место на пути A→B: пройденные этапы плюс доля текущего, 0..100 */
  percent: number;
  /** Доля уровней текущего этапа, 0..100 */
  stagePercent: number;
  red: number;
  yellow: number;
  /** Сколько дней план не трогали */
  idleDays: number;
}

const LETTERS = "ASDIC";

/**
 * Очередь дел по планам: сначала решения человека, потом черновики на проверку.
 * Берём только открытые этапы: в закрытый этап человек попасть ещё не может.
 */
export async function workQueue(plans: Plan[], limit = 12): Promise<{ queue: QueueEntry[]; briefs: PlanBrief[] }> {
  const decide: QueueEntry[] = [];
  const review: QueueEntry[] = [];
  const briefs: PlanBrief[] = [];
  const now = Date.now();
  for (const plan of plans.slice(0, limit)) {
    const method = methodForDepth(getMethod(plan.methodKey), plan.depth);
    const [items, closures] = await Promise.all([planItems(plan.id), planClosures(plan.id)]);
    const prog = planProgress(method, items, closures);
    const who = plan.client.trim() || plan.title;
    const base = `/plans/${plan.id}`;
    let red = 0;
    let yellow = 0;
    for (const st of prog.stages) {
      for (const sec of st.sections) {
        if (!st.unlocked || st.closure) continue;
        if (sec.section.mode === "red" && !sec.complete) {
          red++;
          decide.push({ kind: "decide", title: sec.section.title, who, href: `${base}/s/${sec.section.key}/new` });
        } else if (sec.unreviewed > 0) {
          yellow++;
          review.push({ kind: "review", title: sec.section.title, who, href: `${base}/${st.stage.key}#${sec.section.key}` });
        }
      }
    }
    const cur = prog.current;
    const idx = Math.max(0, prog.stages.findIndex((s) => s.stage.key === cur.stage.key));
    const curDone = cur.sections.filter((s) => s.complete).length;
    // Последний этап, закрытый человеком, считаем пройденным целиком
    const stageShare = cur.closure ? 1 : cur.sections.length ? curDone / cur.sections.length : 0;
    briefs.push({
      plan,
      who,
      letter: LETTERS[idx] ?? "",
      stageKey: cur.stage.key,
      stageTitle: cur.stage.titleRu ?? cur.stage.title,
      stageNum: cur.stage.num,
      stagesTotal: prog.stages.length,
      percent: Math.round(((idx + stageShare) / prog.stages.length) * 100),
      stagePercent: Math.round(stageShare * 100),
      red,
      yellow,
      idleDays: Math.floor((now - plan.updatedAt.getTime()) / 86400_000),
    });
  }
  return { queue: [...decide, ...review], briefs };
}

export const plural = (n: number, one: string, few: string, many: string) => {
  const m10 = n % 10;
  const m100 = n % 100;
  return m10 === 1 && m100 !== 11 ? one : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? few : many;
};

export interface ClientGroup {
  name: string;
  plans: PlanBrief[];
  red: number;
  yellow: number;
  /** План, который двигали последним: по нему показываем путь */
  lead: PlanBrief;
}

/** Клиент = короткое имя в плане. Планы без имени клиента собираются по названию плана. */
export function groupClients(briefs: PlanBrief[]): ClientGroup[] {
  const map = new Map<string, PlanBrief[]>();
  for (const b of briefs) {
    const key = b.who;
    map.set(key, [...(map.get(key) ?? []), b]);
  }
  return [...map.entries()].map(([name, plans]) => ({
    name,
    plans,
    red: plans.reduce((n, p) => n + p.red, 0),
    yellow: plans.reduce((n, p) => n + p.yellow, 0),
    lead: plans[0],
  }));
}
