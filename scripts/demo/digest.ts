/**
 * Кладёт в последнюю собранную полную стратегию демо-плана слой быстрого чтения (DIGEST + выводы этапов).
 * Обычно его пишет ИИ при сборке; для демо он написан вручную, чтобы не тратить кредиты.
 * Запуск после сборки документа: npx tsx scripts/demo/digest.ts
 */
import postgres from "postgres";
import { DIGEST, SUMMARIES, type Lang } from "./zerno";

const sql = postgres(process.env.DATABASE_URL ?? "postgres://asdic:asdic@localhost:5432/asdic");

async function main() {
  for (const lang of ["ru", "en", "ar"] as Lang[]) {
    const planId = `demo${lang}zerno0000`.slice(0, 16);
    const [doc] = await sql`select id, model from documents where plan_id = ${planId} and stage_key = 'full' order by version desc limit 1`;
    if (!doc) continue;
    const stages = Object.entries(SUMMARIES[lang]).map(([key, s]) => ({ key, actionTitle: s.thesis, takeaway: s.takeaway, numbers: s.numbers }));
    const model = { ...(doc.model as object), digest: { ...DIGEST[lang], stages } };
    await sql`update documents set model = ${sql.json(model as never)} where id = ${doc.id}`;
    console.log(lang, doc.id);
    // Обычный остаток кредитов для скриншотов (во время сборки был 0, чтобы не запускать ИИ)
    await sql`update users set credits_plan = 4180 where email = ${`demo-${lang}@example.com`}`;
  }
  await sql.end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
