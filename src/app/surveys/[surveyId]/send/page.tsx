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
import { i18n } from "@/i18n/server";
import { SURVEYS } from "@/i18n/dict/surveys";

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
  const { t, lang } = await i18n(SURVEYS);
  const credits = (n: number) => (lang === "ru" ? fmtCredits(n) : t("{n} кр.", { n }));
  const recips = await loadRecipients(surveyId);
  const provider = mailProvider();
  const base = await appUrl();
  const fresh = recips.filter((r) => r.status === "new" || r.status === "failed").length;
  const canRemind = remindable(recips);
  const by = (s: string) => recips.filter((r) => r.status === s).length;
  // Так письмо увидит получатель: тот же шаблон, что уходит при отправке, с примером имени и ссылки
  const mail = survey.mail ?? {};
  const preview = mail.subject && mail.body ? renderMail({ subject: mail.subject, body: mail.body }, { name: recips[0]?.name || t("Мария") }, `${base}/s/${survey.token}`, "#", "", { fromName: mail.fromName, marks: letterMarks(isPaidUser(user) ? "paid" : "free", PLATFORM_NAME) }) : null;
  return (
    <div className="grid grid-cols-1 gap-6">
      {typeof sp.err === "string" && <p className="note-err">{ERR[sp.err] ? t(ERR[sp.err]) : sp.err}</p>}
      {sp.sent && (
        <p className="note-ok">
          {sp.kind === "reminder" ? t("Напоминаний отправлено: {n}", { n: String(sp.sent) }) : t("Писем отправлено: {n}", { n: String(sp.sent) })}
          {sp.failed !== "0" ? t(", с ошибкой: {n} (причина в списке ниже)", { n: String(sp.failed) }) : ""}.
        </p>
      )}

      <section className="card card-p grid grid-cols-1 gap-4">
        <h3>{t("Отправка")}</h3>
        {provider ? (
          <p className="prose-w text-[14.5px]">
            {t("Письма уходят через {provider} с адреса {from}. Каждый получает личную ссылку: так видно, кто открыл, начал и ответил.", { provider: provider.name, from: process.env.MAIL_FROM ?? "" })}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2 text-[14.5px]">
            <p className="text-head">{t("Почта ещё не подключена. Пока можно отправлять ссылку в мессенджер:")}</p>
            <CopyLink url={`${base}/s/${survey.token}`} />
            <details className="mt-2">
              <summary className="cursor-pointer text-head">{t("Как подключить отправку с вашего домена")}</summary>
              <ol className="mt-2 grid list-decimal grid-cols-1 gap-1 ps-5">
                <li>{t("Заведите аккаунт в сервисе писем: для России Unisender Go, для остального мира Resend или Postmark.")}</li>
                <li>{t("В кабинете сервиса добавьте свой домен и внесите у регистратора домена записи SPF и DKIM, которые покажет сервис.")}</li>
                <li>{t("Скопируйте API-ключ сервиса.")}</li>
                <li>
                  {t("В настройках сервера (Render → Environment) добавьте ключ:")} <code>UNISENDER_GO_API_KEY</code>, <code>RESEND_API_KEY</code> {t("или")} <code>POSTMARK_SERVER_TOKEN</code>, {t("и адрес отправителя")} <code>MAIL_FROM</code>, {t("например research@ваш-домен.ru.")}
                </li>
                <li>{t("Сохраните: сервер перезапустится, и здесь появится кнопка «Отправить».")}</li>
              </ol>
            </details>
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          <form action={sendBatch.bind(null, surveyId, "invite")}>
            <Submit className="btn btn-primary" pending={t("Отправляю…")}>
              {t("Отправить приглашения: {n}", { n: fresh })}
            </Submit>
          </form>
          <form action={sendBatch.bind(null, surveyId, "reminder")}>
            <Submit className="btn" pending={t("Отправляю…")}>
              {t("Напомнить не ответившим: {n}", { n: canRemind })}
            </Submit>
          </form>
        </div>
        <p className="text-[13.5px]">{t("Напоминание уходит не чаще раза в два дня и не больше двух раз. Ответившим и отписавшимся оно не уходит.")}</p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="card card-p grid grid-cols-1 content-start gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3>{t("Письмо")}</h3>
            <form action={draftInvite.bind(null, surveyId)}>
              <Submit className="btn btn-sm" pending={t("ИИ пишет…")}>
                {t("Написать с ИИ")} · {credits(estimate("survey_invite"))}
              </Submit>
            </form>
          </div>
          <MailForm key={JSON.stringify(survey.mail ?? {})} action={saveMail.bind(null, surveyId)} mail={survey.mail ?? {}} />
        </section>
        <div className="grid grid-cols-1 content-start gap-6">
          <section className="card card-p grid grid-cols-1 content-start gap-3">
            <h3>{t("Получатели")}</h3>
            <RecipientsForm action={addRecipients.bind(null, surveyId)} />
          </section>
          <section className="card card-p grid grid-cols-1 content-start gap-3">
            <div>
              <h3>{t("Так письмо увидит получатель")}</h3>
              <p className="mut mt-1 text-[14px]">{t("Показано сохранённое приглашение с примером имени. Кнопка ведёт на личную ссылку получателя.")}</p>
            </div>
            {preview ? <iframe title={t("Письмо получателю")} sandbox="" srcDoc={preview.html} className="mail-frame" /> : <p className="empty">{t("Заполните тему и текст и нажмите «Сохранить письмо»: здесь появится письмо таким, каким оно придёт.")}</p>}
          </section>
        </div>
      </div>

      <section className="card card-p grid grid-cols-1 gap-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3>
            {t("Получатели")} <span className="dim num">{recips.length}</span>
          </h3>
          <span className="num text-[14px]">
            {t("отправлено {a} · открыли {b} · начали {c} · ответили {d} · отписались {e}", { a: recips.filter((r) => r.sentAt).length, b: recips.filter((r) => r.openedAt).length, c: by("started"), d: by("completed"), e: by("unsubscribed") })}
          </span>
        </div>
        {recips.length === 0 ? (
          <p className="dim text-[14.5px]">{t("Получателей пока нет. Добавьте их файлом или списком выше.")}</p>
        ) : (
          <div className="tb-wrap">
            <table className="tb tb-stack">
              <thead>
                <tr>
                  <th>{t("Почта")}</th>
                  <th>{t("Имя")}</th>
                  <th>{t("Состояние")}</th>
                  <th className="n">{t("Отправлено")}</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {recips.map((r) => (
                  <tr key={r.id}>
                    <td className="text-head">
                      <bdi>{r.email}</bdi>
                    </td>
                    <td dir="auto">{[r.name, r.company].filter(Boolean).join(", ")}</td>
                    <td title={r.error ?? ""}>
                      {r.status === "completed" ? <span className="chip chip-ok">{t(STATUS[r.status])}</span> : STATUS[r.status] ? t(STATUS[r.status]) : r.status}
                      {r.reminders ? t(" · напоминаний {n}", { n: r.reminders }) : ""}
                      {r.error ? <span className="field-err mt-1">{r.error.slice(0, 80)}</span> : null}
                    </td>
                    <td className="n mut" data-l={t("Отправлено")}>{r.sentAt ? fmtDate(r.sentAt, lang) : t("ещё нет")}</td>
                    <td className="n end">
                      <form action={removeRecipient.bind(null, surveyId, r.id)}>
                        <button className="btn btn-ghost btn-sm">{t("Убрать")}</button>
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
