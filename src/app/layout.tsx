import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Space Grotesk 2.000 с кириллицей (SIL OFL 1.1), шрифт брендбука ASDIC™ и сайта SWISSIN.
// В этой сборке обрезано место над заглавными буквами, из-за чего текст в кнопках стоял на 2 px выше середины.
// Метрики возвращают исходные значения шрифта, и текст встаёт по центру.
const grotesk = localFont({
  src: "../fonts/SpaceGrotesk-Regular.woff2",
  weight: "400",
  variable: "--font-grotesk",
  display: "swap",
  declarations: [
    { prop: "ascent-override", value: "98%" },
    { prop: "descent-override", value: "29%" },
    { prop: "line-gap-override", value: "0%" },
  ],
});

export const metadata: Metadata = {
  title: "ASDIC™ · путь из точки A в точку B",
  description: "Платформа для прохождения методики ASDIC™ с помощью ИИ",
};

// Тема ставится до первой отрисовки, чтобы страница не мигала: тёмная, светлая или как в системе.
const THEME_SCRIPT = `(function(){try{var t=localStorage.getItem("theme");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: light)").matches&&t==="system"?"light":"dark"}document.documentElement.dataset.theme=t}catch(e){}})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={grotesk.variable} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
