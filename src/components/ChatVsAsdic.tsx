import { HOME } from "@/i18n/dict/home";
import { i18n } from "@/i18n/server";

/** Схема «вагоны против картины»: ответы чата уходят как вагоны, ASDIC собирает картину из клеток, каждая видит всё */
export async function ChatVsAsdic() {
  const { t, lang } = await i18n(HOME);
  const wagons = [1, 2, 3, 4, 5, 6];
  // 5 этапов × 6 клеток; цвета светофора задают, кто решает
  const grid: ("r" | "y" | "g")[][] = [
    ["y", "y", "g", "y", "y", "r"],
    ["r", "y", "y", "y", "y", "r"],
    ["y", "r", "y", "y", "y", "g"],
    ["y", "y", "y", "g", "y", "r"],
    ["y", "g", "g", "y", "r", "y"],
  ];
  const color = { r: "var(--red)", y: "var(--amber)", g: "var(--green)" };
  const focus = [1, 3]; // клетка, которую сейчас делает ИИ
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <figure className="card grid gap-5 p-5 md:p-6">
        <figcaption>
          <span className="cap">{t("Чат-бот")}</span>
          <h3 className="mt-1">{t("Ответы уходят, как вагоны")}</h3>
        </figcaption>
        <div className="relative overflow-hidden py-6" aria-hidden="true">
          <div className="absolute inset-x-0 top-1/2 h-px bg-line" />
          <div className="relative flex items-center gap-2">
            {wagons.map((w, i) => (
              <div
                key={w}
                className="grid h-14 flex-1 place-items-center rounded-[6px] border text-[12px]"
                style={{ opacity: 0.12 + (i / (wagons.length - 1)) * 0.88, borderColor: i === wagons.length - 1 ? "var(--head)" : "var(--line)", color: "var(--head)", background: "var(--panel-2)" }}
              >
                {i === wagons.length - 1 ? "20" : w}
              </div>
            ))}
            <span className="text-head">{lang === "ar" ? "←" : "→"}</span>
          </div>
        </div>
        <p className="cap -mt-3">{t("Вагоны: ответы чата по порядку: 1, 2, 3… 20.")}</p>
        <p>
          {t("Каждое новое сообщение увозит разговор дальше. Через двадцать ответов бот уже не видит, какую цель вы назвали в первом, и уверенно советует то, что ей противоречит.")}
        </p>
      </figure>
      <figure className="card grid gap-5 p-5 md:p-6">
        <figcaption>
          <span className="cap">
            <bdi dir="ltr">
              ASDIC<sup>™</sup>
            </bdi>
          </span>
          <h3 className="mt-1">{t("Каждый элемент видит всю картину")}</h3>
        </figcaption>
        <div className="relative grid grid-cols-6 gap-1.5 py-1" aria-hidden="true">
          {grid.flatMap((row, r) =>
            row.map((c, i) => {
              const isFocus = r === focus[0] && i === focus[1];
              return (
                <div
                  key={`${r}-${i}`}
                  className="relative h-7 rounded-[4px] border"
                  style={{ borderColor: isFocus ? "var(--head)" : "var(--line)", background: isFocus ? "var(--head)" : "var(--panel-2)" }}
                >
                  {!isFocus && <i className="absolute start-1.5 top-1.5 size-1.5" style={{ background: color[c] }} />}
                </div>
              );
            }),
          )}
        </div>
        <p>
          {t("Сегменты, цель, предложение, каналы: у каждого элемента стратегии свой точный запрос к ИИ. Этот запрос видит точку A, подписанные решения и источники, поэтому новый шаг не спорит с прошлыми.")}
        </p>
      </figure>
    </div>
  );
}
