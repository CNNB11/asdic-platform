"use client";
import { useActionState, useState } from "react";
import type { FormState } from "@/app/actions";
import type { PlanBrand } from "@/db/schema";
import { ErrorNote } from "./ui";
import { Submit } from "./Submit";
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
  const [state, act] = useActionState(action, undefined);
  const [theme, setTheme] = useState(brand.theme ?? "minimal");
  const [own, setOwn] = useState(!!brand.accent);
  const [accent, setAccent] = useState(brand.accent ?? ACCENT_RAMP[6].hex);
  const [hex, setHex] = useState(brand.accent ?? ACCENT_RAMP[6].hex);
  const [logo, setLogo] = useState<{ url: string; tone: Tone } | null>(logoUrl ? { url: logoUrl, tone: brand.logoTone ?? "color" } : null);
  const [fresh, setFresh] = useState<Tone | "">("");
  const [note, setNote] = useState("");
  const [nda, setNda] = useState(brand.confidential ?? true);
  const [company, setCompany] = useState(brand.companyName ?? "");

  const t = themeOf(theme);
  const safe = guardAccent(accent, t.paper);
  const ink = own ? safe : guardAccent(t.accent, t.paper);
  const cover = own ? { bg: safe, fg: "#FFFFFF", title: "#FFFFFF" } : { bg: t.cover, fg: t.coverInk, title: t.coverTitle };
  const coverDark = luminance(cover.bg) < 0.35;
  const fx = (onCover: boolean) => (logo?.tone === "dark" && onCover && coverDark ? "brightness(0) invert(1)" : logo?.tone === "light" && !(onCover && coverDark) ? "brightness(0)" : undefined);
  const pick = (v: string) => {
    setAccent(v);
    setHex(v);
  };

  return (
    <form action={act} className="grid grid-cols-1 gap-3.5">
      <div className="card card-p grid grid-cols-1 gap-3">
        <span className="cap">Стиль</span>
        <div className="flex gap-3">
          <div aria-hidden className="grid aspect-[210/297] w-24 flex-none content-between rounded-[3px] p-2" style={{ background: cover.bg, color: cover.fg }}>
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={logo.url} alt="" className="h-3.5 max-w-14 object-contain object-left" style={{ filter: fx(true) }} />
            ) : (
              <span className="truncate text-[6px] uppercase tracking-widest opacity-80">{company || "Компания"}</span>
            )}
            <span className="text-[13px] leading-none" style={{ color: cover.title, fontFamily: t.head === "SG" ? undefined : /serif|playfair|lora/i.test(t.head) ? "Georgia, serif" : undefined, fontWeight: t.key === "startup" ? 700 : 400 }}>
              Стратегия роста
            </span>
            <span className="block h-px" style={{ background: cover.fg, opacity: 0.7 }} />
          </div>
          <div aria-hidden className="grid aspect-[210/297] w-24 flex-none content-start gap-1.5 rounded-[3px] p-2" style={{ background: t.paper, color: t.ink, boxShadow: "inset 0 0 0 1px rgba(128,128,128,.3)" }}>
            <span className="text-[20px] leading-none" style={{ color: ink }}>
              A
            </span>
            <span className="block h-px" style={{ background: ink }} />
            {[78, 52, 30].map((v) => (
              <span key={v} className="block h-1 rounded-r-sm" style={{ width: `${v}%`, background: ink }} />
            ))}
            <span className="mt-1 block h-px w-full" style={{ background: t.line2 }} />
            <span className="block h-px w-4/5" style={{ background: t.line2 }} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2">
          {THEMES.map((x) => (
            <label key={x.key} className="opt !px-3 !py-2.5">
              <input type="radio" name="theme" value={x.key} checked={theme === x.key} onChange={() => setTheme(x.key)} className="sr-only" />
              <span className="flex items-center gap-2 text-head">
                <i className="inline-block size-3 flex-none rounded-full" style={{ background: x.cover, boxShadow: "0 0 0 1px var(--line-2)" }} />
                {x.label}
              </span>
              <span className="cap mt-0.5 block">{x.hint}</span>
            </label>
          ))}
        </div>
      </div>

      <div className="card card-p grid grid-cols-1 gap-3">
        <span className="cap">Акцент</span>
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={!own} onClick={() => setOwn(false)} className="inline-flex items-center gap-2">
            <i className="inline-block size-3 rounded-full" style={{ background: guardAccent(t.accent, t.paper), boxShadow: "0 0 0 1px var(--line-2)" }} />
            Цвет темы
          </button>
          <button type="button" role="tab" aria-selected={own} onClick={() => setOwn(true)} className="inline-flex items-center gap-2">
            <i className="inline-block size-3 rounded-full" style={{ background: accent, boxShadow: "0 0 0 1px var(--line-2)" }} />
            Свой цвет
          </button>
        </div>
        <input type="hidden" name="customAccent" value={own ? "on" : ""} />
        <input type="hidden" name="accent" value={accent} />
        {own && (
          <div className="grid grid-cols-1 gap-3">
            <div className="flex items-center gap-2.5">
              <input type="color" value={accent} onChange={(e) => pick(e.target.value)} aria-label="Выбрать свой цвет" className="h-10 w-14 flex-none cursor-pointer rounded-lg border border-line-2 bg-transparent p-0.5" />
              <input
                value={hex}
                onChange={(e) => {
                  const v = e.target.value.trim();
                  setHex(v);
                  if (/^#[0-9a-f]{6}$/i.test(v)) setAccent(v);
                }}
                aria-label="Код цвета"
                className="field !w-32 font-mono uppercase"
                maxLength={7}
                placeholder="#085B87"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {ACCENT_RAMP.map((c) => (
                <button key={c.hex} type="button" title={c.name} aria-label={c.name} aria-pressed={accent.toLowerCase() === c.hex.toLowerCase()} onClick={() => pick(c.hex)} className="size-7 rounded-full max-md:size-9 aria-pressed:outline aria-pressed:outline-2 aria-pressed:outline-offset-2 aria-pressed:outline-head" style={{ background: c.hex }} />
              ))}
            </div>
            <p className="cap">Свой цвет красит обложку целиком, букву этапа, линии и графики.</p>
            {safe.toLowerCase() !== accent.toLowerCase() && <p className="note-warn">Цвет слишком светлый для текста на бумаге. В документе возьмём оттенок темнее: {safe.toUpperCase()}.</p>}
          </div>
        )}
        <label className="flex items-start gap-2.5 text-[14.5px]">
          <input type="checkbox" name="autoStyle" defaultChecked={brand.autoStyle !== false} className="check mt-0.5" />
          <span>
            Брать цвет и шрифты из фирменного стиля плана. <span className="mut">{hasBoard ? "Утверждённый бренд-борд есть." : "Утверждённого бренд-борда пока нет."}</span>
          </span>
        </label>
      </div>

      <div className="card card-p grid grid-cols-1 gap-3">
        <span className="cap">Логотип</span>
        {logo && (
          <div className="grid grid-cols-2 gap-2">
            <span className="grid h-16 place-items-center rounded-lg p-2" style={{ background: cover.bg }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo.url} alt="Логотип на обложке" className="max-h-9 max-w-full object-contain" style={{ filter: fx(true) }} />
            </span>
            <span className="grid h-16 place-items-center rounded-lg p-2" style={{ background: t.paper, boxShadow: "inset 0 0 0 1px rgba(128,128,128,.3)" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={logo.url} alt="Логотип на странице" className="max-h-9 max-w-full object-contain" style={{ filter: fx(false) }} />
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
                setNote(r.cleaned ? "Белый фон файла убран." : "");
              } catch {
                setNote("Файл не читается как картинка.");
              }
            }}
          />
          <span className="block">
            {logo ? "Заменить логотип" : "Перетащите логотип сюда"} или <u className="text-head">выберите</u>
          </span>
          <span className="cap mt-1 block">PNG, JPG или SVG до 2 МБ. Встаёт на обложку.</span>
        </label>
        <input type="hidden" name="logoTone" value={fresh} />
        {note && <p className="cap">{note}</p>}
        {logoUrl && (
          <label className="flex items-center gap-2.5 text-[14.5px]">
            <input type="checkbox" name="removeLogo" className="check" /> Убрать логотип
          </label>
        )}
      </div>

      <div className="card card-p grid grid-cols-1 gap-3">
        <span className="cap">Обложка и подпись</span>
        <label className="grid gap-1.5">
          <span className="lbl">Чьё имя на обложке</span>
          <input name="companyName" value={company} onChange={(e) => setCompany(e.target.value)} className="field" placeholder="Например: Ателье К." />
        </label>
        <label className="grid gap-1.5">
          <span className="lbl">Для кого документ</span>
          <input name="preparedFor" defaultValue={brand.preparedFor ?? ""} className="field" placeholder="Имя клиента, совет директоров, инвестор" />
        </label>
        <label className="grid gap-1.5">
          <span className="lbl">Контакты на последней странице</span>
          <textarea name="contact" defaultValue={brand.contact ?? ""} className="field" rows={2} placeholder="Имя, почта, телефон, сайт" />
        </label>
      </div>

      <fieldset className="card card-p grid grid-cols-1 gap-3" disabled={!paid}>
        <span className="cap">Гриф</span>
        <label className={`flex items-center gap-2.5 ${paid ? "text-head" : ""}`}>
          <input type="checkbox" name="confidential" checked={paid && nda} onChange={(e) => setNda(e.target.checked)} className="check" /> Конфиденциально
        </label>
        <p className="cap">{paid ? "Гриф и имя получателя стоят на обложке и в подвале каждой страницы, текст уведомления на последней." : "Гриф доступен на платных тарифах."}</p>
        {paid && nda && <textarea name="ndaText" defaultValue={brand.ndaText ?? ""} className="field" rows={3} placeholder={ndaDefault} aria-label="Текст уведомления о конфиденциальности" />}
      </fieldset>

      <div className="card card-p grid grid-cols-1 gap-2">
        <span className="cap">Знаки на документе</span>
        <div className="kv">
          <div>
            <span>Водяной знак платформы</span>
            <b>{paid ? "нет" : "есть"}</b>
          </div>
          <div>
            <span>Строка «По методу ASDIC™»</span>
            <b>есть</b>
          </div>
        </div>
        <p className="cap">{paid ? "Документ без знаков метода и платформы будет на тарифе для агентств." : "На платных тарифах водяного знака нет."} Логотип платформы на документ не ставится.</p>
      </div>

      <ErrorNote text={state?.error} />
      <div className="flex flex-wrap items-center gap-3">
        <Submit className="btn">Сохранить оформление</Submit>
        {state?.ok && <span className="cap">Сохранено. Соберите новую версию документа.</span>}
      </div>
    </form>
  );
}
