import { surveyForRoute, loadRecipients, loadResponses } from "@/lib/surveys/data";
import { contactsCsv, responsesXlsx } from "@/lib/surveys/excel";
import { reportHtml } from "@/lib/surveys/report";
import { htmlToPdf } from "@/lib/export/pdf";
import { coreFonts } from "@/lib/export/html";
import { applyFilters, parseFilters } from "@/lib/surveys/stats";

export const runtime = "nodejs";

/** Выгрузка кабинета анкеты: xlsx (сырые ответы), pdf и html (отчёт с графиками), csv для amoCRM, Битрикс24, HubSpot */
export async function GET(req: Request, ctx: RouteContext<"/api/surveys/[surveyId]/export/[format]">) {
  const { surveyId, format } = await ctx.params;
  const survey = await surveyForRoute(surveyId);
  if (!survey) return new Response("Not found", { status: 404 });
  const url = new URL(req.url);
  const rs = applyFilters(await loadResponses(surveyId), parseFilters(url.searchParams.getAll("f")));
  const date = new Date().toISOString().slice(0, 10);
  const name = (ext: string) => `attachment; filename="survey-${date}.${ext}"; filename*=UTF-8''${encodeURIComponent(`${survey.title.slice(0, 80)} ${date}.${ext}`)}`;
  if (format === "xlsx") {
    const buf = await responsesXlsx(survey.title, survey.questions, rs, survey.scoring, url.searchParams.get("personal") !== "0");
    return new Response(new Uint8Array(buf), { headers: { "content-type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "content-disposition": name("xlsx") } });
  }
  if (format === "amocrm" || format === "bitrix24" || format === "hubspot") {
    return new Response(contactsCsv(survey.questions, rs, survey.scoring, format), { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": name(`${format}.csv`) } });
  }
  const html = reportHtml(survey, rs, await loadRecipients(surveyId), await coreFonts());
  if (format === "html") return new Response(html, { headers: { "content-type": "text/html; charset=utf-8", "content-disposition": name("html") } });
  if (format === "pdf") {
    const buf = await htmlToPdf(html, { left: survey.title.slice(0, 80), right: "", footer: "ASDIC™ · анкета", confidential: false });
    return new Response(new Uint8Array(buf), { headers: { "content-type": "application/pdf", "content-disposition": name("pdf") } });
  }
  return new Response("Unknown format", { status: 400 });
}
