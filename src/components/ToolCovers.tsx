import { Mark } from "./Mark";

/**
 * Обложки инструментов на главном экране. Каждая обложка своей природы: свой фон (тёмный, светлый, яркий),
 * своё начертание названия и своя картинка, чтобы на одном экране было видно несколько разных продуктов.
 */
export type ToolKey = "asdic" | "surveys" | "calc" | "visuals" | "content" | "laws" | "consultant";

export const TOOL_THEME: Record<ToolKey, { accent: string; kicker: string }> = {
  asdic: { accent: "#e4343f", kicker: "Стратегия" },
  surveys: { accent: "#3cc8ac", kicker: "Сбор данных" },
  calc: { accent: "#f0a93b", kicker: "Цифры цели" },
  visuals: { accent: "#a58cff", kicker: "Бренд" },
  content: { accent: "#5b9dff", kicker: "Контент" },
  laws: { accent: "#d1b47a", kicker: "Право" },
  consultant: { accent: "#e6e6e6", kicker: "Клиенты" },
};

const SERIF = "Georgia, 'Times New Roman', serif";
const MONO = "ui-monospace, 'SFMono-Regular', Menlo, monospace";

export function ToolCover({ tool }: { tool: ToolKey }) {
  return (
    <span className="relative block h-[150px] overflow-hidden rounded-[10px]" aria-hidden="true">
      {COVERS[tool]}
    </span>
  );
}

const COVERS: Record<ToolKey, React.ReactNode> = {
  // Знак ASDIC™ и логотип на чёрном: флагман со своим брендом
  asdic: (
    <span className="flex h-full items-center gap-4 bg-black px-5" style={{ boxShadow: "inset 0 0 0 1px #2a2a2a" }}>
      <Mark size={72} />
      <span className="grid gap-1">
        <span className="text-[38px] leading-[38px] tracking-[0.04em] text-white">
          ASDIC<sup className="text-[13px] text-[#b6b6b6]">™</sup>
        </span>
        <span className="whitespace-nowrap text-[12px] tracking-[0.14em] text-[#b6b6b6]">ТОЧКА A → ТОЧКА B</span>
      </span>
    </span>
  ),
  // Светлая обложка с крупным названием и столбиками ответов
  surveys: (
    <span className="flex h-full items-end justify-between bg-[#e9f6f2] px-5 pb-4">
      <span className="text-[38px] leading-[40px] text-[#0b3b33]">Анкеты</span>
      <svg width="70" height="70" viewBox="0 0 92 70" className="shrink-0">
        {[30, 48, 66, 38, 54].map((h, i) => (
          <rect key={i} x={i * 19} y={70 - h} width="13" height={h} rx="2" fill={i === 2 ? "#14a88c" : "#9fdccd"} />
        ))}
      </svg>
    </span>
  ),
  // Яркий янтарь и огромные цифры: инструмент про счёт
  calc: (
    <span className="grid h-full content-center gap-1 bg-[#f0a93b] px-5 text-[#1d1304]" style={{ fontFamily: MONO }}>
      <span className="whitespace-nowrap text-[11px]">12 млн → 60 продаж → 300 заявок</span>
      <span className="whitespace-nowrap text-[40px] leading-[46px]">1,1/день</span>
    </span>
  ),
  // Градиент и курсивная антиква: мир бренда и цвета
  visuals: (
    <span className="flex h-full items-center justify-between px-5" style={{ background: "linear-gradient(120deg, #6d4dff 0%, #c34bd6 45%, #ff8a5c 80%, #ffd166 100%)" }}>
      <span className="text-[64px] italic leading-none text-white" style={{ fontFamily: SERIF }}>
        Aa
      </span>
      <span className="flex gap-1.5">
        {["#ffffff", "#1b1140", "#ffd166"].map((c) => (
          <span key={c} className="size-7 rounded-full border border-white/60" style={{ background: c }} />
        ))}
      </span>
    </span>
  ),
  // Календарь публикаций на тёмно-синем
  content: (
    <span className="grid h-full place-items-center bg-[#0a1630]">
      <svg width="236" height="112" viewBox="0 0 236 112">
        {Array.from({ length: 28 }, (_, i) => {
          const on = [1, 3, 8, 10, 12, 15, 17, 22, 24, 26].includes(i);
          return <rect key={i} x={(i % 7) * 34} y={Math.floor(i / 7) * 29} width="28" height="23" rx="3" fill={on ? (i === 10 ? "#5b9dff" : "#5b9dff88") : "#5b9dff22"} />;
        })}
      </svg>
    </span>
  ),
  // Параграф и строки статьи, как в кодексе
  laws: (
    <span className="flex h-full items-center gap-5 bg-[#f4efe3] px-5">
      <span className="text-[84px] leading-none text-[#6b5320]" style={{ fontFamily: SERIF }}>
        §
      </span>
      <span className="grid flex-1 gap-2" style={{ fontFamily: SERIF }}>
        <span className="text-[15px] text-[#3b2f14]">Статья 12. Реклама</span>
        {[100, 86, 94, 60].map((w, i) => (
          <span key={i} className="block h-[5px] rounded" style={{ width: `${w}%`, background: i === 1 ? "#b08a3e" : "#d8ccae" }} />
        ))}
      </span>
    </span>
  ),
  // Консультант в центре, вокруг клиенты
  consultant: (
    <span className="grid h-full place-items-center bg-[#d9d9d6]">
      <svg width="260" height="120" viewBox="0 0 260 120">
        {[
          [40, 28],
          [34, 92],
          [220, 24],
          [228, 90],
          [130, 108],
          [130, 12],
        ].map(([x, y], i) => (
          <g key={i}>
            <line x1="130" y1="60" x2={x} y2={y} stroke="#8a8a86" />
            <circle cx={x} cy={y} r="10" fill="#f4f4f2" stroke="#6a6a66" />
          </g>
        ))}
        <circle cx="130" cy="60" r="18" fill="#111" />
      </svg>
    </span>
  ),
};
