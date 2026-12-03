import "server-only";
import ExcelJS from "exceljs";
import type { SurveyQuestion, SurveyScoring } from "@/db/schema";
import { HEAT_LABEL, answerText, isVisible } from "./logic";
import { contacts, type Resp } from "./stats";

const CONTACT_STATUS: Record<string, string> = { new: "Новый", in_work: "В работе", done: "Готово", skip: "Не звонить" };

/** Сырые ответы в Excel: лист «Ответы» (по строке на участника) и лист «Вопросы» */
export async function responsesXlsx(title: string, qs: SurveyQuestion[], rs: Resp[], scoring: SurveyScoring | null | undefined, withPersonal: boolean) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "ASDIC";
  const sh = wb.addWorksheet("Ответы", { views: [{ state: "frozen", ySplit: 1 }] });
  const cols = qs.filter((q) => q.type !== "info" && (withPersonal || !q.personal));
  const heat = new Map(contacts(qs, rs, scoring).map((c) => [c.id, c]));
  sh.columns = [
    { header: "№", key: "n", width: 6 },
    { header: "Статус", key: "status", width: 12 },
    { header: "Дата", key: "at", width: 18 },
    { header: "Горячесть", key: "heat", width: 12 },
    { header: "Баллы", key: "points", width: 8 },
    { header: "Почему", key: "why", width: 40 },
    ...(withPersonal ? [{ header: "Контакт", key: "cstatus", width: 12 }, { header: "Заметка", key: "note", width: 30 }] : []),
    ...cols.map((q) => ({ header: q.text, key: q.id, width: Math.min(50, Math.max(14, q.text.length / 2)) })),
  ];
  sh.getRow(1).font = { bold: true };
  sh.getRow(1).alignment = { wrapText: true, vertical: "top" };
  rs.forEach((r, i) => {
    const c = heat.get(r.id)!;
    const row: Record<string, unknown> = {
      n: i + 1,
      status: r.status === "completed" ? "Закончил" : "Не закончил",
      at: r.completedAt ?? r.startedAt,
      heat: HEAT_LABEL[c.heat],
      points: c.points,
      why: c.reasons.map((x) => `${x.text} (+${x.points})`).join("; "),
      cstatus: CONTACT_STATUS[r.contactStatus] ?? r.contactStatus,
      note: r.note,
    };
    for (const q of cols) row[q.id] = isVisible(q, r.answers, qs) ? answerText(q, r.answers) : "";
    sh.addRow(row);
  });
  const qsh = wb.addWorksheet("Вопросы");
  qsh.columns = [
    { header: "id", key: "id", width: 14 },
    { header: "Блок", key: "block", width: 24 },
    { header: "Вопрос", key: "text", width: 60 },
    { header: "Тип", key: "type", width: 12 },
    { header: "Уровень ASDIC", key: "level", width: 18 },
  ];
  qsh.getRow(1).font = { bold: true };
  qs.forEach((q) => qsh.addRow({ id: q.id, block: q.block ?? "", text: q.text, type: q.type, level: q.level ?? "" }));
  sh.headerFooter.oddHeader = title;
  return Buffer.from(await wb.xlsx.writeBuffer());
}

/**
 * Тёплые и горячие контакты в CSV для импорта в CRM. Заголовки подобраны так, чтобы amoCRM, Битрикс24 и HubSpot
 * сами сопоставили колонки при импорте (имя, почта, телефон, компания, примечание).
 */
export function contactsCsv(qs: SurveyQuestion[], rs: Resp[], scoring: SurveyScoring | null | undefined, crm: "amocrm" | "bitrix24" | "hubspot") {
  const list = contacts(qs, rs, scoring).filter((c) => c.heat !== "cold" || c.callReady).filter((c) => c.email || c.phone);
  const H: Record<typeof crm, string[]> = {
    amocrm: ["Имя", "Компания", "Рабочий email", "Рабочий телефон", "Примечание", "Теги"],
    bitrix24: ["Имя", "Название компании", "Рабочий e-mail", "Рабочий телефон", "Комментарий", "Источник"],
    hubspot: ["First Name", "Company Name", "Email", "Phone Number", "Notes", "Lead Status"],
  };
  const q = (s: string) => `"${s.replace(/"/g, '""')}"`;
  const rows = list.map((c) => {
    const note = `${HEAT_LABEL[c.heat]} (${c.points} б.): ${c.reasons.map((r) => r.text).join("; ")}${c.note ? `. ${c.note}` : ""}`;
    const tag = crm === "hubspot" ? (c.heat === "hot" ? "OPEN_DEAL" : "NEW") : `Анкета, ${HEAT_LABEL[c.heat].toLowerCase()}`;
    return [c.name, c.company, c.email, c.phone, note, tag].map(q).join(",");
  });
  return "﻿" + [H[crm].map(q).join(","), ...rows].join("\r\n");
}

export interface ImportedRecipient {
  email: string;
  name: string;
  company: string;
}

const EMAIL = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]+$/;

/** Список получателей из Excel или CSV: ищет колонки почты, имени и компании по заголовкам, иначе по содержимому */
export async function importRecipients(file: File): Promise<ImportedRecipient[]> {
  const buf = Buffer.from(await file.arrayBuffer());
  let rows: string[][] = [];
  if (/\.xlsx$/i.test(file.name)) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    const sh = wb.worksheets[0];
    sh?.eachRow((row) => {
      const vals = (row.values as unknown[]).slice(1).map((v) => {
        if (v && typeof v === "object") {
          const o = v as { text?: string; hyperlink?: string; result?: unknown };
          return String(o.text ?? o.result ?? o.hyperlink ?? "").replace(/^mailto:/, "");
        }
        return v == null ? "" : String(v);
      });
      rows.push(vals);
    });
  } else {
    const text = buf.toString("utf8").replace(/^﻿/, "");
    const sep = (text.split("\n")[0].match(/;/g)?.length ?? 0) > (text.split("\n")[0].match(/,/g)?.length ?? 0) ? ";" : ",";
    rows = text.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split(sep).map((c) => c.replace(/^"|"$/g, "").trim()));
  }
  return parseRows(rows);
}

export function parseRows(rows: string[][]): ImportedRecipient[] {
  if (!rows.length) return [];
  const head = rows[0].map((h) => h.toLowerCase());
  const find = (re: RegExp) => head.findIndex((h) => re.test(h));
  let ei = find(/mail|почт/);
  const ni = find(/имя|фио|name|контакт/);
  const ci = find(/компан|организ|предприят|company/);
  let start = 1;
  if (ei < 0) {
    // Без заголовков: колонка, где чаще всего почта
    const counts = rows[0].map((_, i) => rows.filter((r) => EMAIL.test(r[i] ?? "")).length);
    ei = counts.indexOf(Math.max(...counts));
    start = EMAIL.test(rows[0][ei] ?? "") ? 0 : 1;
  }
  const seen = new Set<string>();
  const out: ImportedRecipient[] = [];
  for (const r of rows.slice(start)) {
    const email = (r[ei] ?? "").trim().toLowerCase();
    if (!EMAIL.test(email) || seen.has(email)) continue;
    seen.add(email);
    out.push({ email, name: ni >= 0 && ni !== ei ? (r[ni] ?? "").trim().slice(0, 120) : "", company: ci >= 0 ? (r[ci] ?? "").trim().slice(0, 160) : "" });
  }
  return out.slice(0, 5000);
}

/** Список, вставленный текстом: по строке на человека, «почта; имя; компания» в любом порядке */
export function parsePasted(text: string): ImportedRecipient[] {
  const rows = text
    .split(/\r?\n/)
    .map((l) => l.split(/[;,\t]/).map((c) => c.trim()))
    .filter((r) => r.some((c) => EMAIL.test(c)));
  const seen = new Set<string>();
  return rows
    .map((r) => {
      const email = r.find((c) => EMAIL.test(c))!.toLowerCase();
      const rest = r.filter((c) => c && !EMAIL.test(c));
      return { email, name: (rest[0] ?? "").slice(0, 120), company: (rest[1] ?? "").slice(0, 160) };
    })
    .filter((x) => (seen.has(x.email) ? false : (seen.add(x.email), true)))
    .slice(0, 5000);
}
