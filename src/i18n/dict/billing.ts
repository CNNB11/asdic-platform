import type { Dict } from "../core";

/** Тариф и кредиты: страница, ошибки действий и кнопка оплаты (браузер и сервер) */
export const BILL: Dict = {
  "{n} кредит|{n} кредита|{n} кредитов": { en: "{n} credit|{n} credits", ar: "{n} رصيد" },
  "Тариф и кредиты": { en: "Subscription and credits", ar: "الباقة والرصيد" },
  "ИИ": { en: "AI", ar: "الذكاء الاصطناعي" },
  "Оплата тарифа": { en: "Subscription payment", ar: "دفع الباقة" },
  "Пакет кредитов": { en: "Credit pack", ar: "حزمة رصيد" },
  "Вручную": { en: "Manual", ar: "يدويًا" },
  "Кредиты на месяц": { en: "Monthly credits", ar: "رصيد الشهر" },
  "Старт": { en: "Start", ar: "البداية" },
  "Черновик уровня с поиском в интернете": { en: "Level draft with web search", ar: "مسودة مستوى مع البحث في الإنترنت" },
  "Черновик уровня по источникам": { en: "Level draft from sources", ar: "مسودة مستوى من المصادر" },
  "Варианты решения с поиском": { en: "Decision options with search", ar: "خيارات القرار مع البحث" },
  "Улучшить запись с поиском": { en: "Improve a record with search", ar: "تحسين سجل مع البحث" },
  "Улучшить запись по источникам": { en: "Improve a record from sources", ar: "تحسين سجل من المصادر" },
  "Критика записи": { en: "Critique of a record", ar: "نقد السجل" },
  "Бренд-борд или макет (один вариант)": { en: "Brand board or mock-up (one option)", ar: "لوحة هوية أو نموذج (خيار واحد)" },
  "Тренды визуала (раз в месяц на план)": { en: "Visual trends (once a month per plan)", ar: "اتجاهات المرئيات (مرة شهريًا لكل خطة)" },
  "Точечная правка макета": { en: "Spot edit of a mock-up", ar: "تعديل موضعي للنموذج" },
  "Описание загруженного файла": { en: "Description of an uploaded file", ar: "وصف ملف مرفوع" },
  "Черновик вывода этапа": { en: "Stage summary draft", ar: "مسودة خلاصة المرحلة" },
  "Стартовые кредиты": { en: "Starting credits", ar: "رصيد البداية" },
  "Пакет {n} × {q}": { en: "Pack {n} × {q}", ar: "حزمة {n} × {q}" },
  "Оплата тарифа {tier}": { en: "{tier} subscription payment", ar: "دفع باقة {tier}" },
  "Кредиты тарифа {tier} на месяц": { en: "{tier} credits for the month", ar: "رصيد باقة {tier} للشهر" },
  "ИИ: {k}": { en: "AI: {k}", ar: "الذكاء الاصطناعي: {k}" },

  "Для этой операции нужно около {need}, а у вас {have}. Докупите пакет или перейдите на тариф побольше.": {
    en: "This operation needs about {need}, and you have {have}. Buy a pack or move to a bigger subscription.",
    ar: "تحتاج هذه العملية إلى نحو {need}، ولديك {have}. اشترِ حزمة أو انتقل إلى باقة أكبر.",
  },
  "На тарифе {tier} можно вести планов: {n}. Чтобы создать ещё, перейдите на тариф выше.": {
    en: "On the {tier} subscription you can keep {n} plans. To create more, move to a higher subscription.",
    ar: "في باقة {tier} يمكنك إدارة {n} خطط. لإنشاء المزيد انتقل إلى باقة أعلى.",
  },
  "Спасибо за оплату! Кредиты появятся в течение минуты.": { en: "Thank you for your payment! Credits will appear within a minute.", ar: "شكرًا على الدفع! سيظهر الرصيد خلال دقيقة." },
  "Обновить": { en: "Refresh", ar: "تحديث" },
  "Тариф меняется. Новые кредиты появятся после списания разницы, обычно в течение минуты.": {
    en: "Your subscription is changing. New credits will appear once the difference is charged, usually within a minute.",
    ar: "يجري تغيير الباقة. سيظهر الرصيد الجديد بعد خصم الفرق، عادةً خلال دقيقة.",
  },
  "Тариф": { en: "Subscription", ar: "الباقة" },
  "Платёж не прошёл. Обновите карту в кабинете оплаты.": { en: "The payment failed. Update your card in the billing portal.", ar: "لم تتم عملية الدفع. حدّث بطاقتك في بوابة الدفع." },
  "Карта, счета, отмена": { en: "Card, invoices, cancellation", ar: "البطاقة والفواتير والإلغاء" },
  "Кредиты": { en: "Credits", ar: "الرصيد" },
  "Без лимита": { en: "Unlimited", ar: "بلا حد" },
  "Тарифные: {n}, обновятся {date}. ": { en: "Subscription credits: {n}, renew on {date}. ", ar: "رصيد الباقة: {n}، يتجدد في {date}. " },
  "Тарифные: {n}. ": { en: "Subscription credits: {n}. ", ar: "رصيد الباقة: {n}. " },
  "Купленные: {n}, не сгорают.": { en: "Purchased: {n}, they never expire.", ar: "المشترى: {n}، لا ينتهي." },
  "Как считается": { en: "How it is counted", ar: "كيف يُحتسب" },
  "1 кредит = ${usd}. У каждой операции с ИИ своя цена в кредитах, вы видите её перед запуском. Неудачная операция бесплатна. Когда кредиты кончаются, ИИ останавливается, а всё сделанное остаётся.": {
    en: "1 credit = ${usd}. Each AI operation has its own price in credits, shown before you start it. A failed operation is free. When credits run out, AI stops, and everything already done stays.",
    ar: "رصيد واحد = {usd} دولار. لكل عملية ذكاء اصطناعي سعرها بالرصيد، وتراه قبل التشغيل. العملية الفاشلة مجانية. عندما ينفد الرصيد يتوقف الذكاء الاصطناعي، ويبقى كل ما أُنجز.",
  },
  "Тарифы": { en: "Subscriptions", ar: "الباقات" },
  "Период оплаты": { en: "Billing period", ar: "فترة الدفع" },
  "Помесячно": { en: "Monthly", ar: "شهريًا" },
  "За год: 2 месяца в подарок": { en: "Yearly: 2 months free", ar: "سنويًا: شهران مجانًا" },
  "Ориентир: план целиком ({levels} уровней, по черновику ИИ на каждый) стоит ≈ {min}–{max} кредитов. Меньшая цифра, если всё строится по вашим материалам; большая, если анализ рынка ИИ делает с поиском в интернете и сверстает бренд-борд.": {
    en: "Rule of thumb: a whole plan ({levels} levels, one AI draft each) costs ≈ {min}–{max} credits. The lower figure if everything is built from your materials; the higher one if AI does the market analysis with web search and lays out a brand board.",
    ar: "للاسترشاد: الخطة كاملة ({levels} مستوى، مسودة ذكاء اصطناعي لكل مستوى) تكلف ≈ {min}–{max} رصيد. الرقم الأصغر إذا بُني كل شيء من موادك، والأكبر إذا أجرى الذكاء الاصطناعي تحليل السوق بالبحث في الإنترنت وصمّم لوحة الهوية.",
  },
  "Оплата скоро заработает.": { en: "Payment will be available soon.", ar: "سيتوفر الدفع قريبًا." },
  "/ год": { en: "/ year", ar: "/ سنة" },
  "/ мес": { en: "/ month", ar: "/ شهر" },
  "Ваш тариф": { en: "Your subscription", ar: "باقتك" },
  "Перейти на тариф {tier}": { en: "Switch to {tier}", ar: "الانتقال إلى باقة {tier}" },
  "Оформить тариф {tier}": { en: "Subscribe to {tier}", ar: "الاشتراك في باقة {tier}" },
  "Докупить кредиты": { en: "Buy more credits", ar: "شراء رصيد إضافي" },
  "Купленные кредиты не сгорают и тратятся после тарифных.": { en: "Purchased credits never expire and are spent after subscription credits.", ar: "الرصيد المشترى لا ينتهي ويُستهلك بعد رصيد الباقة." },
  "Купить": { en: "Buy", ar: "شراء" },
  "Сколько стоят операции": { en: "What operations cost", ar: "كم تكلف العمليات" },
  "Цены фиксированные. Только если операция вышла необычно большой (например, сотни страниц документов), спишется больше, по её фактической стоимости.": {
    en: "Prices are fixed. Only if an operation turns out unusually large (for example, hundreds of pages of documents) will more be charged, at its actual cost.",
    ar: "الأسعار ثابتة. فقط إذا كانت العملية كبيرة على غير العادة (مثلًا مئات الصفحات من المستندات) يُخصم أكثر، حسب تكلفتها الفعلية.",
  },
  "История": { en: "History", ar: "السجل" },
  "Списаний и пополнений пока не было.": { en: "No charges or top-ups yet.", ar: "لا توجد عمليات خصم أو شحن بعد." },

  // Описания тарифов (названия и возможности переводит словарь главной)
  "Попробовать на одном плане": { en: "Try it on one plan", ar: "للتجربة على خطة واحدة" },
  "Для собственника или маркетолога": { en: "For an owner or a marketer", ar: "لصاحب العمل أو المسوّق" },
  "Для отдела маркетинга": { en: "For a marketing department", ar: "لقسم التسويق" },
  "Для агентств и консультантов с клиентами": { en: "For agencies and consultants with clients", ar: "للوكالات والمستشارين الذين لديهم عملاء" },

  // Ошибки действий
  "Подписки ещё нет": { en: "There is no subscription yet", ar: "لا يوجد اشتراك بعد" },
  "Нет действующей подписки": { en: "No active subscription", ar: "لا يوجد اشتراك فعّال" },
  "Тариф не найден": { en: "Subscription not found", ar: "الباقة غير موجودة" },
};

/** Кнопка оплаты (браузер): отдельный маленький словарь, чтобы в браузер не уходил весь BILL */
export const PAY: Dict = {
  "Открываю…": { en: "Opening…", ar: "جارٍ الفتح…" },
  "Не удалось загрузить окно оплаты": { en: "Could not load the payment window", ar: "تعذّر تحميل نافذة الدفع" },
};
