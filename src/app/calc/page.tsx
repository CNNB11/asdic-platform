import type { Metadata } from "next";
import Link from "next/link";
import { Mark } from "@/components/Mark";
import { Asdic } from "@/components/ui";
import { GoalCalculator } from "@/components/GoalCalculator";
import { CALC_KEYS, type CalcValues } from "@/lib/goalMath";

export const metadata: Metadata = {
  title: "Калькулятор цели · ASDIC™",
  description: "Цель по доходу к сроку → сколько продаж, заявок и обращений нужно в месяц и в рабочий день, и реально ли это.",
};

/** Конец текущего года, а с октября конец следующего: самый частый горизонт цели */
function defaultEnd(today = new Date()) {
  const y = today.getMonth() >= 9 ? today.getFullYear() + 1 : today.getFullYear();
  return `${y}-12-31`;
}

/** Бесплатный калькулятор цели: открыт без входа, параметры в адресе, чтобы расчётом можно было поделиться */
export default async function CalcPage({ searchParams }: PageProps<"/calc">) {
  const sp = await searchParams;
  const initial: CalcValues = { currency: "₽", period_end: defaultEnd() };
  for (const k of CALC_KEYS) if (typeof sp[k] === "string" && sp[k]) initial[k] = sp[k] as string;
  return (
    <main className="mx-auto grid max-w-5xl gap-8 px-4 py-10 md:px-6">
      <Link href="/" className="flex items-center gap-3 text-head">
        <Mark size={32} />
        <span className="text-[22px]">
          <Asdic />
        </span>
      </Link>
      <div>
        <h1>Калькулятор цели</h1>
        <p className="prose-w mt-3">
          Поставьте цель по доходу к сроку. Калькулятор разложит её назад: сколько нужно продаж и заявок в месяц и в каждый рабочий день, и насколько это реально по сравнению с тем, что есть сейчас.
        </p>
      </div>
      <GoalCalculator initial={initial} />
      <p className="cap">
        Бесплатно и без регистрации. Расчёт идёт в браузере, данные никуда не отправляются, пока вы не сохраните их в план.
      </p>
    </main>
  );
}
