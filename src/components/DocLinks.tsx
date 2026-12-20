import { createDocLink, revokeDocLink, sendDocLink } from "@/app/actions";
import { schema } from "@/db";
import { docLetter, linkState, unsignedTitles, LINK_DAYS, type DocLink } from "@/lib/doclinks";
import { docMarks, type DocModel } from "@/lib/export/model";
import { letterHtml, letterMarks, letterText } from "@/lib/mail/letter";
import { PLATFORM_NAME } from "@/lib/platform";
import { CopyLink } from "@/components/survey/CopyLink";
import { CopyText } from "@/components/CopyText";
import { Submit } from "@/components/Submit";
import { TIME_ZONE } from "@/components/ui";
import { i18n } from "@/i18n/server";
import { dateLocale, makeT, type Lang } from "@/i18n/core";
import { DOCS } from "@/i18n/dict/docs";
import { PLAN } from "@/i18n/dict/plan";
import { METHOD } from "@/i18n/dict/method";

type Doc = typeof schema.documents.$inferSelect;

const day = (d: Date, lang: Lang) => d.toLocaleDateString(dateLocale(lang), { day: "numeric", month: "long", timeZone: TIME_ZONE });
const DAYS_LABEL: Record<number, string> = { 7: "7 дней", 30: "30 дней", 90: "90 дней", 0: "Без срока" };
const ERR: Record<string, string> = {
  nomail: "Почта платформы не подключена. Письмо можно открыть в своей почте или скопировать.",
  noemail: "У этой ссылки нет адреса получателя. Создайте ссылку с почтой или отправьте письмо из своей почты.",
  gone: "Ссылка уже не действует: письмо по ней не отправить.",
  send: "Почтовый сервис не принял письмо. Попробуйте ещё раз или отправьте из своей почты.",
};

/**
 * Ссылка клиенту: личная ссылка на версию документа без входа и письмо к ней.
 * Письмо уходит с платформы, если подключена почта; иначе его открывают в своей почте или копируют.
 */
export async function DocLinks({ planId, doc, docTitle, links, docs, base, from, canSend, justMade, sent, err }: { planId: string; doc: Doc; docTitle: string; links: DocLink[]; docs: Doc[]; base: string; from: string; canSend: boolean; justMade?: string; sent?: string; err?: string }) {
  const { t, lang } = await i18n(DOCS, PLAN);
  const tm = makeT(lang, METHOD);
  const model = doc.model as DocModel;
  const waiting = unsignedTitles(model).length;
  const label = (d: Doc | undefined) => (d ? `${d.stageKey === "full" ? t("Стратегия") : tm((d.model as DocModel).stageTitleRu || "") || (d.model as DocModel).stageTitle} · ${t("версия {n}", { n: d.version })}` : t("документ удалён"));
  return (
    <section id="links" className="card card-p scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3>{t("Ссылка клиенту")}</h3>
        <span className="cap">
          {docTitle} · {t("версия {n}", { n: doc.version })}
        </span>
      </div>
      <p className="mut mt-1 max-w-[70ch]">{t("Личная ссылка открывает эту версию в браузере без входа, только для чтения. У каждого получателя своя: видно, кто открыл, и её можно отозвать, не трогая остальных.")}</p>
      {err && <p className="note-err mt-3">{ERR[err] ? t(ERR[err]) : err}</p>}
      {sent && <p className="note-ok mt-3">{t("Письмо отправлено.")}</p>}

      <form action={createDocLink.bind(null, planId)} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
        <input type="hidden" name="doc" value={doc.id} />
        <label className="grid gap-1.5">
          <span className="cap">{t("Кому")}</span>
          <input name="recipient" className="field" maxLength={80} placeholder={t("Имя клиента")} dir="auto" />
        </label>
        <label className="grid gap-1.5">
          <span className="cap">{t("Почта · по желанию")}</span>
          <input name="email" type="email" className="field" maxLength={200} placeholder="name@company.ru" />
        </label>
        <label className="grid gap-1.5">
          <span className="cap">{t("Срок")}</span>
          <select name="days" className="field" defaultValue="30">
            {LINK_DAYS.map((d) => (
              <option key={d} value={d}>
                {t(DAYS_LABEL[d])}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5">
          <span className="cap">{t("Письмо")}</span>
          <select name="kind" className="field" defaultValue={waiting ? "decide" : "ready"}>
            <option value="ready">{t("Документ готов")}</option>
            {waiting > 0 && <option value="decide">{t("Нужно решение клиента: {n}", { n: waiting })}</option>}
          </select>
        </label>
        <div className="sm:col-span-2">
          <Submit className="btn" pending={t("Создаю…")}>
            {t("Создать ссылку")}
          </Submit>
        </div>
      </form>

      {links.length === 0 ? (
        <p className="empty mt-4">{t("Ссылок пока нет. Клиент не видит документ, пока вы не создадите ссылку и не передадите её.")}</p>
      ) : (
        <ul className="dl">
          {links.map((l) => {
            const d = docs.find((x) => x.id === l.documentId);
            const state = linkState(l);
            const url = `${base}/d/${l.token}`;
            const m = d ? (d.model as DocModel) : null;
            const mail = m ? docLetter(l, m, { url, from, marks: letterMarks(docMarks(m).tier, PLATFORM_NAME) }) : null;
            const text = mail ? letterText(mail.letter) : "";
            return (
              <li key={l.id} className={state === "active" ? "" : "is-off"}>
                <div className="dl-h">
                  <b dir="auto">{l.recipient || t("Без имени")}</b>
                  <span className="mut">{label(d)}</span>
                  {l.id === justMade && <span className="chip chip-ok">{t("новая")}</span>}
                  <span className="chip">{state === "revoked" ? t("отозвана") : state === "expired" ? t("срок истёк") : l.expiresAt ? t("до {date}", { date: day(l.expiresAt, lang) }) : t("без срока")}</span>
                  <span className="mut ms-auto text-[14px]">
                    {l.opens > 0 && l.openedAt ? t("открывали: {n}, впервые {date}", { n: l.opens, date: day(l.openedAt, lang) }) : t("ещё не открывали")}
                    {l.sentAt ? ` · ${t("письмо ушло {date}", { date: day(l.sentAt, lang) })}` : ""}
                  </span>
                </div>
                {state === "active" && mail && (
                  <>
                    <CopyLink url={url} />
                    <details className="dl-m" open={l.id === justMade || undefined}>
                      <summary className="link cursor-pointer text-[14.5px]">
                        {t("Письмо клиенту:")} {l.kind === "decide" && waiting ? t("нужно решение") : t("документ готов")}
                      </summary>
                      <div className="dl-mb">
                        <iframe title={t("Письмо клиенту")} sandbox="" srcDoc={letterHtml(mail.letter)} className="mail-frame" />
                        <div className="grid grid-cols-1 content-start gap-2.5">
                          <div className="cap">{t("Тема")}</div>
                          <p className="text-head" dir="auto">
                            {mail.subject}
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {canSend && l.email ? (
                              <form action={sendDocLink.bind(null, planId, l.id)}>
                                <Submit className="btn btn-sm" pending={t("Отправляю…")}>
                                  {l.sentAt ? t("Отправить ещё раз") : t("Отправить на {email}", { email: l.email })}
                                </Submit>
                              </form>
                            ) : null}
                            <a className="btn btn-sm" href={`mailto:${encodeURIComponent(l.email)}?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(text)}`}>
                              {t("Открыть в своей почте")}
                            </a>
                            <CopyText text={`${mail.subject}\n\n${text}`} label={t("Скопировать текст")} />
                          </div>
                          <p className="cap mt-1">
                            {canSend
                              ? l.email
                                ? t("Письмо уйдёт с адреса платформы в том виде, как показано рядом.")
                                : t("Чтобы отправить с платформы, создайте ссылку с почтой получателя.")
                              : t("Почта платформы не подключена, поэтому письмо уходит из вашей почты простым текстом. Рядом вид письма, когда почта подключена.")}
                            {lang !== "ru" ? ` ${t("Письмо клиенту пока на русском языке.")}` : ""}
                          </p>
                        </div>
                      </div>
                    </details>
                  </>
                )}
                {state === "active" && (
                  <form action={revokeDocLink.bind(null, planId, l.id)} className="dl-x">
                    <Submit className="link mut" pending="…">
                      {t("Отозвать ссылку")}
                    </Submit>
                  </form>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
