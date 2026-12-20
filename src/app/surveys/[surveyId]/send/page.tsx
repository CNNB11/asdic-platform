import { requireSurvey, loadRecipients } from "@/lib/surveys/data";
import { addRecipients, draftInvite, removeRecipient, saveMail, sendBatch } from "@/app/surveys/actions";
import { MailForm, RecipientsForm } from "@/components/survey/Forms";
import { Submit } from "@/components/Submit";
import { CopyLink } from "@/components/survey/CopyLink";
import { appUrl, mailProvider, renderMail } from "@/lib/surveys/mail";
import { letterMarks } from "@/lib/mail/letter";
import { isPaidUser } from "@/lib/billing/credits";
import { PLATFORM_NAME } from "@/lib/platform";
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
  const { user, survey } = await requireSurvey(surveyId);
  const recips = await loadRecipients(surveyId);
  const provider = mailProvider();
  const base = await appUrl();
  const fresh = recips.filter((r) => r.status === "new" || r.status === "failed").length;
  const canRemind = remindable(recips);
  const by = (s: string) => recips.filter((r) => r.status === s).length;
  // Так письмо увидит получатель: тот же шаблон, что уходит при отправке, с примером имени и ссылки
  const mail = survey.mail ?? {};
  const preview = mail.subject && mail.body ? renderMail({ subject: mail.subject, body: mail.body }, { name: recips[0]?.name || "Мария" }, `${base}/s/${survey.token}`, "#", "", { fromName: mail.fromName, marks: letterMarks(isPaidUser(user) ? "paid" : "free", PLATFORM_NAME) }) : null;
  return (
    <div className="grid grid-cols-1 gap-6">
      {typeof sp.err === "string" && <p className="note-err">{ERR[sp.err] ?? sp.err}</p>}
      {sp.sent && (
        <p className="note-ok">
          {sp.kind === "reminder" ? "Напоминаний" : "Писем"} отправлено: {String(sp.sent)}
          {sp.failed !== "0" ? `, с ошибкой: ${String(sp.failed)} (причина в списке ниже)` : ""}.
        </p>
      )}

      <section className="card card-p grid grid-cols-1 gap-4">
        <h3>Отправка</h3>
        {provider ? (
          <p className="prose-w text-[14.5px]">
            Письма уходят через {provider.name} с адреса {process.env.MAIL_FROM}. Каждый получает личную ссылку: так видно, кто открыл, начал и ответил.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 text-[14.5px]">
            <p className="text-head">Почта ещё не подключена. Пока можно отправлять ссылку в мессенджер:</p>
            <CopyLink url={`${base}/s/${survey.token}`} />
            <details className="mt-2">
              <summary className="cursor-pointer text-head">Как подключить отправку с вашего домена</summary>
              <ol className="mt-2 grid list-decimal grid-cols-1 gap-1 pl-5">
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
              Отправить приглашения: {fresh}
            </Submit>
          </form>
          <form action={sendBatch.bind(null, surveyId, "reminder")}>
            <Submit className="btn" pending="Отправляю…">
              Напомнить не ответившим: {canRemind}
            </Submit>
          </form>
        </div>
        <p className="text-[13.5px]">Напоминание уходит не чаще раза в два дня и не больше двух раз. Ответившим и отписавшимся оно не уходит.</p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card card-p grid grid-cols-1 content-start gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3>Письмо</h3>
            <form action={draftInvite.bind(null, surveyId)}>
              <Submit className="btn btn-sm" pending="ИИ пишет…">
                Написать с ИИ · {fmtCredits(estimate("survey_invite"))}
              </Submit>
            </form>
          </div>
          <MailForm key={JSON.stringify(survey.mail ?? {})} action={saveMail.bind(null, surveyId)} mail={survey.mail ?? {}} />
        </section>
        <div className="grid grid-cols-1 content-start gap-6">
          <section className="card card-p grid grid-cols-1 content-start gap-3">
            <h3>Получатели</h3>
            <RecipientsForm action={addRecipients.bind(null, surveyId)} />
          </section>
          <section className="card card-p grid grid-cols-1 content-start gap-3">
            <div>
              <h3>Так письмо увидит получатель</h3>
              <p className="mut mt-1 text-[14px]">Показано сохранённое приглашение с примером имени. Кнопка ведёт на личную ссылку получателя.</p>
            </div>
            {preview ? <iframe title="Письмо получателю" sandbox="" srcDoc={preview.html} className="mail-frame" /> : <p className="empty">Заполните тему и текст и нажмите «Сохранить письмо»: здесь появится письмо таким, каким оно придёт.</p>}
          </section>
        </div>
      </div>

      <section className="card card-p grid grid-cols-1 gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3>
            Получатели <span className="dim num">{recips.length}</span>
          </h3>
          <span className="num text-[14px]">
            отправлено {recips.filter((r) => r.sentAt).length} · открыли {recips.filter((r) => r.openedAt).length} · начали {by("started")} · ответили {by("completed")} · отписались {by("unsubscribed")}
          </span>
        </div>
        {recips.length === 0 ? (
          <p className="dim text-[14.5px]">Получателей пока нет. Добавьте их файлом или списком выше.</p>
        ) : (
          <div className="tb-wrap">
            <table className="tb tb-stack">
              <thead>
                <tr>
                  <th>Почта</th>
                  <th>Имя</th>
                  <th>Состояние</th>
                  <th className="n">Отправлено</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {recips.map((r) => (
                  <tr key={r.id}>
                    <td className="text-head">{r.email}</td>
                    <td>{[r.name, r.company].filter(Boolean).join(", ")}</td>
                    <td title={r.error ?? ""}>
                      {r.status === "completed" ? <span className="chip chip-ok">{STATUS[r.status]}</span> : (STATUS[r.status] ?? r.status)}
                      {r.reminders ? ` · напоминаний ${r.reminders}` : ""}
                      {r.error ? <span className="field-err mt-1">{r.error.slice(0, 80)}</span> : null}
                    </td>
                    <td className="n mut" data-l="Отправлено">{r.sentAt ? fmtDate(r.sentAt) : "ещё нет"}</td>
                    <td className="n end">
                      <form action={removeRecipient.bind(null, surveyId, r.id)}>
                        <button className="btn btn-ghost btn-sm">Убрать</button>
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
