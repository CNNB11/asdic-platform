import type { Dict } from "../core";

/**
 * Названия этапов и уровней метода ASDIC™. Сам метод (src/method/asdic.ts) остаётся на русском:
 * страница переводит название в момент показа, поэтому в базе и в ссылках ничего не меняется.
 */
export const METHOD: Dict = {
  // этапы
  Анализ: { en: "Analysis", ar: "التحليل" },
  Стратегия: { en: "Strategy", ar: "الاستراتيجية" },
  Дизайн: { en: "Design", ar: "التصميم" },
  Взаимодействие: { en: "Interaction", ar: "التفاعل" },
  Контроль: { en: "Control", ar: "المتابعة" },
  // A · Анализ
  "Рынок и среда": { en: "Market and environment", ar: "السوق والبيئة" },
  Клиенты: { en: "Customers", ar: "العملاء" },
  Конкуренты: { en: "Competitors", ar: "المنافسون" },
  "Проблемы ниши": { en: "Niche problems", ar: "مشكلات المجال" },
  "Бенчмарки ниши": { en: "Niche benchmarks", ar: "المعايير المرجعية للمجال" },
  Компания: { en: "Company", ar: "الشركة" },
  Зрелость: { en: "Maturity", ar: "النضج" },
  "Где упирается рост": { en: "What holds growth back", ar: "ما الذي يعيق النمو" },
  // S · Стратегия
  "Расчёт цели": { en: "Goal maths", ar: "حساب الهدف" },
  "Цели с цифрами": { en: "Goals with numbers", ar: "أهداف بالأرقام" },
  "Юнит-экономика": { en: "Unit economics", ar: "اقتصاديات الوحدة" },
  "Сценарии «что если»": { en: "What-if scenarios", ar: "سيناريوهات «ماذا لو»" },
  Сегменты: { en: "Segments", ar: "الشرائح" },
  Позиционирование: { en: "Positioning", ar: "التموضع" },
  "Принципы продвижения": { en: "Promotion principles", ar: "مبادئ الترويج" },
  Бюджет: { en: "Budget", ar: "الميزانية" },
  "Горизонт плана": { en: "Plan horizon", ar: "أفق الخطة" },
  // D · Дизайн
  "Продукт и упаковка": { en: "Product and packaging", ar: "المنتج وتقديمه" },
  Предложение: { en: "Offer", ar: "العرض" },
  "Материалы упаковки": { en: "Packaging materials", ar: "مواد التقديم" },
  Бренд: { en: "Brand", ar: "العلامة التجارية" },
  "Опыт клиента": { en: "Customer experience", ar: "تجربة العميل" },
  "Контент и большая идея": { en: "Content and the big idea", ar: "المحتوى والفكرة الكبرى" },
  "Визуальные концепции": { en: "Visual concepts", ar: "المفاهيم البصرية" },
  // I · Взаимодействие
  "Путь клиента": { en: "Customer journey", ar: "رحلة العميل" },
  "Каналы и медиаплан": { en: "Channels and media plan", ar: "القنوات والخطة الإعلامية" },
  "Бюджет по каналам": { en: "Budget by channel", ar: "الميزانية حسب القنوات" },
  "Контент-план на 90 дней": { en: "90-day content plan", ar: "خطة محتوى لـ 90 يومًا" },
  "Поиск в ответах ИИ (GEO)": { en: "Visibility in AI answers (GEO)", ar: "الظهور في إجابات الذكاء الاصطناعي (GEO)" },
  "План действий": { en: "Action plan", ar: "خطة العمل" },
  "Запуски и публичные решения": { en: "Launches and public decisions", ar: "الإطلاقات والقرارات العلنية" },
  "Ответ рынка": { en: "Market response", ar: "استجابة السوق" },
  // C · Контроль
  "Контрольные точки": { en: "Checkpoints", ar: "نقاط المراجعة" },
  Показатели: { en: "Metrics", ar: "المؤشرات" },
  "Разбор месяца от ИИ": { en: "AI review of the month", ar: "مراجعة الشهر من الذكاء الاصطناعي" },
  "Изменения рынка": { en: "Market changes", ar: "تغيّرات السوق" },
  "Проверки ИИ": { en: "AI checks", ar: "فحوص الذكاء الاصطناعي" },
  "Оценка ядра": { en: "Core assessment", ar: "تقييم الجوهر" },
  "Решение и новый круг": { en: "Decision and the next cycle", ar: "القرار والدورة الجديدة" },
};
