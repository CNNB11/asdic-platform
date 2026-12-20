import { requireSurvey, loadRecipients } from "@/lib/surveys/data";
import { addRecipients, draftInvite, removeRecipient, saveMail, sendBatch } from "@/app/surveys/actions";
import { MailForm, RecipientsForm } from "@/components/survey/Forms";
import { Submit } from "@/components/Submit";
import { CopyLink } from "@/components/survey/CopyLink";
import { appUrl, mailProvider } from "@/lib/surveys/mail";
import { estimate, fmtCredits } from "@/lib/billing/tiers";
import { fmtDate } from "@/components/ui";
import { remindable } from "@/lib/surveys/stats";

const STATUS: Record<string, string> = { new: "не отправлено", sent: "отправлено", opened: "открыл", started: "начал", completed: "ответил", unsubscribed: "отписался", failed: "ошибка" };
const ERR: Record<string, string> = {
  nomail: "Почта не подключена: письма отправлять нечем. Инструкция ниже.",
  notlive: "Сначала запустите анкету кнопкой «Запустить анкету» вверху.",
  notext: "Заполните тему и текст письма.",
};

/** Рассылка: получатели из Excel, письмо от ИИ, отправка, напоминания, статус каждого получателя */
export default async function SendPage({ params, searchParams }: PageProps<"/surveys/[surveyId]/send">) {
  const { surveyId } = await params;
  const sp = await searchParams;
  const { survey } = await requireSurvey(surveyId);
  const recips = await loadRecipients(surveyId);
  const provider = mailProvider();
  const base = await appUrl();
  const fresh = recips.filter((r) => r.status === "new" || r.status === "failed").length;
  const canRemind = remindable(recips);
  const by = (s: string) => recips.filter((r) => r.status === s).length;
  return (
    <div className="grid gap-6">
      {typeof sp.err === "string" && <p className="rounded-lg border border-red/50 bg-red/10 px-3 py-2 text-sm text-head">{ERR[sp.err] ?? sp.err}</p>}
      {sp.sent && (
        <p className="rounded-lg border border-line px-3 py-2 text-sm text-head">
          {sp.kind === "reminder" ? "Напоминаний" : "Писем"} отправлено: {String(sp.sent)}
          {sp.failed !== "0" ? `, с ошибкой: ${String(sp.failed)} (причина в списке ниже)` : ""}.
        </p>
      )}

      <section className="card grid gap-3 p-5">
        <h3>Отправка</h3>
        {provider ? (
          <p className="cap">
            Письма уходят через {provider.name} с адреса {process.env.MAIL_FROM}. Каждый получает личную ссылку: так видно, кто открыл, начал и ответил.
          </p>
        ) : (
          <div className="grid gap-2 text-sm">
            <p className="text-head">Почта ещё не подключена. Пока можно отправлять ссылку в мессенджер:</p>
            <CopyLink url={`${base}/s/${survey.token}`} />
            <details className="mt-2">
              <summary className="cursor-pointer text-head">Как подключить отправку с вашего домена</summary>
              <ol className="mt-2 grid list-decimal gap-1 pl-5">
                <li>Заведите аккаунт в сервисе писем: для России Unisender Go, для остального мира Resend или Postmark.</li>
                <li>В кабинете сервиса добавьте свой домен и внесите у регистратора домена записи SPF и DKIM, которые покажет сервис.</li>
                <li>Скопируйте API-ключ сервиса.</li>
                <li>
                  В настройках сервера (Render → Environment) добавьте ключ: <code>UNISENDER_GO_API_KEY</code>, <code>RESEND_API_KEY</code> или <code>POSTMARK_SERVER_TOKEN</code>, и адрес отправителя <code>MAIL_FROM</code>, например research@ваш-домен.ru.
                </li>
                <li>Сохраните: сервер перезапустится, и здесь появится кнопка «Отправить».</li>
              </ol>
            </details>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <form action={sendBatch.bind(null, surveyId, "invite")}>
            <Submit className="btn btn-primary" pending="Отправляю…">
              Отправить приглашения ({fresh})
            </Submit>
          </form>
          <form action={sendBatch.bind(null, surveyId, "reminder")}>
            <Submit className="btn" pending="Отправляю…">
              Напомнить не ответившим ({canRemind})
            </Submit>
          </form>
        </div>
        <p className="cap">Напоминание уходит не чаще раза в два дня и не больше двух раз; ответившим и отписавшимся не уходит.</p>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="card grid content-start gap-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3>Письмо</h3>
            <form action={draftInvite.bind(null, surveyId)}>
              <Submit className="btn btn-ghost" pending="ИИ пишет…">
                Написать с ИИ · {fmtCredits(estimate("survey_invite"))}
              </Submit>
            </form>
          </div>
          <MailForm key={JSON.stringify(survey.mail ?? {})} action={saveMail.bind(null, surveyId)} mail={survey.mail ?? {}} />
        </section>
        <section className="card grid content-start gap-3 p-5">
          <h3>Получатели</h3>
          <RecipientsForm action={addRecipients.bind(null, surveyId)} />
        </section>
      </div>

      <section className="card grid gap-3 p-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3>Статус получателей · {recips.length}</h3>
          <span className="cap">
            отправлено {recips.filter((r) => r.sentAt).length} · открыли {recips.filter((r) => r.openedAt).length} · начали {by("started")} · ответили {by("completed")} · отписались {by("unsubscribed")}
          </span>
        </div>
        {recips.length === 0 ? (
          <p className="cap">Получателей пока нет.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="cap text-left">
                  <th className="py-1.5 pr-3">Почта</th>
                  <th className="pr-3">Имя</th>
                  <th className="pr-3">Статус</th>
                  <th className="pr-3">Отправлено</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {recips.map((r) => (
                  <tr key={r.id} className="border-t border-line">
                    <td className="py-1.5 pr-3 text-head">{r.email}</td>
                    <td className="pr-3">{[r.name, r.company].filter(Boolean).join(", ")}</td>
                    <td className="pr-3" title={r.error ?? ""}>
                      {STATUS[r.status] ?? r.status}
                      {r.reminders ? ` · напоминаний ${r.reminders}` : ""}
                      {r.error ? <span className="cap block text-red">{r.error.slice(0, 80)}</span> : null}
                    </td>
                    <td className="cap pr-3">{fmtDate(r.sentAt)}</td>
                    <td className="text-right">
                      <form action={removeRecipient.bind(null, surveyId, r.id)}>
                        <button className="cap hover:text-head" aria-label="Убрать">
                          ×
                        </button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
