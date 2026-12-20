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

type Doc = typeof schema.documents.$inferSelect;

const day = (d: Date) => d.toLocaleDateString("ru-RU", { day: "numeric", month: "long", timeZone: TIME_ZONE });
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
export function DocLinks({ planId, doc, docTitle, links, docs, base, from, canSend, justMade, sent, err }: { planId: string; doc: Doc; docTitle: string; links: DocLink[]; docs: Doc[]; base: string; from: string; canSend: boolean; justMade?: string; sent?: string; err?: string }) {
  const model = doc.model as DocModel;
  const waiting = unsignedTitles(model).length;
  const label = (d: Doc | undefined) => (d ? `${d.stageKey === "full" ? "Стратегия" : (d.model as DocModel).stageTitleRu || (d.model as DocModel).stageTitle} · версия ${d.version}` : "документ удалён");
  return (
    <section id="links" className="card card-p scroll-mt-24">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3>Ссылка клиенту</h3>
        <span className="cap">
          {docTitle} · версия {doc.version}
        </span>
      </div>
      <p className="mut mt-1 max-w-[70ch]">Личная ссылка открывает эту версию в браузере без входа, только для чтения. У каждого получателя своя: видно, кто открыл, и её можно отозвать, не трогая остальных.</p>
      {err && <p className="note-err mt-3">{ERR[err] ?? err}</p>}
      {sent && <p className="note-ok mt-3">Письмо отправлено.</p>}

      <form action={createDocLink.bind(null, planId)} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:items-end">
        <input type="hidden" name="doc" value={doc.id} />
        <label className="grid gap-1.5">
          <span className="cap">Кому</span>
          <input name="recipient" className="field" maxLength={80} placeholder="Имя клиента" />
        </label>
        <label className="grid gap-1.5">
          <span className="cap">Почта · по желанию</span>
          <input name="email" type="email" className="field" maxLength={200} placeholder="name@company.ru" />
        </label>
        <label className="grid gap-1.5">
          <span className="cap">Срок</span>
          <select name="days" className="field" defaultValue="30">
            {LINK_DAYS.map((d) => (
              <option key={d} value={d}>
                {DAYS_LABEL[d]}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1.5">
          <span className="cap">Письмо</span>
          <select name="kind" className="field" defaultValue={waiting ? "decide" : "ready"}>
            <option value="ready">Документ готов</option>
            {waiting > 0 && <option value="decide">Нужно решение клиента: {waiting}</option>}
          </select>
        </label>
        <div className="sm:col-span-2">
          <Submit className="btn" pending="Создаю…">
            Создать ссылку
          </Submit>
        </div>
      </form>

      {links.length === 0 ? (
        <p className="empty mt-4">Ссылок пока нет. Клиент не видит документ, пока вы не создадите ссылку и не передадите её.</p>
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
                  <b>{l.recipient || "Без имени"}</b>
                  <span className="mut">{label(d)}</span>
                  {l.id === justMade && <span className="chip chip-ok">новая</span>}
                  <span className="chip">{state === "revoked" ? "отозвана" : state === "expired" ? "срок истёк" : l.expiresAt ? `до ${day(l.expiresAt)}` : "без срока"}</span>
                  <span className="mut ml-auto text-[14px]">
                    {l.opens > 0 && l.openedAt ? `открывали: ${l.opens}, впервые ${day(l.openedAt)}` : "ещё не открывали"}
                    {l.sentAt ? ` · письмо ушло ${day(l.sentAt)}` : ""}
                  </span>
                </div>
                {state === "active" && mail && (
                  <>
                    <CopyLink url={url} />
                    <details className="dl-m" open={l.id === justMade || undefined}>
                      <summary className="link cursor-pointer text-[14.5px]">Письмо клиенту: {l.kind === "decide" && waiting ? "нужно решение" : "документ готов"}</summary>
                      <div className="dl-mb">
                        <iframe title="Письмо клиенту" sandbox="" srcDoc={letterHtml(mail.letter)} className="mail-frame" />
                        <div className="grid grid-cols-1 content-start gap-2.5">
                          <div className="cap">Тема</div>
                          <p className="text-head">{mail.subject}</p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {canSend && l.email ? (
                              <form action={sendDocLink.bind(null, planId, l.id)}>
                                <Submit className="btn btn-sm" pending="Отправляю…">
                                  {l.sentAt ? "Отправить ещё раз" : `Отправить на ${l.email}`}
                                </Submit>
                              </form>
                            ) : null}
                            <a className="btn btn-sm" href={`mailto:${encodeURIComponent(l.email)}?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(text)}`}>
                              Открыть в своей почте
                            </a>
                            <CopyText text={`${mail.subject}\n\n${text}`} label="Скопировать текст" />
                          </div>
                          <p className="cap mt-1">
                            {canSend
                              ? l.email
                                ? "Письмо уйдёт с адреса платформы в том виде, как показано слева."
                                : "Чтобы отправить с платформы, создайте ссылку с почтой получателя."
                              : "Почта платформы не подключена, поэтому письмо уходит из вашей почты простым текстом. Слева вид письма, когда почта подключена."}
                          </p>
                        </div>
                      </div>
                    </details>
                  </>
                )}
                {state === "active" && (
                  <form action={revokeDocLink.bind(null, planId, l.id)} className="dl-x">
                    <Submit className="link mut" pending="…">
                      Отозвать ссылку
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
