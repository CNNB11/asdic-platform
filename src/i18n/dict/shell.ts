import type { Dict } from "../core";

/**
 * Оболочка кабинета и мелкие формы: меню, нижняя лента на телефоне, выбор темы, профиль.
 * Этот словарь уходит в браузер вместе с меню, поэтому в нём только фразы клиентских компонентов.
 */
export const SHELL: Dict = {
  // меню
  Разделы: { en: "Sections", ar: "الأقسام" },
  "Разделы плана": { en: "Plan sections", ar: "أقسام الخطة" },
  Главная: { en: "Home", ar: "الرئيسية" },
  Клиенты: { en: "Clients", ar: "العملاء" },
  "Мои планы": { en: "My plans", ar: "خططي" },
  Планы: { en: "Plans", ar: "الخطط" },
  Команда: { en: "Team", ar: "الفريق" },
  Инструменты: { en: "Tools", ar: "الأدوات" },
  Анкеты: { en: "Questionnaires", ar: "الاستبيانات" },
  Калькулятор: { en: "Calculator", ar: "الحاسبة" },
  Визуалы: { en: "Visuals", ar: "الهوية البصرية" },
  Контент: { en: "Content", ar: "المحتوى" },
  Законы: { en: "Laws", ar: "القوانين" },
  скоро: { en: "soon", ar: "قريبًا" },
  Админ: { en: "Admin", ar: "الإدارة" },
  Управление: { en: "Management", ar: "لوحة الإدارة" },
  Я: { en: "Me", ar: "حسابي" },
  "Этап закрыт": { en: "Stage closed", ar: "المرحلة مغلقة" },
  // счётчик кредитов
  Кредиты: { en: "Credits", ar: "الأرصدة" },
  "без лимита": { en: "unlimited", ar: "بلا حد" },
  "До {date}": { en: "Until {date}", ar: "حتى {date}" },
  Тариф: { en: "Subscription", ar: "الباقة" },
  Пополнить: { en: "Top up", ar: "شحن الرصيد" },
  "Тариф и кредиты": { en: "Subscription and credits", ar: "الباقة والأرصدة" },
  "{n} кр.": { en: "{n} cr.", ar: "{n} رصيد" },
  Консультант: { en: "Consultant", ar: "المستشار" },
  // меню и шапка открытого плана
  План: { en: "Plan", ar: "الخطة" },
  Анализ: { en: "Analysis", ar: "التحليل" },
  Стратегия: { en: "Strategy", ar: "الاستراتيجية" },
  Дизайн: { en: "Design", ar: "التصميم" },
  Взаимодействие: { en: "Interaction", ar: "التفاعل" },
  Контроль: { en: "Control", ar: "المتابعة" },
  Проверка: { en: "Review", ar: "المراجعة" },
  Противоречия: { en: "Contradictions", ar: "التناقضات" },
  Источники: { en: "Sources", ar: "المصادر" },
  Документы: { en: "Documents", ar: "المستندات" },
  "Все записи": { en: "All records", ar: "جميع السجلات" },
  "Профиль компании": { en: "Company profile", ar: "ملف الشركة" },
  факт: { en: "actuals", ar: "الفعلي" },
  "Этап {l} · {title}": { en: "Stage {l} · {title}", ar: "المرحلة {l} · {title}" },
  Глубокая: { en: "Deep", ar: "معمّقة" },
  Стандарт: { en: "Standard", ar: "قياسي" },
  "Контроль: пора внести факт по целям за {date}": { en: "Control: time to enter the actuals for the goals for {date}", ar: "المتابعة: حان وقت إدخال النتائج الفعلية للأهداف عن {date}" },
  // тема
  "Тема оформления": { en: "Theme", ar: "المظهر" },
  Тёмная: { en: "Dark", ar: "داكن" },
  Светлая: { en: "Light", ar: "فاتح" },
  "Как в системе": { en: "Same as system", ar: "مثل النظام" },
  "Чёрный фон, как у знаков ASDIC™ и Methodesk": { en: "Black background, like the ASDIC™ and Methodesk marks", ar: "خلفية سوداء، مثل شعارَي ASDIC™ و Methodesk" },
  "Светлый фон: удобно читать долго и показывать на проекторе": { en: "Light background: easy for long reading and for a projector", ar: "خلفية فاتحة: مريحة للقراءة الطويلة وللعرض على الشاشة" },
  "Меняется вместе с темой вашего компьютера": { en: "Follows the theme of your computer", ar: "يتغيّر مع مظهر جهازك" },
  // профиль
  Имя: { en: "Name", ar: "الاسم" },
  Почта: { en: "Email", ar: "البريد الإلكتروني" },
  "Этим именем подписываются решения и закрытые этапы. Почта служит для входа и не меняется здесь.": {
    en: "Decisions and closed stages are signed with this name. The email is used to log in and cannot be changed here.",
    ar: "بهذا الاسم تُوقَّع القرارات والمراحل المغلقة. البريد الإلكتروني يُستخدم لتسجيل الدخول ولا يُغيَّر من هنا.",
  },
  "Напишите имя: им подписываются решения и документы.": { en: "Enter a name: decisions and documents are signed with it.", ar: "اكتب الاسم: به تُوقَّع القرارات والمستندات." },
  "Сохранено.": { en: "Saved.", ar: "تم الحفظ." },
  Сохранить: { en: "Save", ar: "حفظ" },
  "Сохраняю…": { en: "Saving…", ar: "جارٍ الحفظ…" },
};
