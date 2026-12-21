import { NextResponse, type NextRequest } from "next/server";
import { isTranslated, langOf, splitLocale } from "@/i18n/core";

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
    const saved = req.cookies.get("lang")?.value;
    if (pathname !== "/") {
      // Кабинет: адрес один на все языки, язык берём из выбора человека. Чужой заголовок x-lang не пропускаем.
      const headers = new Headers(req.headers);
      headers.delete("x-lang");
      const want = langOf(pathname, saved);
      if (want !== "ru") headers.set("x-lang", want);
      return NextResponse.next({ request: { headers } });
    }
    // Главная без приставки: выбранный раньше язык, иначе язык браузера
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

// Вторая строка = переведённые страницы кабинета, тот же список, что CABINET в src/i18n/core.ts
export const config = {
  matcher: ["/", "/en", "/en/:path*", "/ar", "/ar/:path*", "/home", "/plans", "/clients", "/clients/:name", "/settings", "/start", "/plans/:id", "/plans/:id/:stage", "/plans/:id/:stage/summary", "/plans/:id/items/:item", "/plans/:id/items/:item/edit", "/plans/:id/s/:section/new", "/plans/:id/items/:item/ai", "/plans/:id/s/:section/ai", "/plans/:id/ops/:op", "/plans/:id/decide/:op/:conflict", "/surveys", "/surveys/:id", "/surveys/:id/:tab", "/surveys/:id/r/:rid", "/calc", "/calc/save", "/visuals", "/content", "/laws", "/team", "/billing"],
};
