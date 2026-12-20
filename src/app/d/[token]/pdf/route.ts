import { modelFor, openDocLink } from "@/lib/doclinks";
import type { DocModel } from "@/lib/export/model";
import { renderHtml } from "@/lib/export/html";
import { htmlToPdf } from "@/lib/export/pdf";

export const runtime = "nodejs";

/** PDF того же документа для клиента по личной ссылке. Открытия не считает: их считает страница документа. */
export async function GET(_: Request, ctx: RouteContext<"/d/[token]/pdf">) {
  const { token } = await ctx.params;
  const found = await openDocLink(token, false);
  if (!found || found.state !== "active") return new Response("Ссылка не действует", { status: found ? 410 : 404, headers: { "content-type": "text/plain; charset=utf-8", "x-robots-tag": "noindex, nofollow" } });
  const model: DocModel = modelFor(found.link, found.doc);
  const buf = await htmlToPdf(await renderHtml(model));
  const title = `${model.planTitle} · ${model.kind === "full" ? "Стратегия" : model.stageTitleRu || model.stageTitle}.pdf`;
  return new Response(new Uint8Array(buf), {
    headers: { "content-type": "application/pdf", "content-disposition": `attachment; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(title)}`, "x-robots-tag": "noindex, nofollow", "cache-control": "private, no-store" },
  });
}
