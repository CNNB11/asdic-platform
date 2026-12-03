import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { BarChart } from "@/components/survey/BarChart";
import { MIN_SAMPLE, peerSegment, questionStat, type Resp } from "@/lib/surveys/stats";
import { isVisible } from "@/lib/surveys/logic";

export const metadata: Metadata = { title: "Отчёт по вашему сегменту", robots: { index: false } };

/**
 * Отчёт для участника: где он относительно других в своём сегменте. Строится автоматически из тех же ответов
 * и открывается, только когда в сегменте набралось достаточно анкет для анонимности.
 */
export default async function PeerReport({ params }: PageProps<"/s/[token]/report/[rid]">) {
  const { token, rid } = await params;
  const [s] = await db.select().from(schema.surveys).where(eq(schema.surveys.token, token));
  if (!s) notFound();
  const [me] = await db.select().from(schema.surveyResponses).where(and(eq(schema.surveyResponses.id, rid), eq(schema.surveyResponses.surveyId, s.id)));
  if (!me) notFound();
  const all: Resp[] = (await db.select().from(schema.surveyResponses).where(and(eq(schema.surveyResponses.surveyId, s.id), eq(schema.surveyResponses.status, "completed")))) as Resp[];
  const seg = peerSegment(s.questions, me.answers);
  const peers = seg ? all.filter((r) => r.answers[seg.q.id] === seg.v) : all;
  const enough = peers.length >= MIN_SAMPLE;
  const qs = s.questions.filter((q) => (q.type === "single" || q.type === "multi" || q.type === "scale") && !q.personal && q.id !== seg?.q.id && isVisible(q, me.answers, s.questions));
  return (
    <main className="mx-auto grid max-w-3xl gap-6 px-4 py-10">
      <div>
        <p className="cap">{s.title}</p>
        <h1 className="mt-2">Вы относительно других</h1>
        <p className="mt-2">
          {seg ? (
            <>
              Сравнение с участниками сегмента «{seg.label}»: {peers.length} анкет.
            </>
          ) : (
            <>Сравнение со всеми участниками: {peers.length} анкет.</>
          )}{" "}
          Чужие ответы показаны только в обобщённом виде.
        </p>
      </div>
      {!enough ? (
        <div className="card p-6">
          <p className="text-head">Отчёт откроется, когда в вашем сегменте наберётся {MIN_SAMPLE} анкет.</p>
          <p className="cap mt-2">Сейчас {peers.length}. Сохраните эту страницу: ссылка не изменится.</p>
        </div>
      ) : (
        qs.map((q) => {
          const st = questionStat(q, s.questions, [{ key: "peers", label: "Ваш сегмент", rs: peers }]);
          if (!st.answered) return null;
          const v = me.answers[q.id];
          const mine = Array.isArray(v) ? v.map(String) : v == null ? [] : [String(v)];
          return (
            <section key={q.id} className="card grid gap-3 p-5">
              <h3>{q.text}</h3>
              <BarChart bars={st.bars} base={st.base} series={["Ваш сегмент"]} mine={mine} />
            </section>
          );
        })
      )}
    </main>
  );
}
