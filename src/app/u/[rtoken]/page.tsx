import type { Metadata } from "next";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { db, schema } from "@/db";

export const metadata: Metadata = { title: "Отписка", robots: { index: false } };

async function unsubscribe(token: string) {
  "use server";
  await db.update(schema.surveyRecipients).set({ status: "unsubscribed" }).where(eq(schema.surveyRecipients.token, token));
  revalidatePath(`/u/${token}`);
}

/** Отписка от писем об анкете: кнопка, а не автоматически по ссылке (ссылки в письмах открывают антиспам-сканеры) */
export default async function Unsubscribe({ params }: PageProps<"/u/[rtoken]">) {
  const { rtoken } = await params;
  const [r] = await db.select().from(schema.surveyRecipients).where(eq(schema.surveyRecipients.token, rtoken));
  return (
    <main className="mx-auto grid max-w-xl gap-4 px-4 py-16">
      <h2>Письма об опросе</h2>
      {!r ? (
        <p>Ссылка устарела. Писем по ней больше не будет.</p>
      ) : r.status === "unsubscribed" ? (
        <p>Готово: больше писем об этом опросе не будет.</p>
      ) : (
        <form action={unsubscribe.bind(null, rtoken)} className="grid gap-4">
          <p>Нажмите кнопку, и мы больше не будем писать вам об этом опросе.</p>
          <button className="btn w-fit">Отписаться</button>
        </form>
      )}
    </main>
  );
}
