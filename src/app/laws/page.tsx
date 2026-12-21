import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { TopBar } from "@/components/TopBar";
import { PLATFORM_NAME } from "@/lib/platform";
import { i18n } from "@/i18n/server";
import { MORE } from "@/i18n/dict/more";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await i18n(MORE);
  return { title: `${t("Законы")} · ${PLATFORM_NAME}` };
}

/** Законы: инструмент ещё не открыт. Честная страница «скоро» вместо полупустого экрана. */
export default async function LawsPage() {
  const user = await requireUser();
  const { t } = await i18n(MORE);
  return (
    <>
      <TopBar userName={user.name}>
        <div className="crumbs">
          <b>{t("Законы")}</b>
          <span className="chip">{t("Скоро")}</span>
        </div>
      </TopBar>
      <main className="page grid grid-cols-1 gap-6">
        <div className="empty min-h-[420px] content-center">
          <span className="lbl">{t("Инструмент 06 · в разработке")}</span>
          <h1 className="text-[32px] leading-[38px] md:text-[40px] md:leading-[46px]">{t("Поиск по законам о рекламе")}</h1>
          <p className="prose-w">{t("Ответ только со ссылкой на статью закона, без пересказа по памяти. Сначала один рынок, потом второй. Срок открытия объявим отдельно: пока инструмент не проверен юристом, мы его не показываем.")}</p>
          <Link href="/home" className="btn">
            {t("Вернуться к инструментам")}
          </Link>
        </div>
        <section className="card card-p">
          <span className="lbl">{t("Что он будет уметь")}</span>
          <ul className="lvs !mb-0">
            <li>{t("Отвечать на вопрос о рекламе и маркировке со ссылкой на статью")}</li>
            <li>{t("Показывать дату редакции закона, на которую опирается ответ")}</li>
            <li>{t("Отмечать, где нужен юрист: такие ответы остаются решением человека")}</li>
          </ul>
        </section>
      </main>
    </>
  );
}
