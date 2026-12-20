/** Темы оформления выгрузки. Все шрифты бесплатные (Google Fonts, OFL), с кириллицей. */
export type ThemeKey = "consulting" | "startup" | "premium" | "minimal" | "warm";

export interface Theme {
  key: ThemeKey;
  label: string;
  hint: string;
  /** Акцент, если клиент не задал свой цвет и нет утверждённого фирменного стиля */
  accent: string;
  head: string;
  body: string;
  /** Бумага и чернила листа */
  paper: string;
  ink: string;
  mut: string;
  dim: string;
  line: string;
  line2: string;
  /** Обложка: фон, текст, второй текст, линии и цвет названия */
  cover: string;
  coverInk: string;
  coverMut: string;
  coverLine: string;
  coverTitle: string;
}

const INK = { ink: "#0B0B0C", mut: "#4B4B52", dim: "#6B6B72", line: "#DEDCD7", line2: "#C2C0BA" };
const DARK = { coverInk: "#EDEDEF", coverMut: "#B4B4BC", coverLine: "#3A3A40", coverTitle: "#EDEDEF" };
const ON_COLOUR = { coverInk: "#FFFFFF", coverMut: "rgba(255,255,255,.88)", coverLine: "rgba(255,255,255,.42)", coverTitle: "#FFFFFF" };

export const THEMES: Theme[] = [
  { key: "minimal", label: "Минимализм", hint: "Один шрифт, много воздуха, чёрная обложка. Вид по умолчанию.", accent: "#141414", head: "SG", body: "SG", paper: "#F6F5F2", ...INK, cover: "#0A0A0B", ...DARK },
  { key: "consulting", label: "Строгий консалтинг", hint: "Засечки в заголовках, тёмно-синий, белая бумага. Для совета директоров и банка.", accent: "#1f3a5f", head: "PT Serif", body: "Inter", paper: "#FFFFFF", ...INK, cover: "#14263F", coverInk: "#FFFFFF", coverMut: "#C5D0E0", coverLine: "#3D5680", coverTitle: "#FFFFFF" },
  { key: "startup", label: "Современный стартап", hint: "Скруглённые плитки, яркий акцент, жирные заголовки. Для инвестора и команды.", accent: "#5b4cf0", head: "Manrope", body: "Manrope", paper: "#FFFFFF", ...INK, cover: "#5b4cf0", ...ON_COLOUR },
  { key: "premium", label: "Премиум", hint: "Чёрная обложка с золотом, элегантные заголовки. Для партнёров и первых лиц.", accent: "#8a6a3b", head: "Playfair Display", body: "Inter", paper: "#F8F5EF", ...INK, cover: "#0B0B0C", ...DARK, coverTitle: "#E6CC9A" },
  { key: "warm", label: "Тёплый", hint: "Мягкие засечки, кремовая бумага и светлая обложка. Удобно печатать в офисе.", accent: "#80421a", head: "Lora", body: "Golos Text", paper: "#FBF6EC", ink: "#2A1D12", mut: "#5A4636", dim: "#7A6553", line: "#E8DDCB", line2: "#D3C4AC", cover: "#F3E9D8", coverInk: "#2A1D12", coverMut: "#5A4636", coverLine: "#D3C4AC", coverTitle: "#80421a" },
];

export const THEME_KEYS = THEMES.map((t) => t.key) as string[];
export const themeOf = (key: string | null | undefined): Theme => THEMES.find((t) => t.key === key) ?? THEMES[0];
/** Цвета, которые раньше были акцентами тем: в старых документах это «цвет темы», а не свой цвет */
export const THEME_ACCENTS = ["#141414", "#b08d57", ...THEMES.map((t) => t.accent)];

/** Готовые оттенки для своего цвета: одна яркость и насыщенность, меняется только тон. Красного и жёлтого нет: они заняты знаками. */
export const ACCENT_RAMP: { hex: string; name: string }[] = [
  { hex: "#833B46", name: "Бордовый" },
  { hex: "#80421A", name: "Терракотовый" },
  { hex: "#724E00", name: "Охра" },
  { hex: "#495E16", name: "Оливковый" },
  { hex: "#17653C", name: "Зелёный" },
  { hex: "#006566", name: "Морской" },
  { hex: "#085B87", name: "Синий" },
  { hex: "#40518D", name: "Индиго" },
  { hex: "#624581", name: "Фиолетовый" },
  { hex: "#7D3B5D", name: "Сливовый" },
];

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const lin = (v: number) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
export const luminance = (hex: string) => {
  const [r, g, b] = rgb(hex).map(lin);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contrast = (a: string, b: string) => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/** Слишком светлый свой цвет затемняем, пока текст и линии этого цвета не читаются на бумаге (4,5 к 1) */
export function guardAccent(hex: string, paper = "#F6F5F2"): string {
  if (!/^#[0-9a-f]{6}$/i.test(hex)) return "#141414";
  let c = rgb(hex);
  const out = () => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
  for (let i = 0; i < 60 && contrast(out(), paper) < 4.5; i++) c = c.map((v) => v * 0.94);
  return out();
}
