import { eq, sql } from "drizzle-orm";
import { db, schema } from "@/db";

export const runtime = "nodejs";

const GIF = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7", "base64");

/** Невидимая картинка в письме: отмечает «открыл письмо» для воронки */
export async function GET(_: Request, ctx: RouteContext<"/api/s/o/[rtoken]">) {
  const { rtoken } = await ctx.params;
  await db
    .update(schema.surveyRecipients)
    .set({
      openedAt: sql`coalesce(${schema.surveyRecipients.openedAt}, now())`,
      status: sql`case when ${schema.surveyRecipients.status} = 'sent' then 'opened' else ${schema.surveyRecipients.status} end`,
    })
    .where(eq(schema.surveyRecipients.token, rtoken));
  return new Response(new Uint8Array(GIF), { headers: { "content-type": "image/gif", "cache-control": "no-store" } });
}
