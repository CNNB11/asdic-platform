import type { DecisionMode, FieldDef, Section } from "@/method";
import { displayValue } from "@/method";
import type { Lang } from "@/i18n/core";

/** Переводчик фраз интерфейса. Без него компонент говорит по-русски: так его видят ещё не переведённые страницы. */
type Tr = (ru: string, vars?: Record<string, string | number>) => string;
const asIs: Tr = (ru, vars) => (vars ? ru.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : ru);

/** ASDIC™: знак ™ 0,3 высоты строки, верх по верху букв, цвет основного текста */
export function Asdic() {
  return (
    <span className="whitespace-nowrap" dir="ltr">
      ASDIC<sup style={{ fontSize: "0.42em", top: "-0.95em", color: "var(--text)", marginLeft: "0.05em" }}>™</sup>
    </span>
  );
}

export const MODE_LABEL: Record<DecisionMode, string> = {
  red: "Решает человек",
  yellow: "ИИ делает, человек проверяет",
  green: "ИИ делает, проверка выборочная",
};

export function ModeDot({ mode, title, t = (x) => x }: { mode: DecisionMode; title?: string; t?: (ru: string) => string }) {
  return <i className={`dot dot-${mode}`} title={title ?? t(MODE_LABEL[mode])} aria-label={t(MODE_LABEL[mode])} />;
}

export function ModeChip({ mode }: { mode: DecisionMode }) {
  return (
    <span className="chip">
      <ModeDot mode={mode} />
      {MODE_LABEL[mode]}
    </span>
  );
}

export function FieldInput({ f, value, name, t = asIs }: { f: FieldDef; value?: unknown; name?: string; t?: Tr }) {
  const n = name ?? `f_${f.key}`;
  const v = value == null ? "" : String(value);
  if (f.type === "longtext") return <textarea id={n} name={n} defaultValue={v} placeholder={f.placeholder} className="field" required={f.required} rows={4} dir="auto" />;
  if (f.type === "enum")
    return (
      <select id={n} name={n} defaultValue={v} className="field" required={f.required}>
        <option value="">{t("Не выбрано")}</option>
        {f.options?.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    );
  if (f.type === "bool")
    return (
      <label className="flex items-center gap-2 text-head">
        <input type="checkbox" name={n} defaultChecked={value === true || value === "true"} className="check" /> {t("Да")}
      </label>
    );
  return <input id={n} name={n} defaultValue={v} placeholder={f.placeholder} className="field" type={f.type === "date" ? "date" : f.type === "number" ? "number" : "text"} required={f.required} dir={f.type === "text" ? "auto" : undefined} />;
}

/** Поля формы уровня. Уровень приходит уже на языке страницы (trSection), здесь переводятся только служебные пометки. */
export function FormFields({ section, values, t = asIs }: { section: Section; values?: Record<string, unknown>; t?: Tr }) {
  return (
    <div className="grid gap-5">
      {section.fields.filter((f) => !f.computed).map((f) => (
        <label key={f.key} className="grid gap-1.5">
          <span className="flex items-center gap-2 text-head">
            {f.label}
            {f.required && <span className="cap">{t("обязательное")}</span>}
            {f.evidence === "recommended" && <span className="chip">{t("нужен источник")}</span>}
          </span>
          {f.help && <span className="cap">{f.help}</span>}
          <FieldInput f={f} value={values?.[f.key]} t={t} />
        </label>
      ))}
    </div>
  );
}

export function ValuesView({
  section,
  values,
  evidence,
  compact,
  t = asIs,
  lang = "ru",
}: {
  section: Section;
  values: Record<string, unknown>;
  evidence?: { field?: string; sourceTitle: string; quote: string; page?: number; pageStatus?: string | null; url?: string | null }[];
  compact?: boolean;
  t?: Tr;
  lang?: Lang;
}) {
  return (
    <dl className={compact ? "grid gap-2" : "grid gap-4"}>
      {section.fields.map((f) => {
        const v = displayValue(section, f.key, values[f.key], lang);
        if (!v) return null;
        const ev = evidence?.filter((e) => e.field === f.key) ?? [];
        return (
          <div key={f.key}>
            <dt className="cap">{f.label}</dt>
            <dd dir="auto" className={`${compact ? "text-sm" : ""} whitespace-pre-wrap text-head`}>
              {v}
            </dd>
            {ev.length > 0 && <EvidenceList ev={ev} t={t} />}
          </div>
        );
      })}
    </dl>
  );
}

const PAGE_STATUS: Record<string, { t: string; cls: string }> = {
  found: { t: "цитата есть на странице", cls: "text-green" },
  not_found: { t: "цитаты нет на странице", cls: "text-red-text" },
  unreachable: { t: "страница не открылась", cls: "text-amber-text" },
};

export function EvidenceList({ ev, t = asIs }: { ev: { sourceTitle: string; quote: string; page?: number; pageStatus?: string | null; url?: string | null }[]; t?: Tr }) {
  return (
    <ul className="mt-2 grid gap-1.5">
      {ev.map((e, i) => (
        <li key={i} className={`border-l pl-3 text-sm ${e.pageStatus === "not_found" ? "border-red/70" : "border-line"}`}>
          <span className="cap">
            {e.url ? (
              <a href={e.url} target="_blank" rel="noopener noreferrer" className="link">
                {e.sourceTitle}
              </a>
            ) : (
              e.sourceTitle
            )}
            {e.page ? t(", стр. {n}", { n: e.page }) : ""}
            {e.url ? (
              <span className={PAGE_STATUS[e.pageStatus ?? ""]?.cls ?? ""}> · {t(PAGE_STATUS[e.pageStatus ?? ""]?.t ?? "на странице ещё не проверялась")}</span>
            ) : (
              <span className="text-green"> · {t("цитата есть в документе")}</span>
            )}
          </span>
          <div dir="auto">«{e.quote}»</div>
        </li>
      ))}
    </ul>
  );
}

export function ErrorNote({ text }: { text?: string | null }) {
  if (!text) return null;
  return <p className="note-err">{text}</p>;
}

// Часовой пояс дат на страницах. По умолчанию UTC+3 (Москва, Эр-Рияд); на сервере меняется переменной APP_TIME_ZONE.
export const TIME_ZONE = (typeof process !== "undefined" && process.env.APP_TIME_ZONE) || "Europe/Moscow";

/** Дата и время. Без языка = по-русски, так её видят ещё не переведённые страницы. */
export function fmtDate(d: Date | string | null | undefined, lang: Lang = "ru") {
  if (!d) return "";
  const s = new Date(d).toLocaleString(lang === "ru" ? "ru-RU" : "en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: TIME_ZONE });
  // В арабской строке дата из цифр иначе читается задом наперёд (время, потом день): держим её одним куском слева направо
  return lang === "ar" ? `\u2066${s}\u2069` : s;
}

export const OP_LABEL: Record<string, string> = {
  draft_sources: "Черновик из источников",
  draft_web: "Черновик из интернета",
  options: "Варианты решения",
  improve_sources: "Улучшение",
  improve_web: "Улучшение с поиском",
  critique: "Критика",
};

export const ORIGIN_LABEL: Record<string, string> = {
  manual: "вручную",
  ai_sources: "ИИ по источникам",
  ai_web: "ИИ по интернету",
  ai_options: "вариант ИИ, выбран человеком",
};

export function ItemBadge({ red, status, t = (x) => x }: { red: boolean; status: string; t?: (ru: string) => string }) {
  if (red) return status === "signed" ? <span className="chip chip-ok">{t("подписано")}</span> : <span className="chip chip-wait">{t("ждёт подписи")}</span>;
  if (status === "unreviewed") return <span className="chip chip-draft">{t("черновик, ждёт проверки")}</span>;
  return <span className="chip chip-ok">{t("принято")}</span>;
}

/** Где ограничить объём контекста для ИИ */
export function ScopePicker({ t = asIs }: { t?: Tr }) {
  const opts = [
    { v: "plan", t: "Весь план", d: "ИИ видит все записи плана и все источники" },
    { v: "stage", t: "Только этот этап", d: "Записи текущего этапа и все источники" },
    { v: "none", t: "Только этот уровень", d: "Записи этого уровня и все источники" },
  ];
  return (
    <fieldset className="grid gap-2.5">
      <legend className="mb-2 text-head">{t("Что учитывать")}</legend>
      {opts.map((o, i) => (
        <label key={o.v} className="opt">
          <input type="radio" name="scope" value={o.v} defaultChecked={i === 0} className="sr-only" />
          <span className="block text-head">{t(o.t)}</span>
          <span className="cap block">{t(o.d)}</span>
        </label>
      ))}
    </fieldset>
  );
}
