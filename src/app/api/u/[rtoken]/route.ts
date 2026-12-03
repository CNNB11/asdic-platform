import { eq } from "drizzle-orm";
import { db, schema } from "@/db";

export const runtime = "nodejs";

/** Отписка в один клик из почтовой программы (RFC 8058): POST отписывает, GET ведёт на страницу с кнопкой */
export async function POST(_: Request, ctx: RouteContext<"/api/u/[rtoken]">) {
  const { rtoken } = await ctx.params;
  await db.update(schema.surveyRecipients).set({ status: "unsubscribed" }).where(eq(schema.surveyRecipients.token, rtoken));
  return new Response(null, { status: 200 });
}

export async function GET(req: Request, ctx: RouteContext<"/api/u/[rtoken]">) {
  const { rtoken } = await ctx.params;
  return Response.redirect(new URL(`/u/${rtoken}`, req.url), 303);
}
