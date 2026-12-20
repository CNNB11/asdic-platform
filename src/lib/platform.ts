/**
 * Название платформы, где живут ASDIC™ и остальные инструменты.
 * Одна настройка: поменять название = поменять переменную PLATFORM_NAME, код трогать не нужно.
 * Рабочее имя Methodesk идёт со своим знаком (три блока); у любого другого имени показывается только слово.
 */
export const PLATFORM_NAME = process.env.NEXT_PUBLIC_PLATFORM_NAME || "Methodesk";
/** Кто делает платформу: подпись «by SWISSIN» под именем. Пустая строка убирает подпись. */
export const PLATFORM_MAKER = process.env.NEXT_PUBLIC_PLATFORM_MAKER ?? "SWISSIN";
