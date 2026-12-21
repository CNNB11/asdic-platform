import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { docMarks, docParts, type Dashboard, type DeepBlocks, type DocItem, type DocModel, type DocPart, type DocSection, type DocSummary, type Kpi } from "./model";
import { guardAccent, luminance, themeOf, THEME_ACCENTS, type Theme } from "./themes";
import { embeddedFontCss } from "@/lib/images/fonts";
import { readStored } from "@/lib/sources";
import { dayOf, fmtNum as fmtNumLang } from "@/lib/num";
import { dirOf, makeT, makeTN, type Lang } from "@/i18n/core";
import { DOC } from "@/i18n/dict/doc";
import { METHOD } from "@/i18n/dict/method";
import { ASDIC_ORBIT, ASDIC_STEPS } from "@/lib/asdicMark";

const e = (s: string) => (s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
/** Строка для CSS content: колонтитулы ставит сам браузер на каждой странице */
const cs = (s: string) => `"${(s ?? "").replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\s+/g, " ").trim()}"`;
const TM = `ASDIC<sup class="tm">™</sup>`;
/**
 * Язык документа = язык плана. renderHtml ставит переводчик после всех await, дальше вёрстка синхронная,
 * поэтому две сборки одновременно язык друг другу не подменят.
 */
let L: Lang = "ru";
/** Арабский документ: справа налево, без разрядки (она рвёт связное письмо), графики и шкала времени остаются слева направо */
const RTL_CSS = `[dir=rtl] *{letter-spacing:0!important}
.hbr .tr,.gantt .lane,.ln,.tk,.sch .tr{direction:ltr}`;
let tx = makeT("ru");
let txn = makeTN("ru");
const fmtNum = (n: number) => fmtNumLang(n, L);
const ruDay = (d: Date | string) => dayOf(d, L);
/** Сумма с валютой: «$9,000,000» на английском, «90 000 000 ₽» и «36 000 000 ر.س» как есть */
const money = (n: number, cur?: string | null) => (!cur ? fmtNum(n) : cur === "$" && L === "en" ? `$${fmtNum(n)}` : `${fmtNum(n)} ${e(cur)}`);
const STAGES5: [string, string][] = [["A", "Анализ"], ["S", "Стратегия"], ["D", "Дизайн"], ["I", "Взаимодействие"], ["C", "Контроль"]];
const NEXT_Q = ["Где мы сейчас?", "Куда хотим и как туда попасть?", "Как стратегия становится формой?", "Как продукт доходит до клиента и как мы слышим ответ рынка?", "Как данные помогают решать лучше?"];
const letterOf = (num: string) => STAGES5[Number(num) - 1]?.[0] ?? num;
const stageName = (i: number) => tx(STAGES5[i]?.[1] ?? "");

export const DEFAULT_NDA =
  "Документ содержит конфиденциальную информацию и предназначен только для указанных получателей. Копирование, пересылка и раскрытие третьим лицам без письменного согласия владельца запрещены.";

async function logoUri(m: DocModel) {
  const key = m.brand?.logoKey;
  if (!key) return null;
  try {
    const buf = await readStored(key);
    return `data:${m.brand?.logoMime ?? "image/png"};base64,${buf.toString("base64")}`;
  } catch {
    return null;
  }
}

interface Sty {
  theme: Theme;
  accent: string;
  /** Свой цвет клиента или бренда: он красит обложку целиком */
  own: boolean;
  head: string;
  body: string;
  cover: string;
  coverInk: string;
  coverMut: string;
  coverLine: string;
  coverTitle: string;
  coverDark: boolean;
}

/** Стиль документа. Старые документы без style: минимализм и цвет из brand.accent */
function styleOf(m: DocModel, override?: string): Sty {
  const st = m.style;
  const theme = themeOf(override ?? st?.theme ?? "minimal");
  const isHex = (a: string) => /^#[0-9a-f]{6}$/i.test(a);
  const themed = (a: string) => THEME_ACCENTS.includes(a.toLowerCase());
  const b = m.brand?.accent ?? "";
  // Свой цвет: задан в оформлении плана или пришёл из утверждённого фирменного стиля
  const raw = isHex(b) && !themed(b) ? b : st && isHex(st.accent) && !themed(st.accent) ? st.accent : null;
  const accent = guardAccent(raw ?? theme.accent, theme.paper);
  const brandFonts = st?.source === "brand" && (!override || override === st.theme);
  const cv = raw ? { cover: accent, coverInk: "#FFFFFF", coverMut: "rgba(255,255,255,.88)", coverLine: "rgba(255,255,255,.42)", coverTitle: "#FFFFFF" } : theme;
  return { theme, accent, own: !!raw, head: brandFonts && st ? st.head : theme.head, body: brandFonts && st ? st.body : theme.body, cover: cv.cover, coverInk: cv.coverInk, coverMut: cv.coverMut, coverLine: cv.coverLine, coverTitle: cv.coverTitle, coverDark: luminance(cv.cover) < 0.35 };
}

const fontMemo = new Map<string, Promise<string>>();
/** Шрифты темы или бренда, встроенные в файл: документ выглядит одинаково без интернета */
function themeFonts(families: string[]) {
  const list = [...new Set(families.filter((f) => f && f !== "SG"))];
  if (!list.length) return Promise.resolve("");
  const key = list.join("|");
  if (!fontMemo.has(key)) {
    const p = embeddedFontCss(list.map((f) => `font-family:"${f}";`).join(""), 2_500_000)
      .then((r) => r.css)
      .catch(() => "");
    fontMemo.set(key, p);
    p.then((css) => {
      if (!css) fontMemo.delete(key);
    });
  }
  return fontMemo.get(key)!;
}

let baseFonts: Promise<string> | null = null;
/** Space Grotesk для текста и JetBrains Mono для мелких подписей: лежат в репозитории */
export function coreFonts() {
  baseFonts ??= Promise.all(["SpaceGrotesk-Regular", "JetBrainsMono-latin", "JetBrainsMono-cyrillic"].map((f) => readFile(path.join(process.cwd(), "src/fonts", `${f}.woff2`)))).then(
    ([sg, ml, mc]) =>
      `@font-face{font-family:SG;src:url(data:font/woff2;base64,${sg.toString("base64")}) format("woff2");font-weight:400}
@font-face{font-family:JBM;src:url(data:font/woff2;base64,${ml.toString("base64")}) format("woff2");font-weight:400}
@font-face{font-family:JBM;src:url(data:font/woff2;base64,${mc.toString("base64")}) format("woff2");font-weight:400;unicode-range:U+0400-04FF,U+2116}`,
  );
  return baseFonts;
}

let arFont: Promise<string> | null = null;
/** IBM Plex Sans Arabic: встаёт за шрифтами темы, у которых нет арабских букв. Грузится только для арабского документа */
function arabicFont() {
  arFont ??= readFile(path.join(process.cwd(), "src/fonts", "IBMPlexSansArabic-Regular.woff2")).then(
    (b) => `@font-face{font-family:PlexAr;src:url(data:font/woff2;base64,${b.toString("base64")}) format("woff2");font-weight:400;unicode-range:U+0600-06FF,U+0750-077F,U+FB50-FDFF,U+FE70-FEFF,U+200C-200F}`,
  );
  return arFont;
}
const fam = (f: string, fallback: string) => (f === "SG" ? `SG,PlexAr,${fallback}` : `"${f.replace(/"/g, "")}",SG,PlexAr,${fallback}`);

/** Знак ASDIC™ из гайда. От 48 px развёрнутый, с пятью шагами. На тёмном серебряный, на светлом чернильный. */
function asdicMark(size: number, dark: boolean) {
  const [a, b] = dark ? ["#767676", "#FFFFFF"] : ["#0B0B0C", "#3A3A40"];
  const id = `am${size}${dark ? "d" : "l"}`;
  return `<svg class="am" width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="4" y1="0" x2="60" y2="0"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><path d="${ASDIC_ORBIT}" fill="url(#${id})"/><rect x="25.5" y="25.5" width="13" height="13" fill="#E4343F"/>${size >= 48 ? ASDIC_STEPS.map(([x, y, w]) => `<rect x="${x}" y="${y}" width="${w}" height="${w}" fill="${b}"/>`).join("") : ""}</svg>`;
}

interface Ctx {
  m: DocModel;
  sty: Sty;
  logo: string | null;
  marks: ReturnType<typeof docMarks>;
  parts: DocPart[];
  full: boolean;
  company: string;
}

/** Печатная и экранная версия документа: бланк A4 со служебным полем, выводы сверху, пояснения ниже */
/** web.pdfHref — адрес PDF для читателя по ссылке: в верхней строке появляется «Скачать PDF» */
export async function renderHtml(m: DocModel, themeOverride?: string, web?: { pdfHref?: string }): Promise<string> {
  const sty = styleOf(m, themeOverride);
  const [core, extraFonts, logo, arCss] = await Promise.all([coreFonts(), themeFonts([sty.head, sty.body]), logoUri(m), m.lang === "ar" ? arabicFont() : Promise.resolve("")]);
  const serifHead = /serif|playfair|lora|literata|cormorant|garamond/i.test(sty.head) && !/sans/i.test(sty.head);
  const parts = docParts(m);
  const full = m.kind === "full";
  const marks = docMarks(m);
  const d = m.dashboard;
  const company = m.brand?.companyName || m.company.split(/[.\n]/)[0].slice(0, 80);
  L = m.lang ?? "ru";
  tx = makeT(L, DOC, METHOD);
  txn = makeTN(L, DOC);
  const c: Ctx = { m, sty, logo, marks, parts, full, company };
  const t = sty.theme;
  const docTitle = full ? tx("Стратегия") : `${letterOf(m.stageNum)} · ${m.stageTitleRu}`;

  const nav: { id: string; title: string }[] = [];
  if (full) nav.push({ id: "summary", title: tx("Коротко") });
  else if (m.conclusion) nav.push({ id: "conclusion", title: tx("Вывод") });
  if (full && d) nav.push({ id: "charts", title: tx("Цифры") });
  if (full && d?.deep) nav.push({ id: "economics", title: tx("Экономика") });
  parts.forEach((p, i) => nav.push({ id: `part-${i}`, title: full ? `${letterOf(p.num)} · ${p.titleRu}` : tx("Пояснение") }));
  nav.push({ id: "next", title: tx("Что дальше") });
  if (m.sources.length) nav.push({ id: "sources", title: tx("Источники") });

  const body = [
    cover(c),
    full ? onePage(c) : m.conclusion ? conclusionPage(c) : "",
    full && d ? figures(d) : "",
    full && d?.deep ? deepSection(d.deep) : "",
    parts.map((p, i) => part(c, p, i)).join(""),
    finalPage(c),
    m.outstanding.length ? `<section id="open" class="pg xp"><div class="bd"><div class="mg"><div class="cap">${tx("Приложение")}</div><div class="mn"><span>${tx("Пункты метода, которые на момент сборки не выполнены.")}</span></div></div><div class="cap">${tx("Не закрыто")}</div><h2>${tx("Что стоит закрыть перед отправкой")}</h2>${openHtml(m.outstanding)}</div></section>` : "",
    m.sources.length ? sourcesBlock(m) : "",
  ].join("");

  // Колонтитулы: слева чей документ, справа раздел; внизу метод, гриф и страница
  const mb = `font:7pt/1.3 JBM,monospace;letter-spacing:.08em;text-transform:uppercase;color:${t.dim}`;
  const top = `vertical-align:top;padding-top:11mm;white-space:nowrap;${mb}`;
  const bot = `vertical-align:bottom;padding:2.4mm 0 8.5mm;border-top:.25mm solid ${t.line2};margin-top:6mm;${mb}`;
  const ndaLine = marks.conf ? `${tx("Конфиденциально")}${m.brand?.preparedFor ? ` · ${tx("получатель: {name}", { name: clip(m.brand.preparedFor, 24) })}` : ""}` : "";
  const named = full ? parts.map((p, i) => `@page p${i}{@top-right{content:${cs(`${letterOf(p.num)} · ${p.titleRu}`)}}}.p${i}{page:p${i}}`).join("\n") : "";

  return `<!doctype html><html lang="${L}" dir="${dirOf(L)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${e(m.planTitle)} · ${e(full ? tx("Стратегия") : m.stageTitle)}</title><style>
${core}
${arCss}
${extraFonts}
@page{size:A4;margin:28mm 18mm 21mm 20mm;background:${t.paper};
@top-left{content:${cs(clip(`${company || m.planTitle} · ${m.planTitle}`.replace(/^(.+) · \1$/, "$1"), 70))};${top}}
@top-right{content:${cs(docTitle)};${top};color:${t.ink}}
@bottom-left{content:${cs([marks.platform, marks.method, ndaLine].filter(Boolean).join(" · "))};${bot};white-space:nowrap}
@bottom-right{content:counter(page) " / " counter(pages);${bot};color:${t.ink};white-space:nowrap}}
@page :first{margin:0;@top-left{content:none}@top-right{content:none}@bottom-left{content:none}@bottom-right{content:none}}
${named}
:root{--hf:${fam(sty.head, serifHead ? "Georgia,serif" : "sans-serif")};--bf:${fam(sty.body, "sans-serif")};--mono:JBM,PlexAr,ui-monospace,monospace;--a:${sty.accent};--paper:${t.paper};--ink:${t.ink};--mut:${t.mut};--dim:${t.dim};--line:${t.line};--line2:${t.line2};--soft:color-mix(in srgb,var(--a) 9%,transparent);--red:#D3232F;--redt:#C01F2A;--amb:#C77E00;--ambt:#8A5600;--done:#A8A6A0;--cv:${sty.cover};--cvi:${sty.coverInk};--cvm:${sty.coverMut};--cvl:${sty.coverLine};--cvt:${sty.coverTitle};--hw:400;--hls:-.03em}
*{box-sizing:border-box}
html{background:var(--paper)}
body{font-family:var(--bf);color:var(--ink);font-size:10.5pt;line-height:1.5;margin:0;font-variant-numeric:lining-nums;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.t-minimal *{font-weight:400!important}
h1,h2,h3,h4,p,ol,ul,dl,dd{margin:0}
h1,h2,h3,h4,.nm b,.c3 b,.st5 .l,.st5 .t,.st5 .v b,.mg .big,.qt p,.cover .ends b{font-family:var(--hf);font-weight:var(--hw);letter-spacing:var(--hls)}
.ths{font-size:28pt;line-height:1.05;margin:2mm 0 0;text-wrap:balance;overflow-wrap:break-word}
.ths.s{font-size:22pt;line-height:1.1}
h2{font-size:17pt;line-height:1.15;margin:0 0 2mm;break-after:avoid;text-wrap:balance}
h3{font-size:15pt;line-height:1.15;break-after:avoid}
h4{font-size:12pt;line-height:1.25;break-after:avoid;letter-spacing:-.015em}
.lead{font-size:12pt;line-height:1.45;color:var(--mut);margin-top:4mm}
.cap{font:400 7pt/1.4 var(--mono);letter-spacing:.11em;text-transform:uppercase;color:var(--dim)}
.tm{font-size:.42em;vertical-align:top;position:relative;top:-.15em}
.rule{border:0;border-top:.25mm solid var(--line2);margin:6mm 0}
a{color:inherit}
.pg{break-before:page}
/* обложка */
.cover{height:297mm;width:210mm;position:relative;overflow:hidden;break-after:page;background:var(--cv);color:var(--cvi);padding:11mm 18mm 15mm 20mm;display:flex;flex-direction:column}
.cover .cap{color:var(--cvm)}
.cover .hd{display:flex;gap:4mm;align-items:center;font:400 7pt/1.3 var(--mono);letter-spacing:.1em;text-transform:uppercase;color:var(--cvm);min-height:11mm}
.cover .hd b{font-weight:400;color:var(--cvi)}
.sp{flex:1}
.lgo{height:10.5mm;width:auto;max-width:55mm;object-fit:contain;display:block;flex:none}
.lgo.inv{filter:brightness(0) invert(1)}.lgo.blk{filter:brightness(0)}
.cover .ct{margin-top:50mm}
.cover h1{font-size:var(--ts,46pt);line-height:.96;letter-spacing:-.05em;margin:4mm 0 6mm;color:var(--cvt);text-wrap:balance;overflow-wrap:break-word}
.cover .ct p{font-size:15pt;line-height:1.3;letter-spacing:-.015em;color:var(--cvm);max-width:140mm}
.cover .abx{margin-top:auto}
.cover .ends{display:grid;grid-template-columns:1fr 1fr;gap:12mm;align-items:end}
.cover .ends>div:last-child{text-align:right}
.cover .ends b{display:block;font-size:28pt;line-height:1;letter-spacing:-.04em;color:var(--cvt);margin-top:1.5mm;white-space:nowrap}
.cover .ends p{font-size:9.5pt;line-height:1.4;color:var(--cvm);margin-top:1.5mm}
.cover .ln{margin-top:4mm}
.cover .ln i{display:block;height:.8mm;border-radius:.4mm;background:linear-gradient(90deg,var(--cvl),var(--cvt))}
.tk{display:grid;grid-template-columns:repeat(5,1fr);margin-top:1.6mm;font:400 6.5pt/1.3 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--cvm)}
.tk span{border-left:.25mm solid var(--cvl);padding:1mm 0 0 1.6mm}
.tk em{font-style:normal}
.cover .cf{margin-top:13mm;display:flex;align-items:flex-end;gap:6mm;font-size:9.5pt;line-height:1.5;color:var(--cvm)}
.cover .cf b{font-weight:400;color:var(--cvi)}
.cover .by{display:flex;align-items:center;gap:3.5mm;text-align:right}
.gr{display:inline-block;margin-top:2.5mm;font:400 7pt/1 var(--mono);letter-spacing:.14em;text-transform:uppercase;color:var(--cvi);border:.25mm solid var(--cvl);padding:1.3mm 2.6mm;border-radius:.8mm}
/* лист: служебное поле 34 мм, отступ 6 мм, колонка текста */
.bd{margin-left:40mm}
.mg{float:left;clear:left;width:34mm;margin-left:-40mm;font-size:8.5pt;line-height:1.45;color:var(--mut);display:grid;gap:3.5mm;overflow-wrap:break-word}
.sec,article,.xh{clear:left}
.mg .big{font-size:57pt;line-height:.82;letter-spacing:-.05em;color:var(--a);margin-left:-1mm}
.mn{display:grid;gap:.6mm}.mn b{font-weight:400;color:var(--ink)}
.wd{margin-left:-40mm}
.rn{margin:0 0 9mm -40mm;display:grid;grid-template-columns:repeat(5,1fr);background:linear-gradient(var(--line2),var(--line2)) 0 0/100% .25mm no-repeat;font:400 7pt/1.3 var(--mono);letter-spacing:.09em;text-transform:uppercase;color:var(--dim)}
.rn span{padding-top:1.8mm;border-top:.8mm solid transparent}
.rn span.on{color:var(--ink);border-top-color:var(--a)}.rn em{font-style:normal}
/* цифры */
.nm3{display:grid;grid-template-columns:repeat(var(--n,3),minmax(0,1fr));border-top:.3mm solid var(--a);border-bottom:.25mm solid var(--line2);margin-top:6mm;break-inside:avoid}
.nm{padding:3.2mm 3.5mm 3.4mm 0;display:grid;gap:.6mm;align-content:start;min-width:0}
.nm+.nm{padding-left:3.5mm;border-left:.25mm solid var(--line2)}
.nm b{font-size:var(--fs,33pt);line-height:1.05;letter-spacing:-.04em;font-variant-numeric:lining-nums tabular-nums;overflow-wrap:anywhere}
.nm b small{font-size:.36em;letter-spacing:-.01em;margin-left:.25em}
.nm span{font-size:9.5pt;line-height:1.35}
.nm em{font:400 7pt/1.4 var(--mono);font-style:normal;letter-spacing:.06em;text-transform:uppercase;color:var(--dim);margin-top:.5mm}
/* полосы: один цвет, значение у каждой строки, пунктир значит цель */
.fig{margin-top:8mm;break-inside:avoid}
.fig>.note{font-size:9pt;color:var(--mut);margin:1mm 0 3.5mm}
.hbr{display:grid;gap:2.4mm}
.hbr>div{display:grid;grid-template-columns:46mm 1fr 40mm;gap:3.5mm;align-items:center;font-size:9.5pt;line-height:1.25;break-inside:avoid}
.hbr .tr{position:relative;height:3.4mm}
.hbr .tr i{position:absolute;left:0;top:0;bottom:0;border-radius:0 1mm 1mm 0;background:var(--a)}
.hbr .tr i.g{background:none;border:.4mm dashed var(--a);border-left:0}
.hbr .tr u{position:absolute;top:-1mm;bottom:-1mm;width:.5mm;background:var(--ink)}
.hbr b{font-weight:400;font-variant-numeric:tabular-nums}
.hbr .vl{font-size:9pt}.hbr .vl span{color:var(--mut);display:block;font-size:8pt}
.vd{display:flex;gap:2mm;align-items:baseline;font-size:9.5pt;margin:1mm 0 0}.vd i{width:2.2mm;height:2.2mm;background:var(--ink);flex:none;border-radius:.4mm}
/* задачи */
.tsk{list-style:none;padding:0;counter-reset:t;display:grid;margin-top:5mm}
.tsk li{counter-increment:t;display:grid;grid-template-columns:9mm 1fr auto;gap:1mm 3mm;padding:2.4mm 0;border-top:.25mm solid var(--line2);align-items:baseline;break-inside:avoid}
.tsk li::before{content:counter(t,decimal-leading-zero);font:400 8.5pt/1 var(--mono);color:var(--dim)}
.tsk li>span{font:400 7pt/1.4 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--dim);text-align:right;max-width:52mm}
.tsk li p{color:var(--mut);font-size:9.5pt;margin-top:.6mm}
.sch{margin-top:6mm;break-inside:avoid}.sch>.hbr{margin-top:2.6mm}
.opn{margin-top:5mm;font-size:9pt}.opn th{width:34%;padding:2.2mm 4mm 2.2mm 0;vertical-align:top;text-align:left;font:inherit;color:var(--ink);text-transform:none;letter-spacing:0;border:0;border-top:.25mm solid var(--line2)}.opn td{padding:2.2mm 0;vertical-align:top;border:0;border-top:.25mm solid var(--line2);color:var(--mut)}.opn tr{break-inside:avoid}.opn p+p{margin-top:1mm}.opn i{font:400 7pt/1.4 var(--mono);letter-spacing:.08em;text-transform:uppercase;font-style:normal;color:var(--dim);margin-right:2mm;white-space:nowrap}
/* знаки: серый квадрат подписано, серое кольцо проверено, пунктир черновик, красный квадрат ждёт подписи */
.stp{display:grid;grid-template-columns:2.8mm 1fr;gap:.6mm 2mm;align-items:start}
.stp>i{width:2.6mm;height:2.6mm;border-radius:.5mm;background:var(--done);margin-top:.9mm}
.stp.w>i{background:var(--red)}
.stp.a>i{background:none;border:.65mm solid var(--done);border-radius:50%}
.stp.d>i{background:none;border:.45mm dashed var(--amb);border-radius:50%}
.stp b{font-weight:400;color:var(--ink)}
.stp span{grid-column:2;color:var(--mut)}
.stp.w span{color:var(--redt)}
.wt{border:.3mm solid var(--red);border-radius:2mm;padding:3.6mm 4.2mm;margin-top:6mm;break-inside:avoid;display:grid;gap:2mm}
.wt .stp b{font-size:11.5pt}
.hyp{border:.4mm dashed var(--amb);border-radius:1.6mm;padding:2.8mm 3.4mm;display:grid;gap:1mm;margin-top:3mm;break-inside:avoid}
.hyp .cap{color:var(--ambt)}
.qt{border-left:.8mm solid var(--a);padding:.5mm 0 .5mm 4.2mm;margin-top:6mm;break-inside:avoid}
.qt p{font-size:14pt;line-height:1.28;letter-spacing:-.02em}
.wz{display:grid;grid-template-columns:1fr 7mm 1fr;align-items:center;gap:2.6mm;margin-top:6mm;break-inside:avoid}
.wz>div{display:grid;gap:.8mm;padding:2.8mm 3.4mm;border:.25mm solid var(--line2);border-radius:1.6mm;font-size:9.5pt;align-self:stretch;align-content:start}
.wz>div:last-child{border-color:var(--a)}
.wz>s{text-decoration:none;height:.4mm;background:var(--ink);position:relative}
.wz>s::after{content:"";position:absolute;right:0;top:-1mm;border-left:1.8mm solid var(--ink);border-top:1.2mm solid transparent;border-bottom:1.2mm solid transparent}
table{border-collapse:collapse;width:100%;font-size:9.5pt;line-height:1.35}
th{font:400 7pt/1.4 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--dim);text-align:left;padding:0 2.6mm 1.6mm 0;border-bottom:.3mm solid var(--ink)}
td{padding:1.8mm 2.6mm 1.8mm 0;border-bottom:.25mm solid var(--line2);vertical-align:top}
tr{break-inside:avoid}
.nr{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap;padding-right:0}
.rsk{display:grid;grid-template-columns:1fr 1fr;gap:1mm 6mm;padding:2.4mm 0;border-top:.25mm solid var(--line2);font-size:9.5pt;break-inside:avoid}
.rsk p:last-child{color:var(--mut)}
/* пять этапов на одной странице */
.st5{display:grid;border-top:.3mm solid var(--a);margin-top:6mm}
.st5>a{display:grid;grid-template-columns:8mm 28mm 1fr 30mm;gap:3mm;padding:2.6mm 0;border-bottom:.25mm solid var(--line2);align-items:baseline;text-decoration:none;break-inside:avoid}
.st5 .l{font-size:18pt;line-height:1;color:var(--a)}
.st5 .n{font-size:9.5pt;color:var(--mut)}
.st5 .t{font-size:11pt;line-height:1.3;letter-spacing:-.01em}
.st5 .v{font-size:8.5pt;line-height:1.3;color:var(--mut)}
.st5 .v b{font-size:14pt;display:block;line-height:1.1;color:var(--ink)}
.c3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5mm;margin-top:6mm;break-inside:avoid}
.c3>div{display:grid;gap:1.2mm;align-content:start;font-size:9.5pt;line-height:1.4}
.c3 b{font-size:15pt;line-height:1.1}
.sgn{display:grid;grid-template-columns:1fr 1fr;gap:7mm;margin-top:12mm;break-inside:avoid}
.sgn>div{display:grid;gap:1mm;font-size:9.5pt}
.sgn i{display:block;height:12mm;border-bottom:.3mm solid var(--ink)}
.nxt{border:.3mm solid var(--a);border-radius:2mm;padding:4.2mm 4.8mm;display:grid;gap:2mm;margin-top:6mm;break-inside:avoid}
.nxt p{color:var(--mut)}
.nda{margin-top:6mm;font-size:8.5pt;color:var(--mut);border-top:.25mm solid var(--line2);padding-top:2.4mm;break-inside:avoid}
.nda .cap{color:var(--ink);display:block;margin-bottom:.8mm}
/* пояснения: уровни и записи */
.xh{margin-top:9mm;padding-top:3mm;border-top:.25mm solid var(--line2);break-after:avoid}
.sec{margin-top:8mm}
.sec>.mg{margin-top:.8mm}
.sec.emp{margin-top:5mm;break-inside:avoid}.sec.emp h4{color:var(--mut)}
.sg{display:inline-block;width:2.6mm;height:2.6mm;margin-right:1.6mm;vertical-align:-.2mm}
.sg.red{background:var(--red);border-radius:.5mm}.sg.yellow{border:.65mm solid var(--amb);border-radius:50%}.sg.green{background:#1E9A6B;border-radius:50%}
.sd{color:var(--mut);font-size:9pt;margin-top:1mm}
article{margin-top:5mm;padding-top:3.4mm;border-top:.25mm solid var(--line2)}
article>.mg{margin-top:.3mm}
.fl{margin-top:2.2mm;break-inside:avoid}
.mt{display:flex;flex-wrap:wrap;gap:.6mm 5mm;margin-top:1.4mm;font-size:9pt;color:var(--mut);break-after:avoid}
.mt i{font:400 7pt/1.4 var(--mono);letter-spacing:.09em;text-transform:uppercase;color:var(--dim);font-style:normal;margin-right:.8mm}
article h4{break-after:avoid}
.fl p{white-space:pre-line;overflow-wrap:break-word}
.bdg{font:400 7pt/1 var(--mono);letter-spacing:.06em;text-transform:uppercase;color:var(--a);border:.25mm solid var(--line2);padding:.6mm 1.6mm;border-radius:.8mm;vertical-align:.4mm;margin-left:1.2mm;white-space:nowrap}
.ref{color:var(--dim);font-size:7pt}
.chs{color:var(--ink)}.opt{color:var(--mut)}
/* дорожная карта и SWOT */
.gantt{table-layout:fixed;font-size:8.5pt}
.gantt td{vertical-align:middle;padding:1.2mm 1mm 1.2mm 0}
.gantt .lane{position:relative;height:4mm}
.gantt .lane .g{position:absolute;top:-1.2mm;bottom:-1.2mm;width:.2mm;background:var(--line)}
.gantt .lane .m{position:absolute;top:.5mm;width:3mm;height:3mm;transform:translateX(-50%)}
.gantt .lane span{position:absolute;white-space:nowrap}
.m.action{background:var(--a);border-radius:50%}.m.launch{background:var(--red);border-radius:.5mm}.m.checkpoint{border:.5mm solid var(--ink);border-radius:50%}.m.goal{background:var(--ink);transform:translateX(-50%) rotate(45deg)!important;border-radius:.3mm}
.keys{display:flex;gap:5mm;font-size:8.5pt;color:var(--mut);flex-wrap:wrap;margin:1mm 0 3mm}.keys i{display:inline-block;width:2.6mm;height:2.6mm;margin-right:1.5mm;vertical-align:-.2mm;position:static!important;transform:none!important}.keys i.goal{transform:rotate(45deg)!important}
.gwrap{overflow-x:auto}
.swot{display:grid;grid-template-columns:1fr 1fr;border-top:.3mm solid var(--a);margin-top:3mm}
.swot>div{padding:3.4mm 4mm 4mm 0;border-bottom:.25mm solid var(--line2);break-inside:avoid;font-size:9.5pt}
.swot>div:nth-child(even){padding-left:4mm;border-left:.25mm solid var(--line2)}
.swot .t{font-family:var(--hf);font-size:12pt;display:flex;justify-content:space-between}.swot .t span{color:var(--a)}
.swot ul{margin:1.6mm 0 0;padding-left:4mm}
.wm{position:fixed;left:0;top:0;width:100%;height:100%;display:flex;align-items:center;justify-content:center;pointer-events:none;z-index:9}
.wm span{transform:rotate(-35deg);font-size:40pt;color:color-mix(in srgb,var(--ink) 6%,transparent);white-space:nowrap;letter-spacing:.06em}
.webnav,.sw{display:none}
@media screen{
html{scroll-behavior:smooth;scroll-padding-top:70px;background:color-mix(in srgb,var(--ink) 9%,var(--paper))}
body{font-size:15px}
.webnav{display:flex;position:sticky;top:0;z-index:20;gap:14px;align-items:center;padding:9px 20px;background:color-mix(in srgb,var(--paper) 92%,transparent);backdrop-filter:blur(10px);border-bottom:1px solid var(--line2);font-size:13.5px}
.webnav .brand{display:flex;align-items:center;gap:10px;white-space:nowrap;min-width:0;flex:0 1 auto;max-width:46%}.webnav .brand>span{overflow:hidden;text-overflow:ellipsis;min-width:0}.webnav .brand>.gr{flex:none;overflow:visible}
.webnav .lgo{height:24px;max-width:130px}
.webnav .gr{margin:0;color:var(--ink);border-color:var(--line2)}
.webnav .links{display:flex;gap:4px;overflow-x:auto;scrollbar-width:none;flex:1 1 0;min-width:0}.webnav .links a:first-child{margin-left:auto}
.webnav .links a{color:var(--mut);text-decoration:none;white-space:nowrap;padding:7px 10px;border-radius:8px}
.webnav .links a:hover{color:var(--ink);background:var(--soft)}
.webnav>a.pdf{flex:none;color:var(--ink);text-decoration:none;white-space:nowrap;padding:6px 11px;border:1px solid var(--line2);border-radius:9px}
.webnav label{display:inline-flex;border:1px solid var(--line2);border-radius:9px;padding:2px;cursor:pointer;flex:none}
.webnav label span{padding:5px 10px;border-radius:7px;color:var(--mut);white-space:nowrap}
.sw:not(:checked)~.webnav label span:first-child,.sw:checked~.webnav label span:last-child{background:var(--ink);color:var(--paper)}
.sw:checked~.doc .xp{display:none}
.sw:focus-visible~.webnav label{outline:2px solid var(--a);outline-offset:2px}
.doc{max-width:900px;margin:28px auto 80px;padding:0 16px}
.doc>section,.doc>.cover{background:var(--paper);padding:52px 60px;margin:0 0 20px;border-radius:6px;box-shadow:0 0 0 1px color-mix(in srgb,var(--ink) 10%,transparent),0 24px 50px -34px rgba(0,0,0,.45)}
.doc>.cover{background:var(--cv);height:auto;min-height:760px;width:auto}
.cover .ct{margin-top:120px}.cover .abx{padding-top:60px}
.wm span{font-size:80px}
.ftw{display:flex;gap:14px;flex-wrap:wrap;justify-content:space-between;max-width:900px;margin:-50px auto 60px;padding:0 20px;font:400 10.5px/1.4 var(--mono);letter-spacing:.08em;text-transform:uppercase;color:var(--mut)}
@media (max-width:760px){
.doc{padding:0 8px;margin-top:12px}
.doc>section,.doc>.cover{padding:26px 18px}
.doc>.cover{min-height:600px}
.bd{margin-left:0}.mg{float:none;width:auto;margin:0 0 4mm;gap:2mm}.mg .big{font-size:44pt}.wd,.rn{margin-left:0}
.rn span:not(.on) em{display:none}.rn{grid-template-columns:auto repeat(4,1fr);gap:0 3mm}.rn span.on{grid-column:auto}
.ths{font-size:22pt}.ths.s{font-size:18pt}.cover h1{font-size:min(var(--ts),34pt)}
.nm3,.c3,.sgn,.swot,.rsk,.cover .ends{grid-template-columns:minmax(0,1fr)}
.cover .ends>div:last-child{text-align:left}
.nm+.nm{padding-left:0;border-left:0;border-top:1px solid var(--line2)}
.swot>div:nth-child(even){padding-left:0;border-left:0}
.hbr>div{grid-template-columns:minmax(0,1fr) 34mm}.hbr>div>:first-child{grid-column:1/-1}
.st5>a{grid-template-columns:8mm minmax(0,1fr)}.st5>a>:nth-child(n+3){grid-column:2}
.wz{grid-template-columns:minmax(0,1fr)}.wz>s{display:none}
.tsk li{grid-template-columns:9mm minmax(0,1fr)}.tsk li>span{grid-column:2;text-align:left;max-width:none}.opn th,.opn td{display:block;width:auto}.opn th{padding-bottom:0}.opn td{border-top:0;padding-top:1mm}
.tk em{display:none}
.cover .cf{flex-direction:column;align-items:flex-start}.cover .by{text-align:left;flex-direction:row-reverse}
.webnav{padding:8px 10px;gap:8px}.webnav>a.pdf{min-height:40px;display:inline-flex;align-items:center}.webnav label span{padding:9px 10px}.webnav .links{display:none}.webnav label{margin-left:auto}.webnav .brand{max-width:none;flex:1 1 0}.webnav .brand>.gr{display:none}
.gantt{min-width:640px}table.cp{min-width:560px}
}
}
@media print{.ftw{display:none}}
${L === "ar" ? RTL_CSS : ""}
${themeCss(sty)}
</style></head><body class="t-${t.key}">
${marks.platform ? `<div class="wm"><span>${e(marks.platform)}</span></div>` : ""}
<input type="checkbox" id="brief" class="sw" aria-label="${tx("Показать только выводы")}">
<nav class="webnav"><span class="brand">${logo ? `<img class="lgo${logoFx(c, false)}" src="${logo}" alt="">` : ""}<span>${e(company || m.planTitle)}</span>${marks.conf ? `<span class="gr">${tx("Конфиденциально")}</span>` : ""}</span><span class="links">${nav.map((n) => `<a href="#${n.id}">${e(n.title)}</a>`).join("")}</span>${web?.pdfHref ? `<a class="pdf" href="${e(web.pdfHref)}">${tx("Скачать PDF")}</a>` : ""}<label for="brief"><span>${tx("Подробно")}</span><span>${tx("Коротко")}</span></label></nav>
<main class="doc">${body}</main>
<div class="ftw"><span>${[marks.platform, marks.method].filter(Boolean).map(e).join(" · ")}</span><span>${e(ndaLine)}</span></div>
</body></html>`;
}

/** Тёмный логотип на тёмной обложке показываем белым, светлый на бумаге чёрным. Тон записывается при загрузке. */
function logoFx(c: Ctx, onCover: boolean) {
  const tone = c.m.brand?.logoTone;
  if (onCover) return tone === "dark" && c.sty.coverDark ? " inv" : tone === "light" && !c.sty.coverDark ? " blk" : "";
  return tone === "light" ? " blk" : "";
}

/** Отличия тем поверх общего бланка: начертания, скругления, мелочи обложки */
function themeCss(sty: Sty) {
  const k = sty.theme.key;
  if (k === "consulting") return `:root{--hls:-.012em}.t-consulting .cap,.t-consulting th{font-weight:500}`;
  if (k === "startup")
    return `:root{--hw:700;--hls:-.035em}h3,h4,.qt p,.nm b,.c3 b,.st5 .t,.st5 .v b{font-weight:600}
.nm3{border:0;gap:2.6mm}.nm,.nm+.nm{background:var(--soft);border:0;border-radius:3mm;padding:3.2mm 3.6mm}
.hbr .tr{height:3.8mm}.hbr .tr i{border-radius:1.6mm}.hyp,.nxt,.wz>div,.wt{border-radius:3mm}.tsk li::before{color:var(--a)}`;
  if (k === "premium") return `:root{--hw:500;--hls:-.012em}${sty.own ? "" : `.cover .ln i{background:linear-gradient(90deg,#8A6A3B,#E6CC9A)}`}`;
  if (k === "warm") return `:root{--hw:500;--hls:-.018em}.hyp,.nxt,.wz>div,.wt{border-radius:2.6mm}.hbr .tr i{border-radius:0 1.6mm 1.6mm 0}${sty.own ? "" : `.cover .ln i{background:var(--a)}`}`;
  return "";
}

function clip(s: string, n: number) {
  const t = (s ?? "").trim();
  return t.length > n ? t.slice(0, n - 1).trimEnd() + "…" : t;
}

const kpiNum = (v: number | null, text: string) => (v != null ? fmtNum(v) : text);

function cover(c: Ctx) {
  const { m, sty, logo, marks, full, company } = c;
  const d = m.dashboard;
  const k = d?.kpis.find((x) => (x.current != null || x.currentText) && (x.target != null || x.targetText));
  const len = m.planTitle.length;
  const ts = len <= 14 ? 72 : len <= 24 ? 58 : len <= 40 ? 44 : len <= 70 ? 34 : 26;
  const sub = full ? (m.digest?.headline ?? tx("Путь из точки A в точку B: анализ, стратегия, продукт, взаимодействие с клиентами и контроль.")) : m.conclusion && !m.conclusion.draft ? m.conclusion.headline : `${m.stageTitleRu}. ${m.question}`;
  const stages = full && c.parts.length === 5 ? c.parts.map((p) => [letterOf(p.num), p.titleRu]) : STAGES5.map(([l], i) => [l, stageName(i)]);
  const cur = full ? -1 : Number(m.stageNum) - 1;
  const ends = k
    ? `<div><div class="cap">${tx("Точка A · сейчас")}</div><b>${e(kpiNum(k.current, k.currentText))}${k.unit ? ` ${e(k.unit)}` : ""}</b><p>${e(clip(k.metric || k.goal, 90))}</p></div><div><div class="cap">${k.deadline ? tx("Точка B · к {date}", { date: e(ruDay(k.deadline)) }) : tx("Точка B · цель")}</div><b>${e(kpiNum(k.target, k.targetText))}${k.unit ? ` ${e(k.unit)}` : ""}</b></div>`
    : m.pointA || m.pointB
      ? `<div><div class="cap">${tx("Точка A · сейчас")}</div><p>${e(clip(m.pointA, 220)) || "—"}</p></div><div><div class="cap">${tx("Точка B · цель")}</div><p>${e(clip(m.pointB, 220)) || "—"}</p></div>`
      : "";
  const by = marks.tier === "agency" ? "" : `<div class="by"><div><span class="cap">${tx("Сделано по методу")}</span><br><b>${TM}</b>${marks.ver ? ` · ${tx("версия {v}", { v: e(marks.ver) })}` : ""}${marks.platform ? `<br>${e(marks.platform)}` : ""}</div>${asdicMark(marks.tier === "free" ? 56 : 30, sty.coverDark)}</div>`;
  return `<div class="cover" style="--ts:${ts}pt">
<div class="hd">${logo ? `<img class="lgo${logoFx(c, true)}" src="${logo}" alt="">` : company ? `<b>${e(company)}</b>` : ""}<span class="sp"></span><span>${e(m.preparedAt)}</span></div>
<div class="ct"><div class="cap">${full ? tx("Стратегия развития") : `${tx("Этап {l}", { l: e(letterOf(m.stageNum)) })} · ${e(m.stageTitleRu)} · ${e(m.stageTitle)}`}</div><h1>${e(m.planTitle)}</h1><p>${e(clip(sub, 220))}</p></div>
<div class="abx">${ends ? `<div class="ends">${ends}</div>` : ""}
<div class="ln"><i></i><div class="tk">${stages.map(([l, n], i) => `<span${i === cur ? ` style="color:var(--cvi)"` : ""}>${e(l)}<em> · ${e(n)}</em></span>`).join("")}</div></div></div>
<div class="cf"><div>${tx("Подготовил(а)")} <b>${e(m.preparedBy)}</b>${m.brand?.preparedFor || company ? `<br>${tx("Получатель:")} <b>${e(m.brand?.preparedFor || company)}</b>` : ""}${marks.conf ? `<br><span class="gr">${tx("Конфиденциально")}</span>` : ""}</div><span class="sp"></span>${by}</div>
</div>`;
}

/** Размер больших цифр по самой длинной из них: длинная сумма не должна вылезать из колонки шириной 132 мм */
function numFs(values: string[], cols: number) {
  const n = Math.max(...values.map((v) => v.length), 1);
  const width = (132 - cols * 3.5) / cols;
  return Math.max(12, Math.min(cols >= 4 ? 26 : 33, Math.floor(width / (n * 0.215))));
}

function nums(rows: { value: string; unit?: string; label: string; note?: string }[]) {
  const r = rows.slice(0, 4);
  if (!r.length) return "";
  return `<div class="nm3" style="--n:${r.length};--fs:${numFs(r.map((x) => x.value + (x.unit ? " " + x.unit : "")), r.length)}pt">${r.map((x) => `<div class="nm"><b>${e(x.value)}${x.unit ? `<small>${e(x.unit)}</small>` : ""}</b><span>${e(x.label)}</span>${x.note ? `<em>${e(x.note)}</em>` : ""}</div>`).join("")}</div>`;
}

const kpiRow = (k: Kpi) => ({
  value: kpiNum(k.target, k.targetText),
  unit: k.unit,
  label: clip(k.metric || k.goal, 70),
  note: [k.current != null || k.currentText ? tx("сейчас {v}", { v: kpiNum(k.current, k.currentText) }) : "", k.deadline ? tx("к {date}", { date: ruDay(k.deadline) }) : ""].filter(Boolean).join(" · "),
});

const count = (p: DocPart) => {
  const items = p.sections.flatMap((s) => s.items);
  const n = (k: string) => items.filter((it) => it.status.kind === k).length;
  return { all: items.length, signed: n("signed"), waits: n("unsigned"), drafts: n("unreviewed") };
};

const waiting = (c: Ctx) => c.parts.flatMap((p) => p.sections.flatMap((s) => s.items.filter((it) => it.status.kind === "unsigned").map((it) => ({ title: it.title, where: `${c.full ? `${letterOf(p.num)} · ${p.titleRu}, ` : ""}${s.title}` }))));



/** Вторая страница полной стратегии: главный вывод, три цифры и по одной строке на каждый этап */
function onePage(c: Ctx) {
  const { m, parts } = c;
  const d = m.dashboard;
  const g = m.digest;
  const facts = [
    d?.segment ? `<div class="mn"><span class="cap">${tx("Главный сегмент")}</span><span>${e(clip(d.segment, 160))}</span></div>` : "",
    d?.horizon ? `<div class="mn"><span class="cap">${tx("Горизонт")}</span><span>${e(d.horizon)}</span></div>` : "",
    d?.budget ? `<div class="mn"><span class="cap">${tx("Бюджет")}</span><span><b>${e(d.budget.total)}</b><br>${e(clip(d.budget.split, 140))}</span></div>` : "",
  ].join("");
  const rows = parts
    .map((p, i) => {
      const s = g?.stages.find((x) => x.key === p.key);
      const n = count(p);
      const v = s?.numbers[0] ? `<b>${e(s.numbers[0].value)}</b>${e(clip(s.numbers[0].label, 46))}` : `<b>${n.all}</b>${txn(n.all, "запись|записи|записей").replace(/^\d+\s*/, "")}${n.waits ? tx(", ждёт подписи {n}", { n: n.waits }) : ""}`;
      return `<a href="#part-${i}"><span class="l">${e(letterOf(p.num))}</span><span class="n">${e(p.titleRu)}</span><span class="t">${e(s?.actionTitle ?? p.question)}</span><span class="v">${v}</span></a>`;
    })
    .join("");
  const calls = g
    ? `<section class="pg" id="decisions"><div class="bd"><div class="mg"><div class="cap">${tx("Решения и риски")}</div><div class="mn"><span>${tx("Решения приняли и подписали ответственные люди. У каждого риска записан ответ.")}</span></div></div>
<div class="cap">${tx("Ключевые решения")}</div><h2>${tx("На чём стоит стратегия")}</h2><ol class="tsk">${g.decisions.map((x) => `<li><div>${e(x.title)}<p>${e(x.why)}</p></div></li>`).join("")}</ol>
${g.risks.length ? `<div class="cap" style="margin-top:9mm">${tx("Риски и ответ на них")}</div>${g.risks.map((x) => `<div class="rsk"><p>${e(x.risk)}</p><p>${e(x.answer)}</p></div>`).join("")}` : ""}</div></section>`
    : "";
  return `<section id="summary" class="pg"><div class="bd">
<div class="mg"><div class="cap">${tx("Коротко")}</div>${c.company ? `<div class="mn"><b>${e(c.company)}</b></div>` : ""}${facts}</div>
<div class="cap">${tx("Вся стратегия на одной странице")}</div>
<h1 class="ths${(g?.headline ?? m.planTitle).length > 90 ? " s" : ""}">${e(g?.headline ?? m.planTitle)}</h1>
${g?.subline ? `<p class="lead">${e(g.subline)}</p>` : ""}
${d?.kpis.length ? nums(d.kpis.slice(0, 3).map(kpiRow)) : `<p class="lead">${tx("Цели с цифрами ещё не подписаны.")}</p>`}
${d?.positioning ? `<div class="qt"><div class="cap">${tx("Позиционирование")}</div><p>${e(clip(d.positioning, 260))}</p></div>` : ""}
${!g && (m.pointA || m.pointB) ? `<div class="wz"><div><span class="cap">${tx("Точка A · сейчас")}</span>${e(clip(m.pointA, 320)) || tx("Не описана")}</div><s></s><div><span class="cap">${tx("Точка B · цель")}</span>${e(clip(m.pointB, 320)) || tx("Не описана")}</div></div>` : ""}
<div class="st5">${rows}</div>
</div></section>${calls}`;
}

/** Первая страница документа этапа: вывод, на чём он стоит, решения и предположения */
/** График и задачи подписанного вывода этапа: полосы одного цвета со значением у каждой, задачи с исполнителем и сроком */
function summaryExtras(x: DocSummary) {
  const max = x.chart ? Math.max(...x.chart.rows.map((r) => r.value)) : 0;
  const chart = x.chart
    ? `<div class="sch"><div class="cap">${e(x.chart.title || tx("График"))}${x.chart.unit ? ` · ${e(x.chart.unit)}` : ""}</div><div class="hbr">${x.chart.rows.map((r) => `<div><span>${e(r.label)}</span><span class="tr"><i style="width:${pct(r.value, max)}"></i></span><span class="vl"><b>${fmtNum(r.value)}</b></span></div>`).join("")}</div></div>`
    : "";
  const tasks = x.tasks.length
    ? `<div class="sch"><div class="cap">${x.tasks.length === 1 ? tx("Главная задача") : tx("Главные задачи")}</div><ol class="tsk" style="margin-top:2mm">${x.tasks.map((t) => `<li><div>${e(t.title)}</div><span>${e([t.owner, t.due ? tx("до {date}", { date: ruDay(t.due).replace(/\s*г\.$/, "") }) : ""].filter(Boolean).join(" · "))}</span></li>`).join("")}</ol></div>`
    : "";
  return chart + tasks;
}
const signedLine = (x: DocSummary) => [x.signedBy, x.signedAt].filter(Boolean).join(", ");

function conclusionPage(c: Ctx) {
  const { m } = c;
  const x = m.conclusion!;
  const sm = m.summary;
  const headline = sm?.thesis || x.headline;
  const i = Number(m.stageNum) - 1;
  return `<section id="conclusion" class="pg"><div class="bd">
<div class="rn">${STAGES5.map(([l], j) => `<span${j === i ? ` class="on"` : ""}>${l}<em> · ${stageName(j)}</em></span>`).join("")}</div>
<div class="mg"><div class="big">${e(letterOf(m.stageNum))}</div><div class="mn"><span class="cap">${tx("Этап {n} из 5", { n: e(m.stageNum) })}</span><span>${e(m.stageTitle)}</span></div><div class="mn"><span class="cap">${tx("Вопрос этапа")}</span><span>${e(m.question)}</span></div>
<div class="stp${sm ? "" : x.draft ? " w" : ""}"><i></i><b>${sm || !x.draft ? tx("Вывод подписан") : tx("Вывод не подписан")}</b><span>${e(sm ? signedLine(sm) : (x.signed ?? tx("Пока это материалы к выводу, а не вывод.")))}</span></div></div>
<div class="cap">${tx("Вывод этапа")} · ${e(sm ? m.stageTitleRu : x.kicker)}</div>
<h1 class="ths${headline.length > 90 ? " s" : ""}">${e(headline)}</h1>
${sm ? (sm.takeaway ? `<p class="lead">${e(sm.takeaway)}</p>` : "") : x.statement ? `<p class="lead">${e(clip(x.statement, 700))}</p>` : ""}
${nums((sm?.numbers.length ? sm.numbers : x.stats).map((s) => ({ value: s.value, label: s.label })))}
${sm ? summaryExtras(sm) : ""}
${x.check ? `<div class="fl"><span class="cap">${tx("Проверка фактов и противоречий")}</span><p>${e(x.check)}</p></div>` : ""}
${x.decisions.length ? `<div class="cap" style="margin-top:8mm">${tx("Решения, которые подписал человек")}</div><ol class="tsk" style="margin-top:2mm">${x.decisions.map((q) => `<li><div>${e(q.title)}<p>${e(clip(q.text, 300))}</p></div><span>${e(q.by)}</span></li>`).join("")}</ol>` : ""}
${x.assumptions.map((a) => `<div class="hyp"><span class="cap">${tx("Принято без доказательств, причина записана")}</span><p>${e(clip(a, 300))}</p></div>`).join("")}
</div></section>`;
}

/** Мини-график факта по сверкам Контроля: линия факта и пунктир цели */
export function spark(k: Kpi, w = 150, h = 34) {
  const f = k.facts ?? [];
  if (f.length < 2 || k.target == null) return "";
  const vals = [...f.map((x) => x.value), k.target, k.current ?? k.target];
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const y = (v: number) => (hi === lo ? h / 2 : h - 3 - ((v - lo) / (hi - lo)) * (h - 6));
  const x = (i: number) => 2 + (i / (f.length - 1)) * (w - 4);
  const pts = f.map((p, i) => `${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(" ");
  return `<svg class="facts" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><line x1="0" x2="${w}" y1="${y(k.target)}" y2="${y(k.target)}" stroke="var(--ink)" stroke-width=".8" stroke-dasharray="3 2"/><polyline points="${pts}" fill="none" stroke="var(--a)" stroke-width="1.6"/></svg>`;
}

const r1 = (n: number) => fmtNum(n >= 100 ? Math.round(n) : Math.round(n * 10) / 10);
const pct = (v: number, max: number, min = 0.6) => `${Math.max(min, Math.min(100, (v / (max || 1)) * 100)).toFixed(1)}%`;

/** Страницы с цифрами: расчёт цели, цели от A к B, дорожная карта и SWOT. Один цвет, значение у каждой строки. */
function figures(d: Dashboard) {
  const f = d.funnel;
  const numsK = d.kpis.filter((k) => k.target != null);
  const funnel = f
    ? `<div class="fig"><h2>${tx("Что нужно, чтобы прийти к {sum}", { sum: money(f.revenue, f.currency) })}</h2><p class="note">${tx("Расчёт цели на {n} мес.: от дохода к продажам, заявкам и обращениям. Длина полосы показывает объём в месяц.", { n: fmtNum(f.months) })}</p>
<div class="hbr">${f.steps.map((x) => `<div><span>${e(x.label)}</span><span class="tr"><i style="width:${pct(x.month, Math.max(...f.steps.map((s) => s.month)))}"></i></span><span class="vl"><b>${r1(x.month)}</b> ${tx("в месяц")}<span>${tx("{n} в день", { n: r1(x.day) })}</span></span></div>`).join("")}</div>
<p class="vd"><i></i>${e(f.verdictText)}</p></div>`
    : "";
  const goals = numsK.length
    ? `<div class="fig"><h2>${tx("Цели: где мы и куда идём")}</h2><p class="note">${tx("Сплошная полоса: точка A. Пунктир: цель. Чёрная отметка: факт последней сверки.")}</p><div class="hbr">${numsK
        .map((k) => {
          const fact = k.facts?.[k.facts.length - 1];
          const max = Math.max(k.target!, k.current ?? 0, fact?.value ?? 0) * 1.04;
          return `<div><span>${e(clip(k.metric || k.goal, 60))}</span><span class="tr"><i class="g" style="width:${pct(k.target!, max)}"></i>${k.current != null ? `<i style="width:${pct(k.current, max)}"></i>` : ""}${fact ? `<u style="left:${pct(fact.value, max, 0)}"></u>` : ""}</span><span class="vl"><b>${k.current != null ? fmtNum(k.current) : "—"} → ${fmtNum(k.target!)}</b> ${e(k.unit)}<span>${fact ? tx("факт {v} на {date}", { v: fmtNum(fact.value), date: e(ruDay(fact.date)) }) : k.deadline ? tx("к {date}", { date: e(ruDay(k.deadline)) }) : ""}</span></span></div>`;
        })
        .join("")}</div></div>`
    : "";
  const sw = d.swot;
  const hasSwot = sw.strengths.length + sw.weaknesses.length + sw.opportunities.length + sw.threats.length > 0;
  return `<section id="charts" class="pg xp"><div class="cap">${tx("Цифры")}</div>${funnel}${goals}${gantt(d)}
${hasSwot ? `<div class="fig"><h2>SWOT</h2><p class="note">${tx("Сильные и слабые стороны из анализа компании, возможности и угрозы из анализа рынка. Только проверенные записи.")}</p><div class="swot">${quad(tx("Сильные стороны"), "S", sw.strengths)}${quad(tx("Слабые стороны"), "W", sw.weaknesses)}${quad(tx("Возможности"), "O", sw.opportunities)}${quad(tx("Угрозы"), "T", sw.threats)}</div></div>` : ""}
</section>`;
}

function quad(t: string, l: string, xs: string[]) {
  return `<div><div class="t">${t}<span>${l}</span></div>${xs.length ? `<ul>${xs.slice(0, 8).map((x) => `<li>${e(x)}</li>`).join("")}</ul>` : `<p class="sd">${tx("Нет проверенных записей")}</p>`}</div>`;
}

function gantt(d: Dashboard) {
  if (!d.range || !d.timeline.length) return "";
  const from = new Date(d.range.from);
  const to = new Date(d.range.to);
  const start = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), 1);
  const endD = new Date(Date.UTC(to.getUTCFullYear(), to.getUTCMonth() + 1, 1));
  const span = endD.getTime() - start || 1;
  const months: Date[] = [];
  for (let t = new Date(start); t < endD; t = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 1))) months.push(t);
  const step = Math.ceil(months.length / (L === "ar" ? 6 : 12));
  const pos = (iso: string) => Math.max(0, Math.min(100, ((new Date(iso).getTime() - start) / span) * 100));
  const grid = months.map((mm) => `<i class="g" style="left:${pos(mm.toISOString()).toFixed(2)}%"></i>`).join("");
  const rows = d.timeline.slice(0, 28);
  const head = months
    .map((mm, i) => (i % step === 0 ? `<span style="left:${pos(mm.toISOString()).toFixed(2)}%">${mm.toLocaleDateString(L === "ru" ? "ru-RU" : L === "ar" ? "ar-u-nu-latn" : "en-GB", { month: "short", timeZone: "UTC" }).replace(".", "")}${mm.getUTCMonth() === 0 || i === 0 ? " " + String(mm.getUTCFullYear()).slice(2) : ""}</span>` : ""))
    .join("");
  return `<div class="fig" style="break-inside:auto"><h2>${tx("Дорожная карта")}</h2>
<div class="keys"><span><i class="m action"></i>${tx("Действие")}</span><span><i class="m launch"></i>${tx("Запуск, решает человек")}</span><span><i class="m checkpoint"></i>${tx("Контрольная точка")}</span><span><i class="m goal"></i>${tx("Срок цели")}</span></div>
<div class="gwrap"><table class="gantt"><colgroup><col style="width:36%"><col style="width:14%"><col></colgroup>
<tr><th>${tx("Что")}</th><th>${tx("Кто")}</th><th><div class="lane" style="height:3mm">${head}</div></th></tr>
${rows.map((r) => `<tr><td>${e(clip(r.label, 70))}</td><td style="color:var(--mut)">${e(r.owner ?? "")}</td><td><div class="lane">${grid}<i class="m ${r.kind}" title="${e(r.label)} · ${e(ruDay(r.date))}" style="left:${pos(r.date).toFixed(2)}%"></i></div></td></tr>`).join("")}
</table></div>${d.timeline.length > rows.length ? `<p class="sd">${tx("Показаны первые {n} из {all}. Полный список в главах ниже.", { n: rows.length, all: d.timeline.length })}</p>` : ""}</div>`;
}

/** Глава: страница вывода этапа, ниже пояснения по уровням */
function part(c: Ctx, p: DocPart, i: number) {
  const g = c.m.digest?.stages.find((x) => x.key === p.key);
  const n = count(p);
  const cur = Number(p.num) - 1;
  const computed = [
    { value: String(n.all), label: txn(n.all, "запись на этапе|записи на этапе|записей на этапе").replace(/^\d+\s*/, "") },
    { value: String(n.signed), label: txn(n.signed, "решение подписал человек|решения подписал человек|решений подписал человек").replace(/^\d+\s*/, "") },
    { value: String(n.waits + n.drafts), label: n.waits + n.drafts ? tx("ждут проверки или подписи") : tx("черновиков и неподписанных решений нет") },
  ];
  const waits = p.sections.flatMap((s) => s.items.filter((it) => it.status.kind === "unsigned").map((it) => it.title));
  const sm = p.summary;
  const title = sm?.thesis || (g?.actionTitle ?? p.titleRu);
  const numbers = sm?.numbers.length ? sm.numbers : g?.numbers.length ? g.numbers : null;
  const head = c.full
    ? `<div class="rn">${STAGES5.map(([l], j) => `<span${j === cur ? ` class="on"` : ""}>${l}<em> · ${stageName(j)}</em></span>`).join("")}</div>
<div class="mg"><div class="big">${e(letterOf(p.num))}</div><div class="mn"><span class="cap">${tx("Этап {n} из 5", { n: e(p.num) })}</span><span>${e(p.title)}</span></div><div class="mn"><span class="cap">${tx("Вопрос этапа")}</span><span>${e(p.question)}</span></div>${g || sm ? `<div class="mn"><span class="cap">${tx("Записей")}</span><span>${tx("{n}, подписано решений {s}", { n: n.all, s: n.signed })}</span></div>` : ""}${sm ? `<div class="stp"><i></i><b>${tx("Вывод подписан")}</b><span>${e(signedLine(sm))}</span></div>` : ""}</div>
<div class="cap">${tx("Вывод этапа")} · ${e(p.titleRu)}</div>
<h1 class="ths${title.length > 90 ? " s" : ""}">${e(title)}</h1>
${nums(numbers ? numbers.map((x) => ({ value: x.value, label: x.label })) : computed)}
<p class="lead">${e(sm?.takeaway || (g?.takeaway ?? p.question))}</p>
${sm ? summaryExtras(sm) : ""}
${waits.length ? `<div class="wt">${waits.slice(0, 3).map((w) => `<div class="stp w"><i></i><b>${tx("Ждёт подписи: {t}", { t: e(w) })}</b></div>`).join("")}${waits.length > 3 ? `<span class="sd">${tx("И ещё {n}.", { n: waits.length - 3 })}</span>` : ""}</div>` : ""}
<div class="cap xh xp">${tx("Пояснение")}</div>`
    : `<div class="cap">${tx("Пояснение")} · ${e(p.titleRu)}</div><h2>${e(p.question)}</h2>`;
  return `<section class="pg p${i}" id="part-${i}"><div class="bd">${head}<div class="xp">${p.sections.map(sectionHtml).join("")}</div></div></section>`;
}

function sectionHtml(s: DocSection) {
  const sign = `<div class="mg"><span><i class="sg ${e(s.mode)}"></i>${e(s.modeLabel)}</span></div>`;
  // Пустой уровень занимает одну строку: что не заполнено, перечислено в приложении
  if (!s.items.length) return `<div class="sec emp">${sign}<h4>${e(s.title)}</h4><p class="sd">${tx("Записей пока нет.")}</p></div>`;
  return `<div class="sec">${sign}<h3>${e(s.title)}</h3><p class="sd">${e(s.description)}</p>${s.items.map(itemHtml).join("")}</div>`;
}

const ST: Record<DocItem["status"]["kind"], [string, string]> = { signed: ["", "Подписано"], approved: [" a", "Проверено"], unreviewed: [" d", "Черновик"], unsigned: [" w", "Ждёт подписи"] };


function itemHtml(it: DocItem) {
  const [cls, label] = ST[it.status.kind] ?? ST.approved;
  const refs = [...new Set(it.fields.flatMap((f) => f.refs))].sort((a, b) => a - b);
  // Короткие поля идут одной строкой под заголовком, длинные читаются абзацами: запись не растягивается в анкету
  const short = it.fields.filter((f) => f.short);
  const long = it.fields.filter((f) => !f.short);
  return `<article><div class="mg"><div class="stp${cls}"><i></i><b>${tx(label)}</b><span>${e(it.status.text)}</span></div>${refs.length ? `<div class="mn"><span class="cap">${tx("Источники")}</span><span>${refs.map((n) => `[${n}]`).join(" ")}</span></div>` : ""}</div>
<h4>${e(it.title)}${it.badge ? `<span class="bdg">${e(it.badge)}</span>` : ""}</h4>
${short.length ? `<p class="mt">${short.map((f) => `<span><i>${e(f.label)}</i> ${e(f.value)}</span>`).join("")}</p>` : ""}
${long.map((f) => `<div class="fl"><span class="cap">${e(f.label)}</span><p>${e(f.value)}${f.refs.map((n) => `<sup class="ref">[${n}]</sup>`).join("")}</p></div>`).join("")}
${it.options?.length ? `<div class="fl"><span class="cap">${tx("Рассмотренные варианты")}</span><p>${it.options.map((o) => (o.chosen ? `<span class="chs">${e(o.title)} ${tx("(выбран)")}</span>` : `<span class="opt">${e(o.title)}</span>`)).join("; ")}</p></div>` : ""}</article>`;
}

/** Последняя страница: ближайшие шаги, что ждёт подписи, следующий этап и подписи сторон */
function finalPage(c: Ctx) {
  const { m, marks, full, company } = c;
  const b = m.brand;
  const today = new Date().toISOString().slice(0, 10);
  const tl = [...(m.dashboard?.timeline ?? [])].sort((x, y) => x.date.localeCompare(y.date));
  const ahead = tl.filter((r) => r.date >= today);
  const steps = (ahead.length ? ahead : tl.slice(-3)).slice(0, 3).map((r) => ({ label: r.label, meta: [r.owner, tx("до {date}", { date: ruDay(r.date) })].filter(Boolean).join(" · ") }));
  if (!steps.length) m.outstanding.slice(0, 3).forEach((o) => steps.push({ label: o, meta: "" }));
  const waits = waiting(c);
  const i = Number(m.stageNum);
  const nextStage = !full && i >= 1 && i < 5 ? { l: STAGES5[i][0], n: stageName(i), q: tx(NEXT_Q[i]) } : null;
  const head = tx(steps.length === 3 ? "Три ближайших шага" : steps.length === 2 ? "Два ближайших шага" : steps.length === 1 ? "Ближайший шаг" : "Что дальше");
  const nxt = nextStage
    ? `<div class="nxt"><div class="cap">${tx("Следующий этап")}</div><h3>${nextStage.l} · ${e(nextStage.n)}: ${e(nextStage.q.replace(/[?؟]$/, "").toLowerCase())}</h3><p>${tx("Результат следующего этапа добавится в этот же документ, выводы снова будут стоять сверху.")}</p></div>`
    : full
      ? `<div class="nxt"><div class="cap">${tx("После запуска")}</div><h3>C · ${tx("Контроль: сверяем план и факт")}</h3><p>${tx("Раз в выбранный срок факт по каждой цели вносится в систему. Если цель отстаёт, решение возвращается на подпись ответственному.")}</p></div>`
      : "";
  return `<section id="next" class="pg"><div class="bd">
<div class="mg"><div class="cap">${tx("Финал")}</div><div class="mn">${company ? `<b>${e(company)}</b>` : ""}<span>${e(m.preparedBy)}${b?.contact ? `<br>${e(b.contact).replace(/\n/g, "<br>")}` : ""}</span></div>
<div class="mn"><span class="cap">${tx("Версия")}</span><span>${e(m.preparedAt)}${marks.method ? `<br>${e(marks.method).replace("ASDIC™", TM)}` : ""}</span></div>
<div class="mn"><span class="cap">${tx("Проверка")}</span><span>${m.conclusion?.check ? e(clip(m.conclusion.check, 160)) : m.outstanding.length ? tx("Не закрыто пунктов метода: {n}. Список в приложении.", { n: m.outstanding.length }) : tx("Все пункты метода закрыты.")}</span></div></div>
<div class="cap">${tx("Что дальше")}</div>
<h1 class="ths">${head}</h1>
${steps.length ? `<ol class="tsk">${steps.map((s) => `<li><div>${e(clip(s.label, 160))}</div>${s.meta ? `<span>${e(s.meta)}</span>` : ""}</li>`).join("")}</ol>` : `<p class="lead">${tx("Действия с датами ещё не заданы. Добавьте их на этапе «Взаимодействие», и они появятся здесь.")}</p>`}
${waits.length ? `<div class="wt">${waits.slice(0, 3).map((w) => `<div class="stp w"><i></i><b>${tx("Ждёт подписи: {t}", { t: e(w.title) })}</b><span>${e(w.where)}</span></div>`).join("")}${waits.length > 3 ? `<span class="sd">${txn(waits.length - 3, "И ещё {n} решение.|И ещё {n} решения.|И ещё {n} решений.")}</span>` : ""}</div>` : ""}
${nxt}
<div class="sgn"><div><i></i><span>${e(m.preparedBy)}${b?.companyName ? `, ${e(b.companyName)}` : ""}</span><span class="cap">${tx("Дата и подпись")}</span></div><div><i></i><span>${e(b?.preparedFor || tx("Заказчик"))}</span><span class="cap">${tx("Дата и подпись")}</span></div></div>
${marks.conf ? `<div class="nda"><span class="cap">${tx("Конфиденциально")}</span>${e(b?.ndaText || tx(DEFAULT_NDA))}</div>` : ""}
<p class="nda" style="border:0;padding-top:0">${tx("Решения на ключевых уровнях приняли и подписали ответственные люди. Цифры целей плановые, факт сверяется на этапе «Контроль». Документ не является гарантией результата.")}</p>
</div></section>`;
}

/** Приложение «Не закрыто»: строки вида «Уровень: что именно» собираем по уровням, чтобы 58 пунктов занимали страницу, а не четыре. */
function openHtml(list: string[]): string {
  const groups = new Map<string, { sign: string[]; check: string[]; rest: string[] }>();
  for (const line of list) {
    const cut = line.indexOf(": ");
    const head = cut > 0 ? line.slice(0, cut) : tx("Общее");
    const body = cut > 0 ? line.slice(cut + 2) : line;
    const g = groups.get(head) ?? { sign: [], check: [], rest: [] };
    const ns = tx(" не подписано");
    const nc = tx(" не проверено человеком");
    if (body.endsWith(ns)) g.sign.push(body.slice(0, -ns.length));
    else if (body.endsWith(nc)) g.check.push(body.slice(0, -nc.length));
    else g.rest.push(body);
    groups.set(head, g);
  }
  const row = (label: string, xs: string[]) => (xs.length ? `<p><i>${label} · ${xs.length}</i>${xs.map(e).join("; ")}</p>` : "");
  return `<table class="opn">${[...groups].map(([head, g]) => `<tr><th>${e(head)}</th><td>${row(tx("Ждёт подписи"), g.sign)}${row(tx("Не проверено"), g.check)}${g.rest.map((x) => `<p>${e(x.charAt(0).toUpperCase() + x.slice(1))}</p>`).join("")}</td></tr>`).join("")}</table>`;
}

function sourcesBlock(m: DocModel) {
  return `<section id="sources" class="pg xp"><div class="cap">${tx("Приложение")}</div><h2>${tx("Источники")}</h2><p class="sd" style="margin-bottom:4mm">${tx("Каждая цитата в документе сверена с текстом источника.")}</p><table><tr><th>${tx("Источник")}</th><th>${tx("Где использован")}</th></tr>${m.sources
    .map((s) => `<tr><td>[${s.n}] ${s.url ? `<a href="${e(s.url)}">${e(s.title)}</a>` : e(s.title)}</td><td>${s.citedBy.map(e).join("<br>")}</td></tr>`)
    .join("")}</table></section>`;
}

/** Глубокая стратегия: юнит-экономика, каналы, сценарии, бенчмарки и контент-план */
function deepSection(x: DeepBlocks) {
  const blocks: string[] = [];
  if (x.unit)
    blocks.push(`<div class="fig"><h2>${tx("Юнит-экономика")}${x.unit.name ? `: ${e(x.unit.name)}` : ""}</h2><p class="note">${tx("Сколько приносит один клиент и сколько стоит его привлечь.")}</p>
${nums(x.unit.cards.map((q) => ({ value: q.value, label: q.label })))}<p class="vd" style="margin-top:3mm"><i></i>${e(x.unit.verdictText)}</p></div>`);
  if (x.channels) {
    const max = Math.max(...x.channels.rows.map((q) => q.leads));
    const cc = x.channels.currency;
    const total = x.channels.rows.reduce((a, q) => a + q.budget, 0);
    const leads = x.channels.rows.reduce((a, q) => a + q.leads, 0);
    blocks.push(`<div class="fig"><h2>${tx("Бюджет по каналам и прогноз заявок")}</h2><p class="note">${tx("Всего {sum} в месяц, около {n} заявок. Длина полосы показывает заявки в месяц.", { sum: money(Math.round(total), cc), n: r1(leads) })}</p>
<div class="hbr">${x.channels.rows.map((q) => `<div><span>${e(q.channel)}</span><span class="tr"><i style="width:${pct(q.leads, max)}"></i></span><span class="vl"><b>${r1(q.leads)}</b> ${tx("заявок")}${q.sales != null ? `, ${tx("{n} продаж", { n: r1(q.sales) })}` : ""}<span>${tx("{sum} в мес.", { sum: money(Math.round(q.budget), cc) })}</span></span></div>`).join("")}</div></div>`);
  }
  if (x.scenarios) {
    const sc = x.scenarios;
    const max = Math.max(sc.base, ...sc.rows.map((s) => s.leadsDay)) * 1.04;
    const row = (name: string, v: number, note = "") => `<div><span>${e(name)}</span><span class="tr"><i style="width:${pct(v, max)}"></i><u style="left:${pct(sc.base, max, 0)}"></u></span><span class="vl"><b>${r1(v)}</b> ${tx("заявок в день")}${note ? `<span>${e(clip(note, 90))}</span>` : ""}</span></div>`;
    blocks.push(`<div class="fig"><h2>${tx("Сценарии «что если»")}</h2><p class="note">${tx("Сколько заявок в день нужно для той же цели при другой цене или конверсии. Чёрная отметка: базовый расчёт.")}</p>
<div class="hbr">${row(tx("Базовый расчёт"), sc.base)}${sc.rows.map((s) => row(s.name, s.leadsDay, s.comment)).join("")}</div></div>`);
  }
  if (x.benchmarks?.length)
    blocks.push(`<div class="fig"><h2>${tx("Бенчмарки ниши")}</h2><table style="margin-top:3mm"><tr><th>${tx("Показатель")}</th><th>${tx("В нише")}</th><th>${tx("У нас")}</th></tr>${x.benchmarks.map((q) => `<tr><td>${e(q.metric)}</td><td>${e(q.niche)}</td><td>${e(q.ours || "—")}</td></tr>`).join("")}</table></div>`);
  if (x.content?.length)
    blocks.push(`<div class="fig" style="break-inside:auto"><h2>${tx("Контент-план на 90 дней")}</h2><div class="gwrap"><table class="cp" style="margin-top:3mm"><tr><th>${tx("Неделя")}</th><th>${tx("Тема")}</th><th>${tx("Канал")}</th><th>${tx("Формат")}</th><th>${tx("Призыв")}</th></tr>${x.content
      .map((q) => `<tr><td style="white-space:nowrap">${e(q.week)}</td><td>${e(q.topic)}</td><td>${e(q.channel)}</td><td>${e(q.format)}</td><td>${e(q.cta)}</td></tr>`)
      .join("")}</table></div></div>`);
  return `<section id="economics" class="pg xp"><div class="cap">${tx("Глубокая стратегия")}</div>${blocks.join("")}</section>`;
}
