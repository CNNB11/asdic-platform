import { useId } from "react";
import { PLATFORM_MAKER, PLATFORM_NAME } from "@/lib/platform";
import { ASDIC_ORBIT as ORBIT, ASDIC_STEPS as STEPS } from "@/lib/asdicMark";

// Знаки из гайдов: ASDIC™ (орбита из пяти шагов и красное ядро) и Methodesk (три блока).
// Серебро знаков задаётся переменными --mark-a и --mark-b, поэтому в светлой теме знак становится тёмным.

const SILVER = (
  <>
    <stop offset="0" style={{ stopColor: "var(--mark-a)" }} />
    <stop offset="1" style={{ stopColor: "var(--mark-b)" }} />
  </>
);

/**
 * Знак ASDIC™. Основной (без шагов) стоит везде, где знак не объясняют: меню, плитки, шапки.
 * Развёрнутый (с пятью шагами) ставится от 48 px и там, где о методе рассказывают: старт инструмента, обложка документа.
 */
export function Mark({ size = 28, core = "var(--red)", steps, className = "" }: { size?: number; core?: string; steps?: boolean; className?: string }) {
  const gid = `ao${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  const full = steps ?? size >= 48;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="4" y1="0" x2="60" y2="0">
          {SILVER}
        </linearGradient>
      </defs>
      <path d={ORBIT} fill={`url(#${gid})`} />
      <rect x="25.5" y="25.5" width="13" height="13" fill={core} />
      {full && STEPS.map(([x, y, w], i) => <rect key={i} x={x} y={y} width={w} height={w} style={{ fill: "var(--mark-b)" }} />)}
    </svg>
  );
}

/** Знак ASDIC™ для 16–24 px: одна дуга и красное ядро, читается в строке меню */
export function MarkSmall({ size = 16, className = "" }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" className={className}>
      <path d="M12.86 4.08 A6.9 3.3 -24 1 1 8.78 4.24" fill="none" style={{ stroke: "var(--mark-b)" }} strokeWidth="1.5" />
      <rect x="6" y="6" width="4" height="4" fill="var(--red)" shapeRendering="crispEdges" />
    </svg>
  );
}

/** Связка ASDIC™: знак и слово. Слово набрано тем же шрифтом, знак ™ поднят к верху букв. */
export function AsdicLockup({ size = 19, className = "" }: { size?: number; className?: string }) {
  const m = Math.round(size * 1.62);
  return (
    <span dir="ltr" className={`inline-flex items-center whitespace-nowrap text-head ${className}`} style={{ fontSize: size, gap: "0.26em", lineHeight: 1 }}>
      {m <= 24 ? <MarkSmall size={m} /> : <Mark size={m} />}
      <span>
        ASDIC<sup style={{ fontSize: "0.4em", top: "-1.1em", marginLeft: "0.06em" }}>™</sup>
      </span>
    </span>
  );
}

/** Знак Methodesk: три наклонных блока. Высота знака задаётся в px. */
export function MethodeskMark({ height = 14, className = "" }: { height?: number; className?: string }) {
  const gid = `mm${useId().replace(/[^a-zA-Z0-9]/g, "")}`;
  return (
    <svg height={height} width={(height * 90) / 55.2} viewBox="0 0 90 55.2" aria-hidden="true" className={className}>
      <defs>
        <linearGradient id={gid} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="90" y2="0">
          {SILVER}
        </linearGradient>
      </defs>
      <polygon points="0,55.2 0,28.2 30,0 30,27" fill={`url(#${gid})`} />
      <polygon points="30,55.2 30,28.2 60,0 60,27" fill={`url(#${gid})`} />
      <polygon points="60,55.2 60,28.2 90,0 90,27" fill={`url(#${gid})`} />
    </svg>
  );
}

/**
 * Имя платформы со знаком. Середина знака стоит на середине строчных букв, отступ до слова 0,3 высоты шрифта,
 * подпись «by SWISSIN» висит под словом и знак не сдвигает (гайд Methodesk).
 * Если платформу назовут иначе, показывается одно слово без знака.
 */
export function PlatformLockup({ size = 19, by = true, className = "" }: { size?: number; by?: boolean; className?: string }) {
  const isMethodesk = PLATFORM_NAME.toLowerCase() === "methodesk";
  const showBy = by && PLATFORM_MAKER && PLATFORM_MAKER.toLowerCase() !== PLATFORM_NAME.toLowerCase();
  return (
    <span dir="ltr" className={`inline-flex items-baseline whitespace-nowrap text-head ${className}`} style={{ fontSize: size, gap: "0.3em", lineHeight: 1, letterSpacing: "-0.01em" }}>
      {isMethodesk && (
        <span className="inline-flex flex-none" style={{ transform: "translateY(0.125em)" }}>
          <MethodeskMark height={Math.round(size * 0.74)} />
        </span>
      )}
      <span className="inline-flex flex-col" style={{ gap: "0.2em" }}>
        <span>{isMethodesk ? "methodesk" : PLATFORM_NAME}</span>
        {showBy && (
          <span className="text-text" style={{ fontSize: "max(10px, 0.5em)", lineHeight: 1 }}>
            by {PLATFORM_MAKER}
          </span>
        )}
      </span>
    </span>
  );
}
