import { useId } from "react";
import { PLATFORM_MAKER, PLATFORM_NAME } from "@/lib/platform";

// Знаки из гайдов: ASDIC™ (орбита из пяти шагов и красное ядро) и Methodesk (три блока).
// Серебро знаков задаётся переменными --mark-a и --mark-b, поэтому в светлой теме знак становится тёмным.

const ORBIT = "M50.17 15.22 L50.94 15.36 L51.68 15.53 L52.4 15.73 L53.1 15.97 L53.77 16.23 L54.41 16.53 L55.02 16.85 L55.6 17.22 L56.15 17.62 L56.66 18.06 L57.14 18.53 L57.57 19.04 L57.96 19.58 L58.3 20.16 L58.59 20.77 L58.83 21.41 L59.02 22.07 L59.15 22.75 L59.23 23.44 L59.25 24.15 L59.22 24.86 L59.14 25.59 L59.01 26.32 L58.83 27.05 L58.6 27.79 L58.33 28.52 L58.01 29.26 L57.65 30 L57.25 30.74 L56.81 31.47 L56.33 32.21 L55.81 32.94 L55.26 33.67 L54.67 34.39 L54.04 35.11 L53.38 35.82 L52.68 36.53 L51.95 37.23 L51.19 37.91 L50.41 38.59 L49.59 39.26 L48.75 39.92 L47.88 40.57 L46.98 41.2 L46.07 41.82 L45.13 42.42 L44.17 43.01 L43.19 43.58 L42.2 44.13 L41.19 44.67 L40.16 45.18 L39.12 45.68 L38.08 46.15 L37.02 46.6 L35.96 47.04 L34.88 47.44 L33.81 47.83 L32.73 48.19 L31.65 48.52 L30.58 48.84 L29.5 49.12 L28.43 49.38 L27.36 49.61 L26.3 49.81 L25.25 49.99 L24.21 50.14 L23.19 50.26 L22.17 50.35 L21.17 50.42 L20.19 50.45 L19.22 50.46 L18.28 50.43 L17.35 50.38 L16.44 50.29 L15.56 50.18 L14.7 50.03 L13.87 49.86 L13.06 49.65 L12.29 49.41 L11.54 49.14 L10.82 48.84 L10.13 48.5 L9.48 48.13 L8.86 47.73 L8.28 47.29 L7.74 46.82 L7.25 46.32 L6.8 45.79 L6.4 45.23 L6.06 44.64 L5.76 44.03 L5.53 43.4 L5.35 42.75 L5.22 42.09 L5.15 41.43 L5.14 40.76 L5.18 40.08 L5.26 39.41 L5.4 38.73 L5.58 38.06 L5.8 37.38 L6.07 36.71 L6.37 36.04 L6.72 35.37 L7.1 34.7 L7.53 34.03 L7.99 33.36 L8.48 32.7 L9.01 32.04 L9.57 31.38 L10.17 30.72 L10.8 30.07 L11.46 29.42 L12.15 28.77 L12.87 28.13 L13.62 27.5 L14.39 26.87 L15.19 26.26 L16.02 25.64 L16.87 25.04 L17.74 24.45 L18.64 23.87 L19.55 23.31 L20.48 22.75 L21.43 22.21 L22.4 21.68 L23.38 21.17 L24.37 20.67 L25.37 20.19 L26.38 19.72 L27.41 19.28 L28.43 18.85 L29.47 18.44 L30.5 18.05 L31.54 17.68 L32.58 17.33 L33.61 17.01 L34.65 16.7 L35.68 16.42 L36.7 16.16 L37.14 18.06 L36.15 18.29 L35.15 18.53 L34.14 18.81 L33.14 19.1 L32.13 19.42 L31.12 19.77 L30.11 20.13 L29.11 20.52 L28.11 20.93 L27.12 21.37 L26.14 21.82 L25.17 22.29 L24.21 22.78 L23.27 23.28 L22.34 23.81 L21.43 24.35 L20.54 24.9 L19.68 25.47 L18.83 26.05 L18.01 26.64 L17.21 27.24 L16.44 27.85 L15.7 28.47 L14.99 29.09 L14.31 29.72 L13.66 30.36 L13.05 30.99 L12.47 31.63 L11.93 32.27 L11.42 32.91 L10.96 33.54 L10.53 34.17 L10.14 34.79 L9.79 35.4 L9.48 36 L9.21 36.59 L8.98 37.16 L8.8 37.72 L8.65 38.26 L8.54 38.78 L8.48 39.28 L8.45 39.75 L8.45 40.2 L8.49 40.62 L8.56 41.02 L8.66 41.39 L8.78 41.74 L8.93 42.07 L9.11 42.37 L9.31 42.66 L9.54 42.93 L9.8 43.19 L10.08 43.44 L10.4 43.68 L10.75 43.9 L11.13 44.11 L11.55 44.31 L12 44.5 L12.48 44.67 L13.01 44.83 L13.56 44.97 L14.15 45.09 L14.78 45.19 L15.43 45.27 L16.12 45.33 L16.83 45.37 L17.57 45.39 L18.34 45.38 L19.14 45.35 L19.95 45.3 L20.79 45.23 L21.65 45.13 L22.53 45.01 L23.42 44.87 L24.33 44.7 L25.26 44.51 L26.19 44.3 L27.14 44.06 L28.09 43.81 L29.05 43.53 L30.02 43.23 L30.99 42.91 L31.96 42.57 L32.93 42.21 L33.89 41.84 L34.86 41.44 L35.82 41.03 L36.77 40.6 L37.71 40.15 L38.64 39.69 L39.56 39.22 L40.47 38.73 L41.36 38.22 L42.23 37.71 L43.09 37.19 L43.93 36.65 L44.74 36.11 L45.53 35.56 L46.3 35 L47.04 34.44 L47.76 33.87 L48.44 33.3 L49.1 32.73 L49.73 32.15 L50.33 31.58 L50.89 31.01 L51.42 30.44 L51.92 29.87 L52.38 29.31 L52.81 28.76 L53.2 28.22 L53.55 27.68 L53.87 27.16 L54.15 26.65 L54.4 26.15 L54.61 25.67 L54.78 25.2 L54.92 24.75 L55.03 24.32 L55.11 23.9 L55.16 23.51 L55.17 23.12 L55.16 22.75 L55.12 22.4 L55.05 22.05 L54.96 21.71 L54.83 21.38 L54.67 21.05 L54.47 20.73 L54.23 20.41 L53.96 20.1 L53.65 19.79 L53.29 19.49 L52.89 19.21 L52.45 18.93 L51.96 18.67 L51.44 18.43 L50.87 18.21 L50.27 18.01 L49.62 17.83 Z";
const STEPS: [number, number, number][] = [[47.29, 13.91, 5.22], [48.41, 29.57, 7.55], [16.28, 44.09, 7.58], [5.66, 32.72, 5.26], [34.65, 14.84, 4.54]];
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
    <span className={`inline-flex items-center whitespace-nowrap text-head ${className}`} style={{ fontSize: size, gap: "0.26em", lineHeight: 1 }}>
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
    <span className={`inline-flex items-baseline whitespace-nowrap text-head ${className}`} style={{ fontSize: size, gap: "0.3em", lineHeight: 1, letterSpacing: "-0.01em" }}>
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
