/**
 * Демо-план «Зерно» на трёх языках в ЛОКАЛЬНОЙ базе: для скриншотов главной и примера документа.
 * Запуск: DATABASE_URL=… npx tsx scripts/demo/seed.ts
 * Создаёт трёх вымышленных пользователей demo-ru|en|ar@example.com (пароль demo-zerno-2027) и по одному плану.
 * ИИ не вызывается: всё, что обычно пишет ИИ, написано в zerno.ts вручную.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import postgres from "postgres";
import bcrypt from "bcryptjs";
import { nanoid } from "nanoid";
import { deriveValues } from "../../src/lib/goalMath";
import { ASDIC } from "../../src/method/asdic";
import { BRAND, CHECKINS, CONFLICT, CONTROL, ITEMS, PERSON, PLAN, PROFILE, SOURCES, SUMMARIES, TEAM, type Lang, type V } from "./zerno";

const sql = postgres(process.env.DATABASE_URL ?? "postgres://asdic:asdic@localhost:5432/asdic");
const id = () => nanoid(16);
const LANGS: Lang[] = ["ru", "en", "ar"];
const PASSWORD = "demo-zerno-2027";

function val(v: V, lang: Lang): unknown {
  if (v && typeof v === "object") return (v as Record<Lang, unknown>)[lang];
  return v;
}

async function seed(lang: Lang) {
  const email = `demo-${lang}@example.com`;
  const old = await sql`select id from users where email = ${email}`;
  for (const u of old) {
    await sql`delete from plans where owner_id = ${u.id}`;
    await sql`delete from credit_ledger where user_id = ${u.id}`;
    await sql`delete from users where id = ${u.id}`;
  }
  const userId = id();
  const name = PERSON[lang];
  await sql`insert into users (id, email, name, password_hash, tier, credits_plan, credits_extra) values (${userId}, ${email}, ${name}, ${bcrypt.hashSync(PASSWORD, 10)}, 'consultant', 0, 0)`;
  // Кредиты 0 на время сборки документа: слой ИИ не запускается. После сборки digest.ts ставит обычный остаток

  const planId = `demo${lang}zerno0000`.slice(0, 16);
  await sql`delete from plans where id = ${planId}`;
  const created = new Date("2026-08-01T09:00:00Z");
  await sql`insert into plans ${sql({
    id: planId,
    owner_id: userId,
    method_key: ASDIC.key,
    method_version: ASDIC.version,
    title: PLAN.title[lang],
    client: PLAN.client[lang],
    company: PLAN.company[lang],
    point_a: PLAN.pointA[lang],
    point_b: PLAN.pointB[lang],
    language: lang,
    depth: "deep",
    brand: sql.json(BRAND[lang] as never),
    control: sql.json({ ...CONTROL, enabledBy: name } as never),
    team: sql.json(TEAM[lang] as never),
    profile: sql.json(PROFILE[lang] as never),
    created_at: created,
    updated_at: new Date("2026-12-01T09:00:00Z"),
  })}`;

  const ids: Record<string, string> = {};
  const rows: { sectionKey: string; values: Record<string, unknown>; reviewStatus: string }[] = [];
  let t = created.getTime();
  for (const it of ITEMS) {
    const values: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(it.values)) {
      const x = val(v, lang);
      if (x !== "" && x !== undefined) values[k] = typeof x === "number" ? String(x) : x;
    }
    const derived = deriveValues(it.sec, values, rows, lang);
    rows.push({ sectionKey: it.sec, values: derived, reviewStatus: it.status });
    const iid = id();
    ids[it.key] = iid;
    t += 3600_000 * 7;
    const at = new Date(t);
    await sql`insert into items ${sql({
      id: iid,
      plan_id: planId,
      section_key: it.sec,
      values: sql.json(derived as never),
      origin: it.origin ?? "manual",
      review_status: it.status,
      reviewed_by: it.status === "unreviewed" ? null : name,
      reviewed_at: it.status === "unreviewed" ? null : at,
      decision: it.options
        ? sql.json({ options: it.options.map((o) => ({ title: o.title[lang], values: {}, pros: o.pros[lang], cons: o.cons[lang], risks: o.risks[lang] })), chosenIndex: 0, methodVersion: ASDIC.version, confirmedBy: lang === "ru" ? "Илья Гарипов" : lang === "en" ? "Daniel Reyes" : "فيصل القحطاني" } as never)
        : null,
      links: sql.json([] as never),
      dismissed: sql.json((it.sec === "maturity" ? { assumption: { reason: lang === "ru" ? "Самооценка команды на стратегической сессии" : lang === "en" ? "Team self-assessment at the strategy session" : "تقييم ذاتي للفريق في جلسة الاستراتيجية", by: name, at: "2026-09-10T10:00:00Z" } } : {}) as never),
      created_by: userId,
      updated_by: userId,
      created_at: at,
      updated_at: at,
    })}`;
  }

  for (const c of CHECKINS) {
    await sql`insert into goal_checkins ${sql({ id: id(), plan_id: planId, item_id: ids[c.goal], period_date: c.date, value: c.value[lang], note: "", created_by: userId })}`;
  }

  for (const [stageKey, data] of Object.entries(SUMMARIES[lang])) {
    await sql`insert into stage_summaries ${sql({ id: id(), plan_id: planId, stage_key: stageKey, data: sql.json(data as never), origin: "manual", status: "signed", signed_by: name, signed_at: new Date("2026-11-25T10:00:00Z"), updated_by: userId })}`;
  }
  for (const [i, st] of ["analysis", "strategy", "design", "interaction"].entries()) {
    await sql`insert into stage_closures ${sql({ id: id(), plan_id: planId, stage_key: st, closed_by: name, note: "", created_at: new Date(Date.UTC(2026, 8 + i, 15)) })}`;
  }

  // Источники и цитаты: записи Анализа опираются на них (не больше 4 записей на источник)
  const srcIds: string[] = [];
  for (const s of SOURCES[lang]) {
    const sid = id();
    srcIds.push(sid);
    await sql`insert into sources ${sql({ id: sid, plan_id: planId, kind: s.url ? "url" : "note", title: s.title, url: s.url ?? null, text: s.summary, summary: s.summary, status: "ready", added_by: userId })}`;
  }
  const CITE: Record<string, number> = { c1: 0, n2: 0, s1: 0, k1: 1, k2: 1, n1: 1, c2: 2, b2: 2, s2: 2, s3: 2, m1: 3, b1: 3, m2: 4, m3: 4 };
  for (const [key, n] of Object.entries(CITE)) {
    const it = ITEMS.find((i) => i.key === key)!;
    const field = ASDIC.stages[0].sections.find((s) => s.key === it.sec)!.fields.find((f) => f.evidence === "recommended")!.key;
    const src = SOURCES[lang][n];
    await sql`insert into citations ${sql({ id: id(), item_id: ids[key], field_key: field, source_id: srcIds[n], quote: src.summary.split(/[.;؛]/)[0], verified: true, page_status: src.url ? "found" : null, page_checked_at: src.url ? new Date("2026-11-20T10:00:00Z") : null })}`;
  }

  // Бренд-борд, свёрстанный вручную (scripts/demo/board.cjs), как принятый визуал уровня «Визуальные концепции»
  const fileKey = `demo-board-${lang}.webp`;
  await sql`delete from files where key = ${fileKey}`;
  await sql`insert into files (key, data) values (${fileKey}, ${readFileSync(path.join(__dirname, `board-${lang}.webp`))})`;
  const PAL = [["#7A3E1D", "#C9A27E", "#F3E9D8", "#2A1A12"], ["#B5543A", "#E8C9A0", "#FAF4EA", "#3B2F2A"], ["#C2410C", "#F5E6D3", "#FFFFFF", "#1C1917"]];
  const palName = { ru: ["Бренд", "Тренд 2027", "Против конкурентов"], en: ["Brand", "Trend 2027", "Against competitors"], ar: ["العلامة", "اتجاه 2027", "مقابل المنافسين"] }[lang];
  await sql`insert into visuals ${sql({
    id: id(), plan_id: planId, item_id: ids.vis, storage_key: fileKey, mime: "image/webp", prompt: "demo", aspect: "4:5", provider: "demo", model: "demo", cost_usd: "0",
    notes: String(ITEMS.find((i) => i.key === "vis")!.values.idea && (ITEMS.find((i) => i.key === "vis")!.values.idea as Record<Lang, string>)[lang]),
    meta: sql.json({ palettes: PAL.map((c, i) => ({ name: palName[i], kind: (["brand", "trend", "counter"] as const)[i], recommended: i === 0, why: "", colors: c.map((hex) => ({ hex, role: "" })) })), fonts: [{ family: "Lora", role: "head", why: "" }, { family: "Golos Text", role: "body", why: "" }] } as never),
    verdict: "accepted", verdict_by: name, created_by: userId,
  })}`;

  // Проверка противоречий по всему плану: один открытый вопрос (для экрана) и один решённый
  const k = CONFLICT[lang];
  const items = await sql`select id, updated_at from items where plan_id = ${planId}`;
  const second = lang === "ru"
    ? { title: "Доля онлайн: 30% в цели и в сегменте", why: "Значения совпали после правки." }
    : lang === "en"
      ? { title: "Online share: 30% in the goal and in the segment", why: "Values match after the edit." }
      : { title: "الحصة الإلكترونية: 30% في الهدف وفي الشريحة", why: "القيم متطابقة بعد التعديل." };
  const result = {
    summary: k.summary,
    checked: items.length,
    conflicts: [
      {
        id: "c1",
        title: k.title,
        why: k.why,
        severity: "high",
        kind: "contradiction",
        a: { itemId: ids.cpt0, field: "what", value: String(val(ITEMS.find((i) => i.key === "cpt0")!.values.what, lang)) },
        b: { itemId: ids.launch, field: "date", value: "2027-03-01" },
        fix: { itemId: ids.cpt0, field: "what", proposed: k.proposed, rationale: k.rationale },
        status: "open",
      },
      {
        id: "c2",
        title: second.title,
        why: second.why,
        severity: "low",
        kind: "contradiction",
        a: { itemId: ids.goal3, field: "current", value: "30" },
        b: { itemId: ids.c2, field: "share", value: "30%" },
        status: "fixed",
      },
    ],
  };
  await sql`insert into ai_ops ${sql({ id: id(), plan_id: planId, kind: "consistency", section_key: "consistency", guidance: "", scope: "plan", status: "ready", result: sql.json(result as never), model: "demo", created_by: userId })}`;

  return { userId, planId, email };
}

async function main() {
  const out: Record<string, unknown> = {};
  for (const l of LANGS) out[l] = await seed(l);
  console.log(JSON.stringify(out, null, 2));
  await sql.end();
}
main().catch((e) => {
  console.error(e);
  process.exit(1);
});
