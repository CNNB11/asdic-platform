/**
 * Одно письмо для всех случаев: приглашение в анкету, готовый документ, просьба о решении.
 * Вёрстка таблицами и встроенными стилями: так письмо одинаково выглядит в Gmail, Outlook, Яндекс Почте и Apple Mail.
 * Вид повторяет бланк документа: светлая бумага, чёрный текст, одна чёрная кнопка, цвет только у знака решения.
 */

export interface Letter {
  /** Кто пишет: имя консультанта или компании. Стоит над заголовком, как шапка бланка */
  from: string;
  heading: string;
  /** Абзацы письма. Ссылки внутри текста становятся нажимаемыми */
  paragraphs: string[];
  /** Короткий список под текстом, например решения, которые ждут клиента */
  list?: string[];
  /** Красный квадрат у списка: это то, что решает человек */
  listDecide?: boolean;
  button?: { label: string; url: string };
  /** Мелкая строка под кнопкой: срок ссылки, для кого она */
  note?: string;
  /** Строка знаков по тарифу: «Сделано в …», «По методу ASDIC™» или пусто */
  marks?: string;
  unsubscribeUrl?: string;
  /** Невидимая отметка «открыл» */
  pixelUrl?: string;
}

const INK = "#0B0B0C";
const TEXT = "#2A2A2E";
const MUTED = "#6B6B72";
const LINE = "#DEDCD7";
const PAPER = "#F3F2EF";
const SANS = "'Space Grotesk','Helvetica Neue',Helvetica,Arial,sans-serif";
const MONO = "'JetBrains Mono',ui-monospace,Menlo,Consolas,monospace";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Текст абзаца: переносы строк и ссылки https */
const rich = (s: string) =>
  esc(s)
    .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)])/g, `<a href="$1" style="color:${INK};text-decoration:underline">$1</a>`)
    .replace(/\n/g, "<br>");

export function letterHtml(l: Letter): string {
  const cap = `font-family:${MONO};font-size:11px;line-height:1.4;letter-spacing:.1em;text-transform:uppercase;color:${MUTED}`;
  const p = `margin:0 0 14px;font-family:${SANS};font-size:15.5px;line-height:1.55;color:${TEXT}`;
  const list = (l.list ?? []).filter(Boolean);
  const mark = l.listDecide
    ? `<span style="display:inline-block;width:9px;height:9px;background:#D3232F;border-radius:2px"></span>`
    : `<span style="display:inline-block;width:7px;height:7px;background:${INK};border-radius:50%"></span>`;
  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><title>${esc(l.heading)}</title></head>
<body style="margin:0;padding:0;background:${PAPER}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${PAPER}"><tr><td align="center" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border:1px solid ${LINE};border-radius:12px"><tr><td style="padding:30px 34px 28px">
${l.from ? `<div style="${cap};padding-bottom:14px;border-bottom:1px solid ${LINE}">${esc(l.from)}</div>` : ""}
<h1 style="margin:22px 0 16px;font-family:${SANS};font-size:25px;line-height:1.2;font-weight:400;letter-spacing:-.02em;color:${INK}">${esc(l.heading)}</h1>
${l.paragraphs
  .filter((x) => x.trim())
  .map((x) => `<p style="${p}">${rich(x)}</p>`)
  .join("\n")}
${
  list.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 14px;border-top:1px solid ${LINE}">${list
        .map((x) => `<tr><td width="20" valign="top" style="padding:11px 0 10px;border-bottom:1px solid ${LINE};line-height:1.5">${mark}</td><td style="padding:9px 0 10px;border-bottom:1px solid ${LINE};font-family:${SANS};font-size:15px;line-height:1.45;color:${INK}">${esc(x)}</td></tr>`)
        .join("")}</table>`
    : ""
}
${
  l.button
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:22px 0 14px"><tr><td style="background:${INK};border-radius:10px"><a href="${esc(l.button.url)}" style="display:inline-block;padding:13px 22px;font-family:${SANS};font-size:15px;line-height:1.2;color:#FFFFFF;text-decoration:none">${esc(l.button.label)}&nbsp;&nbsp;&#9656;</a></td></tr></table>
<p style="margin:0 0 6px;font-family:${SANS};font-size:12.5px;line-height:1.5;color:${MUTED}">Если кнопка не открывается, скопируйте адрес: <a href="${esc(l.button.url)}" style="color:${MUTED};word-break:break-all">${esc(l.button.url)}</a></p>`
    : ""
}
${l.note ? `<p style="margin:14px 0 0;padding-top:14px;border-top:1px solid ${LINE};font-family:${SANS};font-size:13px;line-height:1.5;color:${MUTED}">${rich(l.note)}</p>` : ""}
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px"><tr><td style="padding:14px 6px 0;${cap}">
${l.marks ? esc(l.marks) : ""}${l.marks && l.unsubscribeUrl ? " · " : ""}${l.unsubscribeUrl ? `<a href="${esc(l.unsubscribeUrl)}" style="color:${MUTED}">Отписаться</a>` : ""}
</td></tr></table>
${l.pixelUrl ? `<img src="${esc(l.pixelUrl)}" width="1" height="1" alt="" style="display:block">` : ""}
</td></tr></table>
</body></html>`;
}

/** То же письмо простым текстом: для почтовых программ без HTML и для кнопки «Открыть в почте» */
export function letterText(l: Letter): string {
  const out = [...l.paragraphs.filter((x) => x.trim())];
  const list = (l.list ?? []).filter(Boolean);
  if (list.length) out.push(list.map((x) => `- ${x}`).join("\n"));
  if (l.button) out.push(`${l.button.label}: ${l.button.url}`);
  if (l.note) out.push(l.note);
  if (l.from) out.push(l.from);
  if (l.unsubscribeUrl) out.push(`Отписаться: ${l.unsubscribeUrl}`);
  return out.join("\n\n");
}

/** Строка знаков письма по тарифу отправителя. Правило то же, что у документа */
export function letterMarks(tier: "free" | "paid" | "agency", platform: string): string {
  return tier === "agency" ? "" : tier === "paid" ? "По методу ASDIC™" : `Сделано в ${platform} · по методу ASDIC™`;
}
