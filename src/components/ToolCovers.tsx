/**
 * Обложки инструментов на главном экране. У каждого инструмента свой цвет и своя картинка из его мира,
 * чтобы на одном экране было видно несколько разных продуктов, а не разделы одного.
 */
export type ToolKey = "asdic" | "surveys" | "calc" | "visuals" | "content" | "laws" | "consultant";

export const TOOL_THEME: Record<ToolKey, { accent: string; ground: string; kicker: string }> = {
  asdic: { accent: "#e4343f", ground: "#0a0a0a", kicker: "Стратегия" },
  surveys: { accent: "#3cc8ac", ground: "#061e1a", kicker: "Сбор данных" },
  calc: { accent: "#f0a93b", ground: "#211606", kicker: "Цифры цели" },
  visuals: { accent: "#a58cff", ground: "#140e2b", kicker: "Бренд" },
  content: { accent: "#5b9dff", ground: "#0a1630", kicker: "Контент" },
  laws: { accent: "#d1b47a", ground: "#1d180c", kicker: "Право" },
  consultant: { accent: "#e6e6e6", ground: "#151515", kicker: "Клиенты" },
};

export function ToolCover({ tool, tall }: { tool: ToolKey; tall?: boolean }) {
  const t = TOOL_THEME[tool];
  return (
    <svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMid meet" className={`block w-full ${tall ? "h-[150px]" : "h-[112px]"}`} aria-hidden="true" style={{ background: t.ground }}>
      {ART[tool](t.accent)}
    </svg>
  );
}

const ART: Record<ToolKey, (c: string) => React.ReactNode> = {
  // Орбита из пяти этапов вокруг красного ядра: решение принимает человек
  asdic: (c) => (
    <g>
      <ellipse cx="160" cy="60" rx="120" ry="34" fill="none" stroke="#3a3a3a" strokeWidth="1.5" transform="rotate(-12 160 60)" />
      <ellipse cx="160" cy="60" rx="150" ry="46" fill="none" stroke="#222" strokeWidth="1" transform="rotate(-12 160 60)" />
      {[
        [48, 80],
        [96, 40],
        [160, 22],
        [226, 42],
        [272, 66],
      ].map(([x, y], i) => (
        <g key={i}>
          <rect x={x - 7} y={y - 7} width="14" height="14" fill="#fff" />
          <text x={x} y={y - 12} textAnchor="middle" fontSize="11" fill="#8f8f8b" fontFamily="monospace">
            {"ASDIC"[i]}
          </text>
        </g>
      ))}
      <rect x="150" y="54" width="20" height="20" fill={c} />
    </g>
  ),
  // Ответы анкеты: столбики распределения, один выделен
  surveys: (c) => (
    <g>
      {[38, 62, 84, 50, 70, 28, 44].map((h, i) => (
        <rect key={i} x={46 + i * 34} y={100 - h} width="22" height={h} rx="3" fill={i === 2 ? c : `${c}55`} />
      ))}
      <line x1="34" y1="100.5" x2="290" y2="100.5" stroke={`${c}88`} />
      <text x="121" y={100 - 84 - 6} textAnchor="middle" fontSize="11" fill={c} fontFamily="monospace">
        42%
      </text>
    </g>
  ),
  // Воронка: от цели к заявкам в день
  calc: (c) => (
    <g fontFamily="monospace" fontSize="11">
      {[
        [220, "12 000 000"],
        [170, "60 продаж"],
        [120, "300 заявок"],
        [72, "1,1 в день"],
      ].map(([w, label], i) => (
        <g key={i}>
          <rect x={160 - (w as number) / 2} y={14 + i * 25} width={w as number} height="19" rx="3" fill={i === 3 ? c : `${c}${["30", "45", "66"][i] ?? "ff"}`} />
          <text x="160" y={27 + i * 25} textAnchor="middle" fill={i === 3 ? "#1a1205" : "#fff"}>
            {label}
          </text>
        </g>
      ))}
    </g>
  ),
  // Палитра бренда и шрифт
  visuals: (c) => (
    <g>
      {[c, "#ff7aa8", "#ffd166", "#2fd3c4", "#f4f1ff"].map((col, i) => (
        <circle key={i} cx={60 + i * 32} cy="60" r="26" fill={col} opacity={i === 4 ? 0.9 : 0.95} />
      ))}
      <text x="268" y="74" textAnchor="middle" fontSize="40" fill="#fff" fontFamily="Georgia, serif">
        Aa
      </text>
    </g>
  ),
  // Календарь публикаций на месяц
  content: (c) => (
    <g>
      {Array.from({ length: 28 }, (_, i) => {
        const col = i % 7;
        const row = Math.floor(i / 7);
        const on = [1, 3, 8, 10, 12, 15, 17, 22, 24, 26].includes(i);
        return <rect key={i} x={58 + col * 30} y={12 + row * 25} width="24" height="19" rx="3" fill={on ? (i === 10 ? c : `${c}88`) : `${c}22`} />;
      })}
    </g>
  ),
  // Параграф и строки статьи со ссылкой
  laws: (c) => (
    <g>
      <text x="88" y="92" textAnchor="middle" fontSize="88" fill={c} fontFamily="Georgia, serif">
        §
      </text>
      {[30, 46, 62, 78, 94].map((y, i) => (
        <rect key={y} x="150" y={y} width={[130, 110, 124, 70, 100][i]} height="6" rx="3" fill={i === 2 ? c : `${c}44`} />
      ))}
    </g>
  ),
  // Консультант в центре, вокруг клиенты
  consultant: (c) => (
    <g>
      {[
        [70, 34],
        [64, 88],
        [250, 30],
        [258, 86],
        [160, 104],
        [160, 16],
      ].map(([x, y], i) => (
        <g key={i}>
          <line x1="160" y1="60" x2={x} y2={y} stroke="#3a3a3a" />
          <circle cx={x} cy={y} r="9" fill="#2a2a2a" stroke="#555" />
        </g>
      ))}
      <circle cx="160" cy="60" r="16" fill={c} />
    </g>
  ),
};
