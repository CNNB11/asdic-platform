"use client";
import { useActionState, useEffect, useRef, useState } from "react";
import type { FormState } from "@/app/actions";
import type { PlanBrand } from "@/db/schema";
import { ErrorNote } from "./ui";
import { keepForm } from "./keepForm";
import { useI18n } from "@/i18n/client";
import { BRAND } from "@/i18n/dict/brand";
import { ACCENT_RAMP, guardAccent, luminance, themeOf, THEMES } from "@/lib/export/themes";

type Tone = "dark" | "light" | "color";

/**
 * Логотип перед отправкой: у файла без прозрачности с белыми углами убираем белый фон
 * и определяем тон, чтобы тёмный знак на тёмной обложке показать белым, а светлый на бумаге чёрным.
 */
async function cleanLogo(file: File): Promise<{ file: File; tone: Tone; url: string; cleaned: boolean }> {
  const url = URL.createObjectURL(file);
  const img = new Image();
  img.src = url;
  await img.decode();
  const scale = Math.min(1, 1200 / Math.max(img.naturalWidth || 600, img.naturalHeight || 300));
  const w = Math.max(1, Math.round((img.naturalWidth || 600) * scale));
  const h = Math.max(1, Math.round((img.naturalHeight || 300) * scale));
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  const cx = cv.getContext("2d", { willReadFrequently: true });
  if (!cx) return { file, tone: "color", url, cleaned: false };
  cx.drawImage(img, 0, 0, w, h);
  const im = cx.getImageData(0, 0, w, h);
  const d = im.data;
  let clear = 0;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) clear++;
  const corner = (x: number, y: number) => {
    const i = (y * w + x) * 4;
    return d[i + 3] > 250 && Math.min(d[i], d[i + 1], d[i + 2]) >= 238;
  };
  const whiteBg = clear < w * h * 0.01 && corner(0, 0) && corner(w - 1, 0) && corner(0, h - 1) && corner(w - 1, h - 1);
  let lum = 0;
  let sat = 0;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    const lo = Math.min(d[i], d[i + 1], d[i + 2]);
    if (whiteBg) d[i + 3] = lo >= 246 ? 0 : lo >= 222 ? Math.round((d[i + 3] * (246 - lo)) / 24) : d[i + 3];
    const a = d[i + 3];
    if (a < 40) continue;
    lum += (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) * a;
    sat += (Math.max(d[i], d[i + 1], d[i + 2]) - lo) * a;
    n += a;
  }
  const tone: Tone = !n || sat / n > 48 ? "color" : lum / n < 110 ? "dark" : lum / n > 175 ? "light" : "color";
  if (!whiteBg || file.type === "image/svg+xml") return { file, tone, url, cleaned: false };
  cx.putImageData(im, 0, 0);
  const blob = await new Promise<Blob | null>((r) => cv.toBlob(r, "image/png"));
  if (!blob || blob.size > 2 * 1024 * 1024) return { file, tone, url, cleaned: false };
  const out = new File([blob], file.name.replace(/\.\w+$/, "") + ".png", { type: "image/png" });
  return { file: out, tone, url: URL.createObjectURL(out), cleaned: true };
}

/** Оформление документа: стиль, акцент, логотип, данные обложки, гриф и знак метода */
export function BrandForm({ action, brand, paid, logoUrl, ndaDefault, hasBoard }: { action: (s: FormState, fd: FormData) => Promise<FormState>; brand: PlanBrand; paid: boolean; logoUrl: string | null; ndaDefault: string; hasBoard: boolean }) {
  const { t } = useI18n(BRAND);
  const [state, act, pending] = useActionState(action, undefined);
  const form = useRef<HTMLFormElement>(null);
  // Форма уходит через keepForm: React её не очищает, поэтому выбранный стиль и набранный текст остаются и после ошибки, и после сохранения.
  // Файл логотипа и галочку «Убрать логотип» после удачного сохранения снимаем сами, чтобы следующее сохранение их не повторило.
  useEffect(() => {
    if (!state?.ok || !form.current) return;
    const file = form.current.elements.namedItem("logo");
    if (file instanceof HTMLInputElement) file.value = "";
    const remove = form.current.elements.namedItem("removeLogo");
    if (remove instanceof HTMLInputElement) remove.checked = false;
  }, [state]);
  const [theme, setTheme] = useState(brand.theme ?? "minimal");
  const [own, setOwn] = useState(!!brand.accent);
  const [accent, setAccent] = useState(brand.accent ?? ACCENT_RAMP[6].hex);
  const [hex, setHex] = useState(brand.accent ?? ACCENT_RAMP[6].hex);
  const [logo, setLogo] = useState<{ url: string; tone: Tone } | null>(logoUrl ? { url: logoUrl, tone: brand.logoTone ?? "color" } : null);
  const [fresh, setFresh] = useState<Tone | "">("");
  const [note, setNote] = useState("");
  const [nda, setNda] = useState(brand.confidential ?? true);
  const [company, setCompany] = useState(brand.companyName ?? "");

  const th = themeOf(theme);
  const safe = guardAccent(accent, th.paper);
  const ink = own ? safe : guardAccent(th.accent, th.paper);
  const cover = own ? { bg: safe, fg: "#FFFFFF", title: "#FFFFFF" } : { bg: th.cover, fg: th.coverInk, title: th.coverTitle };
  const coverDark = luminance(cover.bg) < 0.35;
  const fx = (onCover: boolean) => (logo?.tone === "dark" && onCover && coverDark ? "brightness(0) invert(1)" : logo?.tone === "light" && !(onCover && coverDark) ? "brightness(0)" : undefined);
  const pick = (v: string) => {
    setAccent(v);
    setHex(v);
  };

  return (
    <form ref={form} action={act} onSubmit={keepForm(act)} className="grid grid-cols-1 gap-3.5">
      <div className="card card-p grid grid-cols-1 gap-3">
        <span className="cap">{t("Стиль")}</span>
        <div className="flex gap-3">
          <div aria-hidden className="grid aspect-[210/297] w-24 flex-none content-between rounded-[3px] p-2" style={{ background: cover.bg, color: cover.fg }}>
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo.url} alt="" className="h-3.5 max-w-14 object-contain object-left rtl:object-right" style={{ filter: fx(true) }} />
            ) : (
              <span className="truncate text-[6px] uppercase tracking-widest opacity-80">{company || t("Компания")}</span>
            )}
            <span className="text-[13px] leading-none" style={{ color: cover.title, fontFamily: th.head === "SG" ? undefined : /serif|playfair|lora/i.test(th.head) ? "Georgia, serif" : undefined, fontWeight: th.key === "startup" ? 700 : 400 }}>
              {t("Стратегия роста")}
            </span>
            <span className="block h-px" style={{ background: cover.fg, opacity: 0.7 }} />
          </div>
          <div aria-hidden className="grid aspect-[210/297] w-24 flex-none content-start gap-1.5 rounded-[3px] p-2" style={{ background: th.paper, color: th.ink, boxShadow: "inset 0 0 0 1px rgba(128,128,128,.3)" }}>
            <span className="text-[20px] leading-none" style={{ color: ink }}>
              A
            </span>
            <span className="block h-px" style={{ background: ink }} />
            {[78, 52, 30].map((v) => (
              <span key={v} className="block h-1 rounded-r-sm" style={{ width: `${v}%`, background: ink }} />
            ))}
            <span className="mt-1 block h-px w-full" style={{ background: th.line2 }} />
            <span className="block h-px w-4/5" style={{ background: th.line2 }} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2">
          {THEMES.map((x) => (
            <label key={x.key} className="opt !px-3 !py-2.5">
              <input type="radio" name="theme" value={x.key} checked={theme === x.key} onChange={() => setTheme(x.key)} className="sr-only" />
              <span className="flex items-center gap-2 text-head">
                <i className="inline-block size-3 flex-none rounded-full" style={{ background: x.cover, boxShadow: "0 0 0 1px var(--line-2)" }} />
                {t(x.label)}
              </span>
              <span className="cap mt-0.5 block">{t(x.hint)}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="card card-p grid grid-cols-1 gap-3">
        <span className="cap">{t("Акцент")}</span>
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={!own} onClick={() => setOwn(false)} className="inline-flex items-center gap-2">
            <i className="inline-block size-3 rounded-full" style={{ background: guardAccent(th.accent, th.paper), boxShadow: "0 0 0 1px var(--line-2)" }} />
            {t("Цвет темы")}
          </button>
          <button type="button" role="tab" aria-selected={own} onClick={() => setOwn(true)} className="inline-flex items-center gap-2">
            <i className="inline-block size-3 rounded-full" style={{ background: accent, boxShadow: "0 0 0 1px var(--line-2)" }} />
            {t("Свой цвет")}
          </button>
        </div>
        <input type="hidden" name="customAccent" value={own ? "on" : ""} />
        <input type="hidden" name="accent" value={accent} />
        {own && (
          <div className="grid grid-cols-1 gap-3">
            <div className="flex items-center gap-2.5">
              <input type="color" value={accent} onChange={(e) => pick(e.target.value)} aria-label={t("Выбрать свой цвет")} className="h-10 w-14 flex-none cursor-pointer rounded-lg border border-line-2 bg-transparent p-0.5" />
              <input
                value={hex}
                onChange={(e) => {
                  const v = e.target.value.trim();
                  setHex(v);
                  if (/^#[0-9a-f]{6}$/i.test(v)) setAccent(v);
                }}
                aria-label={t("Код цвета")}
                className="field !w-32 font-mono uppercase"
                maxLength={7}
                placeholder="#085B87"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {ACCENT_RAMP.map((c) => (
                <button key={c.hex} type="button" title={t(c.name)} aria-label={t(c.name)} aria-pressed={accent.toLowerCase() === c.hex.toLowerCase()} onClick={() => pick(c.hex)} className="size-7 rounded-full max-md:size-9 aria-pressed:outline aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-head" style={{ background: c.hex }} />
              ))}
            </div>
            <p className="cap">{t("Свой цвет красит обложку целиком, букву этапа, линии и графики.")}</p>
            {safe.toLowerCase() !== accent.toLowerCase() && <p className="note-warn">{t("Цвет слишком светлый для текста на бумаге. В документе возьмём оттенок темнее: {hex}.", { hex: safe.toUpperCase() })}</p>}
          </div>
        )}
        <label className="flex items-start gap-2.5 text-[14.5px]">
          <input type="checkbox" name="autoStyle" defaultChecked={brand.autoStyle !== false} className="check mt-0.5" />
          <span>
            {t("Брать цвет и шрифты из фирменного стиля плана.")} <span className="mut">{hasBoard ? t("Утверждённый бренд-борд есть.") : t("Утверждённого бренд-борда пока нет.")}</span>
          </span>
        </label>
      </div>

      <div className="card card-p grid grid-cols-1 gap-3">
        <span className="cap">{t("Логотип")}</span>
        {logo && (
          <div className="grid grid-cols-2 gap-2">
            <span className="grid h-16 place-items-center rounded-lg p-2" style={{ background: cover.bg }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo.url} alt={t("Логотип на обложке")} className="max-h-9 max-w-full object-contain" style={{ filter: fx(true) }} />
            </span>
            <span className="grid h-16 place-items-center rounded-lg p-2" style={{ background: th.paper, boxShadow: "inset 0 0 0 1px rgba(128,128,128,.3)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo.url} alt={t("Логотип на странице")} className="max-h-9 max-w-full object-contain" style={{ filter: fx(false) }} />
            </span>
          </div>
        )}
        <label className="drop relative block cursor-pointer">
          <input
            type="file"
            name="logo"
            accept="image/png,image/jpeg,image/svg+xml"
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
            onChange={async (e) => {
              const input = e.currentTarget;
              const f = input.files?.[0];
              if (!f) return;
              try {
                const r = await cleanLogo(f);
                if (r.cleaned) {
                  const dt = new DataTransfer();
                  dt.items.add(r.file);
                  input.files = dt.files;
                }
                setLogo({ url: r.url, tone: r.tone });
                setFresh(r.tone);
                setNote(r.cleaned ? t("Белый фон файла убран.") : "");
              } catch {
                setNote(t("Файл не читается как картинка."));
              }
            }}
          />
          <span className="block">
            {logo ? t("Заменить логотип") : t("Перетащите логотип сюда")} {t("или")} <u className="text-head">{t("выберите")}</u>
          </span>
          <span className="cap mt-1 block">{t("PNG, JPG или SVG до 2 МБ. Встаёт на обложку.")}</span>
        </label>
        <input type="hidden" name="logoTone" value={fresh} />
        {note && <p className="cap">{note}</p>}
        {logoUrl && (
          <label className="flex items-center gap-2.5 text-[14.5px]">
            <input type="checkbox" name="removeLogo" className="check" /> {t("Убрать логотип")}
          </label>
        )}
      </div>

      <div className="card card-p grid grid-cols-1 gap-3">
        <span className="cap">{t("Обложка и подпись")}</span>
        <label className="grid gap-1.5">
          <span className="lbl">{t("Чьё имя на обложке")}</span>
          <input name="companyName" value={company} onChange={(e) => setCompany(e.target.value)} className="field" placeholder={t("Например: Ателье К.")} dir="auto" />
        </label>
        <label className="grid gap-1.5">
          <span className="lbl">{t("Для кого документ")}</span>
          <input name="preparedFor" defaultValue={brand.preparedFor ?? ""} className="field" placeholder={t("Имя клиента, совет директоров, инвестор")} dir="auto" />
        </label>
        <label className="grid gap-1.5">
          <span className="lbl">{t("Контакты на последней странице")}</span>
          <textarea name="contact" defaultValue={brand.contact ?? ""} className="field" rows={2} placeholder={t("Имя, почта, телефон, сайт")} dir="auto" />
        </label>
      </div>

      <fieldset className="card card-p grid grid-cols-1 gap-3" disabled={!paid}>
        <span className="cap">{t("Гриф")}</span>
        <label className={`flex items-center gap-2.5 ${paid ? "text-head" : ""}`}>
          <input type="checkbox" name="confidential" checked={paid && nda} onChange={(e) => setNda(e.target.checked)} className="check" /> {t("Конфиденциально")}
        </label>
        <p className="cap">{paid ? t("Гриф и имя получателя стоят на обложке и в подвале каждой страницы, текст уведомления на последней.") : t("Гриф доступен на платных тарифах.")}</p>
        {paid && nda && <textarea name="ndaText" defaultValue={brand.ndaText ?? ""} className="field" rows={3} placeholder={ndaDefault} aria-label={t("Текст уведомления о конфиденциальности")} dir="auto" />}
      </fieldset>

      <div className="card card-p grid grid-cols-1 gap-2">
        <span className="cap">{t("Знаки на документе")}</span>
        <div className="kv">
          <div>
            <span>{t("Водяной знак платформы")}</span>
            <b>{paid ? t("нет") : t("есть")}</b>
          </div>
          <div>
            <span>{t("Строка «По методу ASDIC™»")}</span>
            <b>{t("есть")}</b>
          </div>
        </div>
        <p className="cap">
          {paid ? t("Документ без знаков метода и платформы будет на тарифе для агентств.") : t("На платных тарифах водяного знака нет.")} {t("Логотип платформы на документ не ставится.")}
        </p>
      </div>

      <ErrorNote text={state?.error} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className="btn">
          {pending ? t("Сохраняю…") : t("Сохранить оформление")}
        </button>
        {state?.ok && <span className="cap">{t("Сохранено. Соберите новую версию документа.")}</span>}
      </div>
    </form>
  );
}
