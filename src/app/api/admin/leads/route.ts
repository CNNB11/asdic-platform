import { desc } from "drizzle-orm";
import { db, schema } from "@/db";
import { currentUser } from "@/lib/auth";

const cell = (v: unknown) => {
  const s = String(v ?? "");
  // Защита от формул при открытии в Excel
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

/** Выгрузка результатов теста в CSV (только админам) */
export async function GET() {
  const u = await currentUser();
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);
  if (!u || !admins.includes(u.email)) return new Response("Not found", { status: 404 });
  const rows = await db.select().from(schema.leads).orderBy(desc(schema.leads.createdAt));
  const head = ["date", "email", "newsletter", "registered", "total", "start", "analysis", "strategy", "design", "interaction", "control"];
  const lines = rows.map((r) => {
    const light = (k: string) => r.result.stages.find((s) => s.key === k)?.light ?? "";
    return [r.createdAt.toISOString(), r.email, r.consentNews ? "yes" : "no", r.userId ? "yes" : "no", r.result.total, r.result.start, light("analysis"), light("strategy"), light("design"), light("interaction"), light("control")].map(cell).join(",");
  });
  const body = "﻿" + [head.join(","), ...lines].join("\r\n");
  return new Response(body, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="asdic-test-leads.csv"' } });
}
