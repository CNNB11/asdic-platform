import "server-only";
import { headers } from "next/headers";

/**
 * Отправка писем через сервис транзакционной почты с домена пользователя.
 * Сервис выбирается по ключу в окружении: RESEND_API_KEY (мир), POSTMARK_SERVER_TOKEN (мир) или UNISENDER_GO_API_KEY (Россия).
 * Адрес отправителя MAIL_FROM, например research@ваш-домен.ru; домен нужно подтвердить в кабинете сервиса (SPF, DKIM).
 */

export interface Mail {
  to: string;
  fromName: string;
  subject: string;
  html: string;
  text: string;
  unsubscribeUrl: string;
}

export function mailProvider(): { id: string; name: string } | null {
  if (!process.env.MAIL_FROM) return null;
  if (process.env.RESEND_API_KEY) return { id: "resend", name: "Resend" };
  if (process.env.POSTMARK_SERVER_TOKEN) return { id: "postmark", name: "Postmark" };
  if (process.env.UNISENDER_GO_API_KEY) return { id: "unisender", name: "Unisender Go" };
  return null;
}

export async function sendMail(m: Mail) {
  const p = mailProvider();
  if (!p) throw new Error("Почта не подключена");
  const from = process.env.MAIL_FROM!;
  const unsub = { "List-Unsubscribe": `<${m.unsubscribeUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" };
  const fromName = m.fromName.replace(/[<>"]/g, "").slice(0, 80);
  let res: Response;
  if (p.id === "resend") {
    res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.RESEND_API_KEY}`, "content-type": "application/json" },
      body: JSON.stringify({ from: fromName ? `${fromName} <${from}>` : from, to: [m.to], subject: m.subject, html: m.html, text: m.text, headers: unsub }),
    });
  } else if (p.id === "postmark") {
    res = await fetch("https://api.postmarkapp.com/email", {
      method: "POST",
      headers: { "X-Postmark-Server-Token": process.env.POSTMARK_SERVER_TOKEN!, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        From: fromName ? `${fromName} <${from}>` : from,
        To: m.to,
        Subject: m.subject,
        HtmlBody: m.html,
        TextBody: m.text,
        MessageStream: process.env.POSTMARK_STREAM || "outbound",
        Headers: Object.entries(unsub).map(([Name, Value]) => ({ Name, Value })),
      }),
    });
  } else {
    const base = (process.env.UNISENDER_GO_URL || "https://go1.unisender.ru/ru/transactional/api/v1/").replace(/\/?$/, "/");
    res = await fetch(`${base}email/send.json`, {
      method: "POST",
      headers: { "X-API-KEY": process.env.UNISENDER_GO_API_KEY!, "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({
        message: {
          recipients: [{ email: m.to }],
          subject: m.subject,
          from_email: from,
          from_name: fromName || undefined,
          body: { html: m.html, plaintext: m.text },
          headers: unsub,
          track_links: 0,
          track_read: 0,
          skip_unsubscribe: 1,
        },
      }),
    });
  }
  if (!res.ok) throw new Error(`${p.name}: ${res.status} ${(await res.text()).slice(0, 200)}`);
}

/** Публичный адрес сайта для ссылок в письмах */
export async function appUrl() {
  if (process.env.APP_URL) return process.env.APP_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Письмо из шаблона: {{name}} и {{link}} подставляются; в конце отписка и невидимая отметка «открыл» */
export function renderMail(tpl: { subject: string; body: string }, r: { name: string }, link: string, unsubscribeUrl: string, pixelUrl: string) {
  const name = r.name.trim() || "";
  const greeting = name ? name : "Здравствуйте";
  const text = tpl.body.replace(/\{\{\s*name\s*\}\}/g, greeting).replace(/\{\{\s*link\s*\}\}/g, link);
  const body = (tpl.body.includes("{{link}}") ? text : `${text}\n\n${link}`) + `\n\n—\nЕсли не хотите получать письма об этом опросе: ${unsubscribeUrl}`;
  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;font-size:15px;line-height:1.5;color:#222;max-width:560px">
${esc(tpl.body.includes("{{link}}") ? text : `${text}\n\n${link}`)
  .split(/\n{2,}/)
  .map((p) => `<p>${p.replace(/\n/g, "<br>").replace(esc(link), `<a href="${esc(link)}" style="color:#000">${esc(link)}</a>`)}</p>`)
  .join("\n")}
<p style="font-size:12px;color:#888;margin-top:32px">Если не хотите получать письма об этом опросе, <a href="${esc(unsubscribeUrl)}" style="color:#888">отпишитесь</a>.</p>
<img src="${esc(pixelUrl)}" width="1" height="1" alt="" style="display:block">
</body></html>`;
  return { subject: tpl.subject.replace(/\{\{\s*name\s*\}\}/g, greeting), text: body, html };
}
