import { modelFor, openDocLink } from "@/lib/doclinks";
import { renderHtml } from "@/lib/export/html";

export const runtime = "nodejs";

const gone = (title: string, text: string, status: number) =>
  new Response(
    `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head>
<body style="margin:0;background:#F3F2EF;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;color:#0B0B0C">
<div style="max-width:520px;margin:18vh auto 0;padding:0 24px"><h1 style="font-size:28px;line-height:1.2;font-weight:400;letter-spacing:-.02em;margin:0 0 12px">${title}</h1><p style="font-size:16px;line-height:1.55;color:#4B4B52;margin:0">${text}</p></div>
</body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex, nofollow" } },
  );

/** Документ для клиента по личной ссылке: только чтение, без входа. Поисковикам закрыт. */
export async function GET(_: Request, ctx: RouteContext<"/d/[token]">) {
  const { token } = await ctx.params;
  const found = await openDocLink(token);
  if (!found) return gone("Ссылка не найдена", "Проверьте адрес или попросите новую ссылку у того, кто её прислал.", 404);
  if (found.state !== "active") return gone(found.state === "revoked" ? "Ссылка отозвана" : "Срок ссылки истёк", "Документ по этой ссылке больше не открывается. Попросите новую у того, кто её прислал.", 410);
  const html = await renderHtml(modelFor(found.link, found.doc), undefined, { pdfHref: `/d/${token}/pdf` });
  return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "x-robots-tag": "noindex, nofollow", "cache-control": "private, no-store", "referrer-policy": "no-referrer" } });
}
