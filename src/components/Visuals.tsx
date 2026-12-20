import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { editVisual, generateVisual, setVisualVerdict } from "@/app/actions";
import { imageProvider } from "@/lib/images/provider";
import { PendingNote, Submit } from "@/components/Submit";
import { fmtDate } from "@/components/ui";
import { PaletteChoice } from "@/components/PaletteChoice";
import { Cost } from "@/components/Cost";
import { i18n } from "@/i18n/server";
import { VISUAL } from "@/i18n/dict/visual";

const VERDICT_LABEL: Record<string, string> = {
  new: "Ждёт решения",
  accepted: "Принято",
  base: "Основа для дизайнера",
  rejected: "Отклонено",
};

const RATIO: Record<string, string> = { "1:1": "1 / 1", "4:5": "4 / 5", "9:16": "9 / 16", "16:9": "16 / 9" };

/** Галерея изображений концепции: генерация по промпту и решение человека по каждой картинке */
export async function Visuals({
  planId,
  item,
  made,
  failed,
  edited,
  error,
}: {
  planId: string;
  item: typeof schema.items.$inferSelect;
  made?: string;
  failed?: string;
  edited?: boolean;
  error?: string;
}) {
  const rows = await db.select().from(schema.visuals).where(eq(schema.visuals.itemId, item.id)).orderBy(desc(schema.visuals.createdAt));
  let provider: { label: string; mock?: boolean; selfLogged?: boolean } | null = null;
  let providerError = "";
  try {
    provider = await imageProvider();
  } catch (e) {
    providerError = (e as Error).message;
  }
  const aspect = String(item.values.aspect || "1:1");
  const board = item.values.kind === "moodboard" || item.values.kind === "concept";
  const brandItems = board
    ? await db.select({ values: schema.items.values }).from(schema.items).where(and(eq(schema.items.planId, planId), eq(schema.items.sectionKey, "brand")))
    : [];
  const taken = new Set(brandItems.map((b) => String(b.values.name ?? "").trim().toLowerCase()));
  const spent = rows.reduce((n, r) => n + Number(r.costUsd), 0);
  const { t, lang } = await i18n(VISUAL);

  return (
    <section id="visuals" className="card card-p grid grid-cols-1 gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <span className="lbl">{board ? t("Бренд-борды") : t("Макеты")}</span>
        <span className="cap">
          {provider ? t("Генерирует: {who}", { who: t(provider.label) }) : providerError}
          {spent > 0 ? t(" · потрачено ≈ ${usd}", { usd: spent.toFixed(2) }) : ""}
        </span>
      </div>
      {provider?.mock && <p className="cap">{t("Включена тестовая заглушка (IMAGE_PROVIDER=mock): картинки не настоящие.")}</p>}
      {provider?.selfLogged && (
        <p className="cap">
          {board
            ? t("Claude верстает бренд-борд кодом: знак, его версии и размеры, палитра, шрифт, применение и принципы. Опирается на утверждённые записи плана.")
            : t("Claude верстает макет кодом с настоящим текстом в цветах и шрифте бренда. Опирается на утверждённые записи плана.")}
        </p>
      )}
      {made && (
        <p className="note-ok">
          {failed ? t("Готово: {made}, не получилось: {failed}.", { made, failed }) : t("Готово: {made}.", { made })}
        </p>
      )}
      {edited && <p className="note-ok">{t("Правка готова: новая версия сверху, прежняя сохранена ниже.")}</p>}
      {error && <p className="note-err">{t(error)}</p>}

      {provider && (
        <form action={generateVisual.bind(null, planId, item.id)} className="flex flex-wrap items-end gap-3">
          <label className="grid grid-cols-1 gap-1">
            <span className="cap">{t("Вариантов")}</span>
            <select name="count" defaultValue="1" className="field w-24">
              {[1, 2, 3, 4].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
          {!board && (
          <label className="grid grid-cols-1 gap-1">
            <span className="cap">{t("Формат")}</span>
            <select name="aspect" defaultValue={aspect} className="field w-32">
              {Object.keys(RATIO).map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
          )}
          <div>
            <Submit pending={board ? t("Claude верстает бренд-борд…") : t("Claude верстает макет…")}>{rows.length ? t("Сделать ещё") : board ? t("Сверстать бренд-борд") : t("Сверстать макет")}</Submit>
            <PendingNote text={board ? t("Бренд-борд занимает 1–3 минуты. Не закрывайте страницу.") : t("Макет занимает до минуты. Не закрывайте страницу.")} />
          </div>
          <div className="basis-full">
            <Cost kind="image" note="Один вариант стоит" />
          </div>
        </form>
      )}

      {rows.length === 0 ? (
        <div className="empty">{t("Вариантов пока нет. Проверьте бриф выше: его можно поправить кнопкой «Править».")}</div>
      ) : (
        <ul className={`grid grid-cols-1 gap-6 ${board ? "" : "sm:grid-cols-2"}`}>
          {rows.map((v) => (
            <li key={v.id} className={`grid grid-cols-1 content-start gap-3 ${v.verdict === "rejected" ? "opacity-50" : ""}`}>
              {v.mime === "text/html" ? (
                <iframe
                  src={`/api/plans/${planId}/visuals/${v.id}`}
                  title={t("Бренд-борд от {date}", { date: fmtDate(v.createdAt, lang) })}
                  sandbox=""
                  loading="lazy"
                  className="h-[720px] w-full rounded-[12px] border border-line bg-white"
                />
              ) : (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={`/api/plans/${planId}/visuals/${v.id}`}
                  alt={t("Вариант концепции от {date}", { date: fmtDate(v.createdAt, lang) })}
                  className="w-full rounded-[12px] border border-line object-cover"
                  style={{ aspectRatio: RATIO[v.aspect] ?? "1 / 1" }}
                />
              )}
              {v.notes && (
                <p className="text-[14.5px] text-text" dir="auto">
                  {v.notes}
                </p>
              )}
              {v.meta && <PaletteChoice planId={planId} meta={v.meta} taken={taken} t={t} />}
              {board && v.mime === "text/html" && !v.meta && (
                <p className="cap">{t("Карточки выбора палитры и шрифта появляются у бордов, сверстанных после обновления. Нажмите «Сделать ещё», чтобы получить их.")}</p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex flex-wrap gap-2">
                  <span className={`chip ${v.verdict === "accepted" || v.verdict === "base" ? "chip-ok" : ""}`}>
                    {t(VERDICT_LABEL[v.verdict] ?? v.verdict)}
                    {v.verdictBy ? ` · ${v.verdictBy}` : ""}
                  </span>
                  {v.parentId && <span className="chip">{t("Версия после правки")}</span>}
                </span>
                <span className="cap">
                  {v.model} · {fmtDate(v.createdAt, lang)}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {v.verdict !== "accepted" && (
                  <form action={setVisualVerdict.bind(null, planId, v.id, "accepted")}>
                    <button className="btn btn-sm">{t("Принять")}</button>
                  </form>
                )}
                {v.verdict !== "base" && (
                  <form action={setVisualVerdict.bind(null, planId, v.id, "base")}>
                    <button className="btn btn-sm">{t("Взять как основу")}</button>
                  </form>
                )}
                {v.verdict !== "rejected" && (
                  <form action={setVisualVerdict.bind(null, planId, v.id, "rejected")}>
                    <button className="btn btn-ghost btn-sm">{t("Отклонить")}</button>
                  </form>
                )}
                {(v.mime === "text/html" || v.mime === "image/svg+xml") && (
                  <a href={`/api/plans/${planId}/visuals/${v.id}?format=png`} className="btn btn-ghost btn-sm">
                    PNG
                  </a>
                )}
                <a href={`/api/plans/${planId}/visuals/${v.id}?download=1`} className="btn btn-ghost btn-sm">
                  {v.mime === "text/html" ? "HTML" : v.mime === "image/svg+xml" ? "SVG" : t("Скачать")}
                </a>
                {v.mime === "text/html" && (
                  <a href={`/api/plans/${planId}/visuals/${v.id}`} target="_blank" rel="noopener" className="btn btn-ghost btn-sm">
                    {t("Открыть целиком")}
                  </a>
                )}
              </div>
              {(v.mime === "text/html" || v.mime === "image/svg+xml") && provider?.selfLogged && (
                <form action={editVisual.bind(null, planId, v.id)} className="grid grid-cols-1 gap-2 border-t border-line pt-3">
                  <label className="grid grid-cols-1 gap-1">
                    <span className="cap">{t("Точечная правка: Claude поменяет только это, остальное останется как есть")}</span>
                    <textarea
                      name="instruction"
                      rows={2}
                      maxLength={2000}
                      className="field"
                      dir="auto"
                      placeholder={t("Например: акцент теплее; анимация вдвое медленнее; заголовок короче; знак толще в 16 px")}
                    />
                  </label>
                  <div>
                    <Submit className="btn" pending={t("Claude правит…")}>
                      {t("Поправить")}
                    </Submit>
                    <PendingNote text={t("Обычно до минуты.")} />
                  </div>
                </form>
              )}
              <details>
                <summary className="cursor-pointer text-[14px] text-text hover:text-head">{v.parentId ? t("Что просили поправить") : t("Бриф, по которому сделано")}</summary>
                <p className="mt-2 whitespace-pre-line text-[14px] text-text" dir="auto">
                  {v.prompt}
                </p>
              </details>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
