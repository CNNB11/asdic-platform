import type { Dict } from "../core";

/** Законы («скоро») и Команда по всем планам (сервер) */
export const MORE: Dict = {
  // Законы
  "Законы": { en: "Laws", ar: "القوانين" },
  "Скоро": { en: "Soon", ar: "قريبًا" },
  "Инструмент 06 · в разработке": { en: "Tool 06 · in development", ar: "الأداة 06 · قيد التطوير" },
  "Поиск по законам о рекламе": { en: "Search in advertising laws", ar: "البحث في قوانين الإعلان" },
  "Ответ только со ссылкой на статью закона, без пересказа по памяти. Сначала один рынок, потом второй. Срок открытия объявим отдельно: пока инструмент не проверен юристом, мы его не показываем.": {
    en: "Answers only with a reference to the article of the law, never retold from memory. One market first, then a second. We will announce the launch date separately: until a lawyer has checked the tool, we do not show it.",
    ar: "إجابات مع إحالة إلى مادة القانون فقط، دون سرد من الذاكرة. سوق واحد أولًا ثم سوق ثانٍ. سنعلن موعد الإطلاق لاحقًا: لن نعرض الأداة قبل أن يراجعها محامٍ.",
  },
  "Вернуться к инструментам": { en: "Back to the tools", ar: "العودة إلى الأدوات" },
  "Что он будет уметь": { en: "What it will do", ar: "ما الذي ستقدمه" },
  "Отвечать на вопрос о рекламе и маркировке со ссылкой на статью": {
    en: "Answer questions about advertising and ad labelling with a reference to the article",
    ar: "الإجابة عن أسئلة الإعلان ووسمه مع الإحالة إلى المادة",
  },
  "Показывать дату редакции закона, на которую опирается ответ": {
    en: "Show the date of the law's version the answer relies on",
    ar: "عرض تاريخ نسخة القانون التي تستند إليها الإجابة",
  },
  "Отмечать, где нужен юрист: такие ответы остаются решением человека": {
    en: "Mark where a lawyer is needed: such answers remain a person's decision",
    ar: "الإشارة إلى المواضع التي تحتاج إلى محامٍ: تبقى هذه الإجابات قرار إنسان",
  },

  // Команда
  "Команда": { en: "Team", ar: "الفريق" },
  "Роли по всем планам": { en: "Roles across all plans", ar: "الأدوار في جميع الخطط" },
  "Действия плана назначаются на роль, а не на имя. Здесь видно, в каком плане на роль уже назначены действия, а закрыть её некем. Сами роли отмечаются внутри плана.": {
    en: "Plan actions are assigned to a role, not a name. Here you can see in which plan a role already has actions but nobody to fill it. The roles themselves are marked inside each plan.",
    ar: "تُسند إجراءات الخطة إلى دور لا إلى اسم. هنا ترى في أي خطة أُسندت إجراءات إلى دور لا يوجد من يشغله. تُحدَّد الأدوار نفسها داخل كل خطة.",
  },
  "Планов пока нет": { en: "No plans yet", ar: "لا توجد خطط بعد" },
  "Команда собирается под план: сначала создайте его.": { en: "A team is put together for a plan: create one first.", ar: "يُجمع الفريق من أجل خطة: أنشئ خطة أولًا." },
  "Создать план": { en: "Create plan", ar: "إنشاء الخطة" },
  "Планов": { en: "Plans", ar: "الخطط" },
  "в вашем кабинете": { en: "in your workspace", ar: "في مساحتك" },
  "Ролей не хватает": { en: "Missing roles", ar: "أدوار ناقصة" },
  "на них уже назначены действия": { en: "actions are already assigned to them", ar: "أُسندت إليها إجراءات بالفعل" },
  "дыр под действия планов нет": { en: "no gaps for plan actions", ar: "لا فجوات في إجراءات الخطط" },
  "Команда не отмечена": { en: "Team not marked", ar: "الفريق غير محدد" },
  "план без ответа о ролях|плана без ответа о ролях|планов без ответа о ролях": {
    en: "plan without an answer on roles|plans without an answer on roles",
    ar: "خطة دون إجابة عن الأدوار|خطتان دون إجابة عن الأدوار|خطط دون إجابة عن الأدوار|خطة دون إجابة عن الأدوار|خطة دون إجابة عن الأدوار",
  },
  "План": { en: "Plan", ar: "الخطة" },
  "Роли есть": { en: "Roles filled", ar: "الأدوار المتوفرة" },
  "Не хватает под действия": { en: "Missing for actions", ar: "ناقص للإجراءات" },
  "Не хватает": { en: "Missing", ar: "ناقص" },
  "{a} из {b}": { en: "{a} of {b}", ar: "{a} من {b}" },
  "роли ещё не отмечены": { en: "roles not marked yet", ar: "لم تُحدَّد الأدوار بعد" },
  "всё закрыто": { en: "all covered", ar: "كل شيء مغطى" },
  "Команда плана": { en: "Plan team", ar: "فريق الخطة" },
  "Приглашать коллег в кабинет и делить доступ по планам пока нельзя: кабинет ведёт один человек.": {
    en: "You cannot invite colleagues or share access by plan yet: one person runs the workspace.",
    ar: "لا يمكن بعد دعوة الزملاء أو مشاركة الوصول حسب الخطة: يدير المساحة شخص واحد.",
  },
};
