import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/Site";
import { TopBar } from "@/components/TopBar";
import { GoalCalculator } from "@/components/GoalCalculator";
import { currentUser } from "@/lib/auth";
import { CALC_KEYS, type CalcValues } from "@/lib/goalMath";
import { PLATFORM_NAME } from "@/lib/platform";
import { i18n } from "@/i18n/server";
import { CALC } from "@/i18n/dict/calc";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(CALC);
  return {
    title: `${t("Калькулятор цели")} · ${PLATFORM_NAME}`,
    description: t("Цель по доходу к сроку → сколько продаж, заявок и обращений нужно в месяц и в рабочий день, и реально ли это."),
  };
}

/** Конец текущего года, а с октября конец следующего: самый частый горизонт цели */
function defaultEnd(today = new Date()) {
  const y = today.getMonth() >= 9 ? today.getFullYear() + 1 : today.getFullYear();
  return `${y}-12-31`;
}

/** Бесплатный калькулятор цели: открыт без входа, параметры в адресе, чтобы расчётом можно было поделиться */
export default async function CalcPage({ searchParams }: PageProps<"/calc">) {
  const sp = await searchParams;
  const { t, lang } = await i18n(CALC);
  // Валюта по умолчанию по языку: рубль, доллар или саудовский риял; человек меняет её в поле
  const initial: CalcValues = { currency: lang === "en" ? "$" : lang === "ar" ? "SAR" : "₽", period_end: defaultEnd() };
  const user = await currentUser();
  for (const k of CALC_KEYS) if (typeof sp[k] === "string" && sp[k]) initial[k] = sp[k] as string;
  const body = (
    <main className={`page grid grid-cols-1 gap-6 ${user ? "" : "!max-w-[1136px] md:!py-12"}`}>
      <div className="grid grid-cols-1 gap-3">
        <span className="lbl">{t("Бесплатно · без ИИ · без кредитов")}</span>
        <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">{t("Калькулятор цели")}</h1>
        <p className="prose-w">
          {t("Поставьте цель по доходу к сроку. Калькулятор разложит её назад: сколько нужно продаж и заявок в месяц и в каждый рабочий день, и насколько это реально по сравнению с тем, что есть сейчас.")}
        </p>
      </div>
      <GoalCalculator initial={initial} />
      <p className="cap">{t("Расчёт идёт в браузере, данные никуда не отправляются, пока вы не сохраните их в план.")}</p>
    </main>
  );
  if (user)
    return (
      <>
        <TopBar userName={user.name}>
          <div className="crumbs">
            <b>{t("Калькулятор цели")}</b>
          </div>
        </TopBar>
        {body}
      </>
    );
  return (
    <>
      <SiteHeader />
      {body}
      <SiteFooter />
    </>
  );
}
