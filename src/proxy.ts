import { NextResponse, type NextRequest } from "next/server";
import { isTranslated, splitLocale } from "@/i18n/core";

const YEAR = 60 * 60 * 24 * 365;

/** Первый приход на главную: язык браузера. Русский остаётся, если он есть в списке языков человека. */
function fromBrowser(header: string | null): "en" | "ar" | null {
  const langs = (header ?? "")
    .split(",")
    .map((x) => x.trim().split(";")[0].slice(0, 2).toLowerCase())
    .filter(Boolean);
  if (!langs.length || langs.includes("ru")) return null;
  const first = langs.find((l) => l === "en" || l === "ar");
  return first === "ar" ? "ar" : first === "en" ? "en" : null;
}

/**
 * Языки в адресе: /en/… и /ar/… показывают ту же страницу на другом языке.
 * Страница узнаёт язык по заголовку x-lang, а не по своей папке, поэтому маршруты остаются на месте.
 */
export function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const { lang, path } = splitLocale(pathname);

  if (lang === "ru") {
    // Главная без приставки: выбранный раньше язык, иначе язык браузера
    const saved = req.cookies.get("lang")?.value;
    const want = saved === "en" || saved === "ar" ? saved : saved === "ru" ? null : fromBrowser(req.headers.get("accept-language"));
    if (!want) return NextResponse.next();
    const url = req.nextUrl.clone();
    url.pathname = `/${want}`;
    return NextResponse.redirect(url);
  }

  const url = req.nextUrl.clone();
  url.pathname = path;
  // Страница ещё не переведена: показываем её по обычному адресу, на русском
  if (!isTranslated(path)) return NextResponse.redirect(url);

  const headers = new Headers(req.headers);
  headers.set("x-lang", lang);
  const res = NextResponse.rewrite(url, { request: { headers } });
  res.cookies.set("lang", lang, { path: "/", maxAge: YEAR, sameSite: "lax" });
  return res;
}

export const config = { matcher: ["/", "/en", "/en/:path*", "/ar", "/ar/:path*"] };
