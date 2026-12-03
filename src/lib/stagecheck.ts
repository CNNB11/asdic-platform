import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import type { Stage } from "@/method";
import { consistencyKey, type ConsistencyResult } from "@/lib/ai/ops";

type Item = typeof schema.items.$inferSelect;
type Op = typeof schema.aiOps.$inferSelect;

export interface StageCheck {
  /** Этапу нужна проверка фактов перед итогом */
  required: boolean;
  op: Op | null;
  result: ConsistencyResult | null;
  /** none — не проводилась, stale — записи менялись после проверки, open — есть нерешённые вопросы, ok — можно закрывать */
  state: "none" | "running" | "failed" | "stale" | "open" | "ok";
  open: number;
  /** Нерешённые красные вопросы (серьёзные): их решает и подписывает человек */
  redOpen: number;
  /** Записи, изменённые после проверки */
  changed: number;
}

export async function stageCheck(planId: string, stage: Stage, allItems: Item[]): Promise<StageCheck> {
  const keys = new Set(stage.sections.map((s) => s.key));
  const items = allItems.filter((i) => keys.has(i.sectionKey));
  const [op] = await db
    .select()
    .from(schema.aiOps)
    .where(and(eq(schema.aiOps.planId, planId), eq(schema.aiOps.kind, "consistency"), eq(schema.aiOps.sectionKey, consistencyKey(stage.key))))
    .orderBy(desc(schema.aiOps.createdAt))
    .limit(1);
  const base = { required: !!stage.factCheck, op: op ?? null, result: null, open: 0, redOpen: 0, changed: 0 };
  if (!op) return { ...base, state: "none" };
  if (op.status === "running") return { ...base, state: "running" };
  if (op.status === "failed") return { ...base, state: "failed" };
  const r = op.result as ConsistencyResult;
  const snap = r.snapshot ?? {};
  const changed = items.filter((i) => snap[i.id] !== i.updatedAt.toISOString()).length;
  const open = r.conflicts.filter((c) => c.status === "open");
  const redOpen = open.filter((c) => c.severity === "high").length;
  const state = changed > 0 ? "stale" : open.length ? "open" : "ok";
  return { ...base, result: r, open: open.length, redOpen, changed, state };
}

export const STAGE_CHECK_TEXT: Record<StageCheck["state"], string> = {
  none: "Проверка фактов и противоречий ещё не проводилась.",
  running: "Проверка идёт.",
  failed: "Последняя проверка не удалась. Запустите её снова.",
  stale: "Записи менялись после проверки: проверьте этап ещё раз.",
  open: "Есть нерешённые вопросы проверки.",
  ok: "Проверка пройдена: все вопросы решены.",
};
