/**
 * Название платформы (кабинета с инструментами), где живут ASDIC™ и остальные инструменты.
 * Одна настройка: поменять название = поменять переменную NEXT_PUBLIC_PLATFORM_NAME, код трогать не нужно.
 * Подпись «Powered by SWISSIN» задаётся NEXT_PUBLIC_PLATFORM_MAKER (пусто = подпись не показывается).
 */
export const PLATFORM_NAME = process.env.NEXT_PUBLIC_PLATFORM_NAME || "Methodesk";
export const PLATFORM_MAKER = process.env.NEXT_PUBLIC_PLATFORM_MAKER ?? "SWISSIN";
export const POWERED_BY = PLATFORM_MAKER ? `Powered by ${PLATFORM_MAKER}` : "";
