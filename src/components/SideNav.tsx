"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/i18n/client";
import { SHELL } from "@/i18n/dict/shell";
import { MarkSmall } from "./Mark";

/** Пункты подменю под ASDIC™, когда открыт план: этапы и рабочие разделы */
export type NavSub = { href: string; label: string; pre?: string; badge?: string; sign?: "red" | "yellow" | "green" | "done"; exact?: boolean; locked?: boolean };

export type NavData = {
  /** Консультант видит «Клиенты», остальные «Мои планы» */
  consultant: boolean;
  /** Компания с отделом маркетинга видит «Команду» */
  team: boolean;
  admin: boolean;
  plans: number;
  clients: number;
  /** Куда ведёт ASDIC™: последний план или страница старта */
  asdicHref: string;
};

const under = (path: string, base: string) => path === base || path.startsWith(base + "/");

function Item({ href, on, children, sub = false, tool }: { href: string; on: boolean; children: React.ReactNode; sub?: boolean; tool?: string }) {
  return (
    <Link href={href} className={`ni ${sub ? "ni-sub" : ""} ${on ? "on" : ""}`} aria-current={on ? "page" : undefined} style={tool ? ({ "--k": tool } as React.CSSProperties) : undefined}>
      {children}
    </Link>
  );
}

/** Боковое меню: разделы кабинета сверху, инструменты с цветными метками ниже */
export function SideNav({ data, sub }: { data: NavData; sub?: NavSub[] }) {
  const path = usePathname() ?? "";
  const { t } = useI18n(SHELL);
  const inPlans = under(path, "/plans") || under(path, "/start");
  return (
    <nav className="grid gap-[3px]" aria-label={t("Разделы")}>
      <Item href="/home" on={under(path, "/home")}>
        {t("Главная")}
      </Item>
      {data.consultant ? (
        <Item href="/clients" on={under(path, "/clients")}>
          {t("Клиенты")}
          {data.clients > 0 && <small>{data.clients}</small>}
        </Item>
      ) : (
        <Item href="/plans" on={path === "/plans"}>
          {t("Мои планы")}
          {data.plans > 0 && <small>{data.plans}</small>}
        </Item>
      )}
      {data.team && (
        <Item href="/team" on={under(path, "/team")}>
          {t("Команда")}
        </Item>
      )}
      <div className="lbl">{t("Инструменты")}</div>
      <Item href={data.asdicHref} on={inPlans && !(data.consultant ? false : path === "/plans")}>
        <MarkSmall size={16} />
        <span dir="ltr">
          ASDIC<sup style={{ fontSize: "0.5em", top: "-0.7em" }}>™</sup>
        </span>
      </Item>
      {inPlans &&
        sub?.map((s) => (
          <Item key={s.href} href={s.href} sub on={s.exact ? path === s.href : under(path, s.href)}>
            <span className={s.locked ? "dim" : ""}>
              {s.pre && <bdi>{s.pre}</bdi>}
              {s.pre && " · "}
              {t(s.label)}
            </span>
            {s.sign && <span className={`dot dot-${s.sign}`} title={t("Этап закрыт")} />}
            {s.badge && <small className="badge">{t(s.badge)}</small>}
          </Item>
        ))}
      <Item href="/surveys" on={under(path, "/surveys")} tool="var(--t-surveys)">
        <i />
        {t("Анкеты")}
      </Item>
      <Item href="/calc" on={under(path, "/calc")} tool="var(--t-calc)">
        <i />
        {t("Калькулятор")}
      </Item>
      <Item href="/visuals" on={under(path, "/visuals")} tool="var(--t-visuals)">
        <i />
        {t("Визуалы")}
      </Item>
      <Item href="/content" on={under(path, "/content")} tool="var(--t-content)">
        <i />
        {t("Контент")}
      </Item>
      <Item href="/laws" on={under(path, "/laws")} tool="var(--t-law)">
        <i />
        {t("Законы")}
        <small>{t("скоро")}</small>
      </Item>
      {data.admin && (
        <>
          <div className="lbl">{t("Админ")}</div>
          <Item href="/admin/billing" on={under(path, "/admin")}>
            {t("Управление")}
          </Item>
        </>
      )}
    </nav>
  );
}

/** Меню на телефоне: внизу экрана, под большим пальцем */
export function MobileBar({ consultant }: { consultant: boolean }) {
  const path = usePathname() ?? "";
  const on = (b: string) => under(path, b);
  const { t } = useI18n(SHELL);
  return (
    <nav className="app-tabbar" aria-label={t("Разделы")}>
      <Link href="/home" className={on("/home") ? "on" : ""}>
        {t("Главная")}
      </Link>
      <Link href={consultant ? "/clients" : "/plans"} className={on("/clients") || on("/plans") || on("/start") ? "on" : ""}>
        {consultant ? t("Клиенты") : t("Планы")}
      </Link>
      <Link href="/home#tools" className={on("/surveys") || on("/calc") || on("/visuals") || on("/content") || on("/laws") ? "on" : ""}>
        {t("Инструменты")}
      </Link>
      <Link href="/settings" className={on("/settings") || on("/billing") || on("/team") ? "on" : ""}>
        {t("Я")}
      </Link>
    </nav>
  );
}

/** Меню плана на телефоне и планшете: лента под шапкой, прокручивается вбок */
export function SubNav({ items }: { items: NavSub[] }) {
  const path = usePathname() ?? "";
  const { t } = useI18n(SHELL);
  return (
    <nav className="subnav" aria-label={t("Разделы плана")}>
      {items.map((s) => {
        const on = s.exact ? path === s.href : under(path, s.href);
        return (
          <Link key={s.href} href={s.href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
            {s.pre && <bdi>{s.pre}</bdi>}
            {s.pre && " · "}
            {t(s.label)}
            {s.badge && <small>{t(s.badge)}</small>}
          </Link>
        );
      })}
    </nav>
  );
}
