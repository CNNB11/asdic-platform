import ExcelJS from "exceljs";
import type { SurveyQuestion } from "@/db/schema";
import { OTHER, otherKey } from "./logic";

/**
 * Загрузка ответов из выгрузки другого сервиса (Яндекс Формы, Google Формы, любая таблица «строка = участник»).
 * Колонки сопоставляются с вопросами по тексту вопроса, ответы — с вариантами по тексту варианта.
 * Личные данные (имя, почта, телефон, компания) не переносятся никогда: они остаются у того, кто их собирал.
 */

export interface ImportedResponse {
  extId: string;
  answers: Record<string, unknown>;
  startedAt: Date | null;
  completedAt: Date | null;
}

export interface ImportResult {
  responses: ImportedResponse[];
  /** Вопросы анкеты, для которых нашлась колонка */
  matched: string[];
  /** Заголовки колонок, которые не удалось сопоставить (кроме служебных и личных) */
  unmatchedColumns: string[];
  /** Личные колонки, которые сознательно пропущены */
  skippedPersonal: string[];
  /** Ответы, которые не совпали ни с одним вариантом: «вопрос: значение» */
  unmatchedValues: string[];
}

const norm = (s: string) =>
  s
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[«»"“”„]/g, "")
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[\s.?!:;,]+$/g, "")
    .trim();

const EMPTY = new Set(["", "-", "—"]);
const isEmpty = (v: string) => EMPTY.has(v.trim());

const META_ID = /^(id|№|номер|response id)$/i;
const META_START = /время начала|started|start time/i;
const META_END = /время отправки|отметка времени|timestamp|submitted|completed/i;
const META_SKIP = /^(время заполнения|source|utm_.*|ip|user ?agent)$/i;
const OTHER_COL = /^другое: уточните$|^other: specify$/i;

/** «01.12.2026 14:57:54» (Яндекс, время московское) или ISO */
export function parseWhen(s: string): Date | null {
  const t = s.trim();
  const m = t.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})(?:[ ,T]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (m) {
    const [, d, mo, y, h = "0", mi = "0", se = "0"] = m;
    const iso = `${y}-${mo.padStart(2, "0")}-${d.padStart(2, "0")}T${h.padStart(2, "0")}:${mi}:${se.padStart(2, "0")}+03:00`;
    const dt = new Date(iso);
    return isNaN(+dt) ? null : dt;
  }
  const dt = new Date(t);
  return t && !isNaN(+dt) ? dt : null;
}

/** CSV с кавычками и переносами строк внутри ячеек */
export function parseCsv(text: string): string[][] {
  const src = text.replace(/^﻿/, "");
  const first = src.split(/\r?\n/, 1)[0] ?? "";
  const sep = (first.match(/;/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? ";" : (first.match(/\t/g)?.length ?? 0) > (first.match(/,/g)?.length ?? 0) ? "\t" : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"' && src[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (c === '"') q = false;
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === sep) {
      row.push(cell);
      cell = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && src[i + 1] === "\n") i++;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else cell += c;
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows.filter((r) => r.some((c) => c.trim()));
}

function cellText(v: unknown): string {
  if (v == null) return "";
  if (v instanceof Date) return v.toISOString();
  if (typeof v === "object") {
    const o = v as { text?: unknown; result?: unknown; hyperlink?: string; richText?: { text: string }[] };
    if (o.richText) return o.richText.map((r) => r.text).join("");
    return String(o.text ?? o.result ?? o.hyperlink ?? "").replace(/^mailto:/, "");
  }
  return String(v);
}

export async function readTable(name: string, buf: Buffer): Promise<string[][]> {
  if (/\.xlsx$/i.test(name)) {
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(buf as unknown as ArrayBuffer);
    const sh = wb.worksheets[0];
    const rows: string[][] = [];
    const width = sh?.columnCount ?? 0;
    sh?.eachRow({ includeEmpty: false }, (row) => {
      const vals: string[] = [];
      for (let i = 1; i <= width; i++) vals.push(cellText(row.getCell(i).value));
      rows.push(vals);
    });
    return rows;
  }
  return parseCsv(buf.toString("utf8"));
}

/** Колонка ↔ вопрос: точное совпадение текста, иначе одно начинается с другого (длинные согласия) */
function findQuestion(header: string, qs: SurveyQuestion[], used: Set<string>) {
  const h = norm(header);
  if (!h) return undefined;
  const free = qs.filter((q) => q.type !== "info" && !used.has(q.id));
  return free.find((q) => norm(q.text) === h) ?? free.find((q) => h.length > 40 && (norm(q.text).startsWith(h.slice(0, 60)) || h.startsWith(norm(q.text).slice(0, 60))));
}

function matchOption(q: SurveyQuestion, value: string) {
  const v = norm(value);
  return q.options?.find((o) => norm(o.label) === v);
}

/** Несколько вариантов в одной ячейке: Яндекс пишет их через перенос строки, Google — через запятую */
function matchMulti(q: SurveyQuestion, value: string): { ids: string[]; rest: string[] } {
  const parts = value.split(/\r?\n|;\s*/).map((p) => p.trim()).filter(Boolean);
  const ids: string[] = [];
  const rest: string[] = [];
  for (const p of parts) {
    const o = matchOption(q, p);
    if (o) ids.push(o.id);
    else rest.push(p);
  }
  // Части, разрезанные запятыми внутри подписи: ищем подписи вариантов как подстроки
  if (rest.length) {
    let left = norm(rest.join(", "));
    for (const o of [...(q.options ?? [])].sort((a, b) => b.label.length - a.label.length)) {
      const l = norm(o.label);
      if (left.includes(l)) {
        if (!ids.includes(o.id)) ids.push(o.id);
        left = left.replace(l, "");
      }
    }
    const tail = left.replace(/^[\s,;]+|[\s,;]+$/g, "").replace(/,\s*,/g, ",");
    return { ids, rest: tail && !/^[\s,;]*$/.test(tail) ? [tail] : [] };
  }
  return { ids, rest };
}

export function importResponses(rows: string[][], qs: SurveyQuestion[]): ImportResult {
  const res: ImportResult = { responses: [], matched: [], unmatchedColumns: [], skippedPersonal: [], unmatchedValues: [] };
  if (rows.length < 2) return res;
  const head = rows[0];
  type Col = { kind: "id" | "start" | "end" | "skip" } | { kind: "q"; q: SurveyQuestion } | { kind: "other"; q: SurveyQuestion };
  const cols: Col[] = [];
  const used = new Set<string>();
  let lastQ: SurveyQuestion | undefined;
  head.forEach((h) => {
    const t = h.trim();
    if (META_ID.test(t)) return cols.push({ kind: "id" });
    if (META_START.test(t)) return cols.push({ kind: "start" });
    if (META_END.test(t)) return cols.push({ kind: "end" });
    if (META_SKIP.test(t)) return cols.push({ kind: "skip" });
    if (OTHER_COL.test(t)) {
      if (lastQ && !lastQ.personal) return cols.push({ kind: "other", q: lastQ });
      return cols.push({ kind: "skip" });
    }
    const q = findQuestion(t, qs, used);
    if (!q) {
      if (t) res.unmatchedColumns.push(t.length > 80 ? `${t.slice(0, 80)}…` : t);
      return cols.push({ kind: "skip" });
    }
    used.add(q.id);
    lastQ = q;
    if (q.personal) {
      res.skippedPersonal.push(q.text);
      return cols.push({ kind: "skip" });
    }
    res.matched.push(q.id);
    cols.push({ kind: "q", q });
  });

  const bad = new Set<string>();
  rows.slice(1).forEach((r, ri) => {
    const a: Record<string, unknown> = {};
    let extId = "";
    let startedAt: Date | null = null;
    let completedAt: Date | null = null;
    cols.forEach((c, i) => {
      const raw = (r[i] ?? "").trim();
      if (isEmpty(raw)) return;
      if (c.kind === "id") extId = extId || raw;
      else if (c.kind === "start") startedAt = parseWhen(raw);
      else if (c.kind === "end") completedAt = parseWhen(raw);
      else if (c.kind === "other") a[otherKey(c.q.id)] = raw.slice(0, 500);
      else if (c.kind === "q") {
        const q = c.q;
        if (q.type === "single") {
          const o = matchOption(q, raw);
          if (o) a[q.id] = o.id;
          else if (q.other && /^другое$|^other$/i.test(raw)) a[q.id] = OTHER;
          else if (q.other) {
            a[q.id] = OTHER;
            a[otherKey(q.id)] = raw.slice(0, 500);
          } else bad.add(`${q.text}: ${raw}`);
        } else if (q.type === "multi") {
          const { ids, rest } = matchMulti(q, raw);
          const isOther = rest.some((x) => /^другое$|^other$/i.test(x));
          const free = rest.filter((x) => !/^другое$|^other$/i.test(x));
          if (q.other && (isOther || free.length)) {
            ids.push(OTHER);
            if (free.length && a[otherKey(q.id)] == null) a[otherKey(q.id)] = free.join("; ").slice(0, 500);
          } else free.forEach((x) => bad.add(`${q.text}: ${x}`));
          if (ids.length) a[q.id] = ids;
        } else if (q.type === "consent") a[q.id] = /^(да|yes|true|1|согласен|согласна)$/i.test(raw);
        else if (q.type === "number" || q.type === "scale") {
          const n = Number(raw.replace(",", "."));
          if (isFinite(n)) a[q.id] = n;
        } else a[q.id] = raw.slice(0, 4000);
      }
    });
    if (!Object.keys(a).length) return;
    res.responses.push({ extId: extId || `row${ri + 2}`, answers: a, startedAt, completedAt: completedAt ?? startedAt });
  });
  res.unmatchedValues = [...bad].slice(0, 30);
  return res;
}
