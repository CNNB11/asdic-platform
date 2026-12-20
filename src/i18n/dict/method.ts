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
  // этапы: рамка, вопрос, описание, роли, цена ошибки
  "Описывает точку A": { en: "Describes point A", ar: "تصف النقطة A" },
  "Где мы сейчас?": { en: "Where are we now?", ar: "أين نحن الآن؟" },
  "Картина рынка, клиентов, конкурентов и компании; уровень зрелости; ответ, где упирается рост: аудитория, доверие, первая или повторная продажа. Отмечайте, откуда вы это знаете, и прикладывайте источники, чтобы план стоял на знании, а не на догадках.": {
    en: "A picture of the market, customers, competitors and the company; the maturity level; the answer to what holds growth back: audience, trust, the first sale or the repeat sale. Note how you know each thing and attach sources, so that the plan stands on knowledge and not on guesses.",
    ar: "صورة السوق والعملاء والمنافسين والشركة؛ مستوى النضج؛ والإجابة عمّا يعيق النمو: الجمهور، الثقة، البيع الأول أو البيع المتكرر. دوّن من أين تعرف كل معلومة وأرفق المصادر، لتقوم الخطة على المعرفة لا على التخمين.",
  },
  "Собирает данные, проверяет, что источники существуют, первым называет слабые места.": {
    en: "Collects data, checks that the sources exist, and is the first to name the weak spots.",
    ar: "يجمع البيانات، يتحقق من وجود المصادر، ويكون أول من يسمّي نقاط الضعف.",
  },
  "Выбирает главную проблему и подписывает выводы.": { en: "Chooses the main problem and signs the conclusions.", ar: "يختار المشكلة الرئيسية ويوقّع الاستنتاجات." },
  "Задаёт B и маршрут": { en: "Sets B and the route", ar: "تحدّد B والمسار" },
  "Куда хотим и как туда попасть?": { en: "Where do we want to be and how do we get there?", ar: "إلى أين نريد الوصول وكيف نصل؟" },
  "Цели с цифрами, сегменты, позиционирование, принципы продвижения, бюджет, горизонт плана. Каналы здесь не выбирают.": {
    en: "Goals with numbers, segments, positioning, promotion principles, budget, plan horizon. Channels are not chosen here.",
    ar: "أهداف بالأرقام، الشرائح، التموضع، مبادئ الترويج، الميزانية، أفق الخطة. القنوات لا تُختار هنا.",
  },
  "Предлагает варианты сегментов и сценарии, считает модели.": { en: "Suggests segment options and scenarios, calculates the models.", ar: "يقترح خيارات الشرائح والسيناريوهات ويحسب النماذج." },
  "Цели, позиционирование, бюджет.": { en: "Goals, positioning, budget.", ar: "الأهداف، التموضع، الميزانية." },
  "Самая дорогая ошибка в системе.": { en: "The most expensive mistake in the system.", ar: "أغلى خطأ في المنظومة." },
  "Даёт пути форму": { en: "Gives the route a form", ar: "تمنح المسار شكلًا" },
  "Как стратегия становится формой?": { en: "How does strategy become form?", ar: "كيف تتحوّل الاستراتيجية إلى شكل؟" },
  "Продукт и его упаковка в полном смысле английского design: бренд, предложение, сайт и опыт клиента, система контента, идея кампании.": {
    en: "The product and how it is presented, design in the full sense of the word: brand, offer, website and customer experience, content system, campaign idea.",
    ar: "المنتج وطريقة تقديمه، بالمعنى الكامل لكلمة design: العلامة التجارية، العرض، الموقع وتجربة العميل، منظومة المحتوى، فكرة الحملة.",
  },
  "Делает черновики, мудборды, варианты текстов, проверяет соответствие стратегии.": {
    en: "Makes drafts, mood boards and copy options, checks that they match the strategy.",
    ar: "يُعدّ المسودات ولوحات الإلهام وخيارات النصوص، ويتحقق من مطابقتها للاستراتيجية.",
  },
  "Выбор дизайна, большая идея и финальный облик.": { en: "The choice of design, the big idea and the final look.", ar: "اختيار التصميم، الفكرة الكبرى والمظهر النهائي." },
  "Серьёзная, вторая после стратегии. Продукт быстро не поменяешь.": {
    en: "Serious, second only to strategy. A product cannot be changed quickly.",
    ar: "جسيمة، الثانية بعد الاستراتيجية. المنتج لا يتغيّر بسرعة.",
  },
  "Ведёт по пути": { en: "Leads along the route", ar: "تقود على المسار" },
  "Как продукт доходит до клиента и как мы слышим ответ рынка?": {
    en: "How does the product reach the customer and how do we hear the market's response?",
    ar: "كيف يصل المنتج إلى العميل وكيف نسمع استجابة السوق؟",
  },
  "Путь клиента, каналы и медиаплан, поиск в ответах ИИ, план действий и ответ рынка, который уходит в Control.": {
    en: "The customer journey, channels and media plan, visibility in AI answers, the action plan and the market response that goes to Control.",
    ar: "رحلة العميل، القنوات والخطة الإعلامية، الظهور في إجابات الذكاء الاصطناعي، خطة العمل واستجابة السوق التي تنتقل إلى Control.",
  },
  "Адаптирует материалы под языки и рынки, ведёт постинг и настройки.": {
    en: "Adapts materials to languages and markets, handles posting and settings.",
    ar: "يكيّف المواد مع اللغات والأسواق ويتولى النشر والإعدادات.",
  },
  "Проверка фактов в публичном, запуск денег в рекламу.": { en: "Checking the facts in anything public, releasing money into advertising.", ar: "التحقق من الحقائق في كل ما يُنشر، وإطلاق المال في الإعلان." },
  "Самая малая. Отклонения в каналах допустимы: это тест аудитории.": {
    en: "The smallest. Deviations in the channels are acceptable: this is a test of the audience.",
    ar: "الأقل. الانحرافات في القنوات مقبولة: هذا اختبار للجمهور.",
  },
  "Меряет путь до B": { en: "Measures the route to B", ar: "تقيس المسار إلى B" },
  "Как данные помогают решать лучше?": { en: "How does data help to decide better?", ar: "كيف تساعد البيانات على قرارات أفضل؟" },
  "Контрольные точки в пределах горизонта плана: показатели и изменения рынка, панель KPI, отчёты, проверки ИИ.": {
    en: "Checkpoints within the plan horizon: metrics and market changes, the KPI panel, reports, AI checks.",
    ar: "نقاط المراجعة ضمن أفق الخطة: المؤشرات وتغيّرات السوق، لوحة KPI، التقارير، فحوص الذكاء الاصطناعي.",
  },
  "Собирает отчёты, находит отклонения.": { en: "Collects the reports and finds the deviations.", ar: "يجمع التقارير ويكتشف الانحرافات." },
  "Оценивает стратегию, дизайн и взаимодействие по ответу рынка, решает, что менять, и запускает новый круг с Analysis.": {
    en: "Assesses strategy, design and interaction by the market's response, decides what to change, and starts a new cycle from Analysis.",
    ar: "يقيّم الاستراتيجية والتصميم والتفاعل وفق استجابة السوق، يقرّر ما يُغيَّر، ويبدأ دورة جديدة من Analysis.",
  },
  // описания уровней
  "Рынок, культура и регулирование. Локализация живёт здесь, а не отдельным слоем. Опишите не меньше трёх факторов среды.": {
    en: "Market, culture and regulation. Localisation lives here, not in a separate layer. Describe at least three factors of the environment.",
    ar: "السوق والثقافة والأنظمة. التوطين مكانه هنا لا في طبقة منفصلة. صِف ثلاثة عوامل بيئية على الأقل.",
  },
  "Кто покупает, почему и где. Опишите хотя бы один сегмент полностью и отметьте один основной.": {
    en: "Who buys, why and where. Describe at least one segment in full and mark one as the main one.",
    ar: "من يشتري ولماذا وأين. صِف شريحة واحدة على الأقل وصفًا كاملًا وحدّد واحدة رئيسية.",
  },
  "Не меньше двух конкурентов, включая новых игроков. Отметьте их цвета и символы: это вход в Design.": {
    en: "At least two competitors, including new players. Note their colours and symbols: this is input for Design.",
    ar: "منافسان على الأقل، ومنهم اللاعبون الجدد. دوّن ألوانهم ورموزهم: هذا مدخل إلى Design.",
  },
  "Чем недовольны клиенты рынка. Делим клиентов по тому, у какого лидера они покупают, и по типу, собираем жалобы и неудовлетворённые потребности из отзывов, форумов и интервью. Решённая проблема становится продуктом в Design. Если отзывов в сети мало (узкая ниша, B2B), впишите вручную, что слышите от покупателей и менеджеров, а ИИ поможет разложить.": {
    en: "What the market's customers are unhappy with. We split customers by the leader they buy from and by type, and collect complaints and unmet needs from reviews, forums and interviews. A solved problem becomes a product in Design. If there are few reviews online (a narrow niche, B2B), enter by hand what you hear from buyers and sales managers, and the AI will help to sort it.",
    ar: "ما الذي لا يرضي عملاء السوق. نقسّم العملاء بحسب الشركة الرائدة التي يشترون منها وبحسب النوع، ونجمع الشكاوى والاحتياجات غير الملبّاة من المراجعات والمنتديات والمقابلات. المشكلة التي تُحلّ تصبح منتجًا في Design. إن كانت المراجعات على الإنترنت قليلة (مجال ضيق، B2B) فاكتب يدويًا ما تسمعه من المشترين ومسؤولي المبيعات، وسيساعد الذكاء الاصطناعي في ترتيبه.",
  },
  "Средние цифры отрасли и страны: конверсия, средний чек, цена заявки, повторные покупки. По ним вердикт калькулятора цели становится обоснованным, а не гаданием. Глубокая стратегия.": {
    en: "Average figures for the industry and the country: conversion, average order value, cost per lead, repeat purchases. With them the verdict of the goal calculator is grounded, not a guess. Deep strategy.",
    ar: "متوسطات القطاع والبلد: معدل التحويل، متوسط قيمة الطلب، كلفة العميل المحتمل، المشتريات المتكررة. بها يصبح حكم حاسبة الهدف مبنيًا على أساس لا على التخمين. استراتيجية معمّقة.",
  },
  "Ресурсы и возможности. Честно: хотя бы одна сильная и одна слабая сторона.": {
    en: "Resources and capabilities. Honestly: at least one strength and one weakness.",
    ar: "الموارد والإمكانات. بصدق: نقطة قوة واحدة ونقطة ضعف واحدة على الأقل.",
  },
  "Шкала по пяти этапам ASDIC: нет, от случая к случаю, системно.": {
    en: "A scale across the five ASDIC stages: none, occasional, systematic.",
    ar: "مقياس عبر مراحل ASDIC الخمس: غير موجود، من حين لآخر، بشكل منهجي.",
  },
  "Главная проблема: аудитория, доверие, первая или повторная продажа. Повторную не пропускаем: так виден отток. Здесь же фиксируем точку A и глубину Design. Решает человек.": {
    en: "The main problem: audience, trust, the first sale or the repeat sale. We do not skip the repeat sale: that is how churn becomes visible. Point A and the depth of Design are fixed here too. A person decides.",
    ar: "المشكلة الرئيسية: الجمهور، الثقة، البيع الأول أو البيع المتكرر. لا نتجاوز البيع المتكرر: به يظهر تسرّب العملاء. وهنا نثبّت النقطة A وعمق Design. يقرّر الإنسان.",
  },
  "Сколько нужно продавать, чтобы прийти к желаемому доходу. Вписываете доход к сроку, средний чек и конверсию, платформа считает продажи, заявки и обращения в месяц и в день и говорит, насколько это реально. Цифры вносит или проверяет человек: это расчёт, а не решение. Решение принимается на уровне «Цели с цифрами».": {
    en: "How much you need to sell to reach the income you want. You enter the income by a date, the average order value and the conversion; the platform calculates sales, leads and enquiries per month and per day and says how realistic it is. A person enters or checks the figures: this is a calculation, not a decision. The decision is made at the “Goals with numbers” level.",
    ar: "كم يجب أن تبيع لتصل إلى الدخل المطلوب. تُدخل الدخل المستهدف بحلول تاريخ معيّن ومتوسط قيمة الطلب ومعدل التحويل، فتحسب المنصة المبيعات والطلبات والاستفسارات شهريًا ويوميًا وتبيّن مدى واقعية ذلك. الأرقام يُدخلها أو يراجعها الإنسان: هذا حساب لا قرار. القرار يُتخذ في مستوى «أهداف بالأرقام».",
  },
  "Куда именно и к какому сроку. Пока нет данных, любая цель и стратегия — гипотеза, которую предстоит проверить. Решает человек.": {
    en: "Where exactly and by when. Until there is data, any goal and strategy is a hypothesis that still has to be tested. A person decides.",
    ar: "إلى أين تحديدًا وبحلول أي موعد. ما دامت البيانات غائبة فكل هدف واستراتيجية فرضية تنتظر الاختبار. يقرّر الإنسان.",
  },
  "Сколько стоит привлечь клиента и сколько он приносит: маржа с продажи, ценность клиента за всё время (LTV), окупаемость рекламы и точка безубыточности. Платформа считает сама, человек проверяет исходные цифры. Глубокая стратегия.": {
    en: "What it costs to win a customer and what the customer brings: margin per sale, customer lifetime value (LTV), return on advertising and the break-even point. The platform calculates it, a person checks the input figures. Deep strategy.",
    ar: "كم يكلّف اكتساب العميل وكم يدرّ: هامش البيع، قيمة العميل مدى التعامل (LTV)، عائد الإعلان ونقطة التعادل. المنصة تحسب، والإنسان يراجع الأرقام المُدخلة. استراتيجية معمّقة.",
  },
  "Что будет с целью, если изменится цена или конверсия. Платформа пересчитывает расчёт цели: сколько продаж и заявок в день понадобится. Глубокая стратегия.": {
    en: "What happens to the goal if the price or the conversion changes. The platform recalculates the goal maths: how many sales and leads a day will be needed. Deep strategy.",
    ar: "ماذا يحدث للهدف إذا تغيّر السعر أو معدل التحويل. تعيد المنصة حساب الهدف: كم عملية بيع وطلب ستلزم يوميًا. استراتيجية معمّقة.",
  },
  "Для кого делаем. ИИ предлагает варианты, сегмент выбирает человек. На старте лучше один сегмент.": {
    en: "Who we do it for. The AI suggests options, a person chooses the segment. At the start one segment is better.",
    ar: "لمن نعمل. يقترح الذكاء الاصطناعي الخيارات ويختار الإنسان الشريحة. في البداية شريحة واحدة أفضل.",
  },
  "Какое место занимаем в голове клиента. Решает человек.": { en: "The place we hold in the customer's mind. A person decides.", ar: "المكانة التي نحتلها في ذهن العميل. يقرّر الإنسان." },
  "Повторяемый посыл, а не хаотичная настройка модных инструментов.": {
    en: "A repeatable message, not a chaotic set-up of fashionable tools.",
    ar: "رسالة قابلة للتكرار، لا ضبطًا عشوائيًا لأدوات رائجة.",
  },
  "Сколько вкладываем и во что. Решает человек.": { en: "How much we invest and in what. A person decides.", ar: "كم نستثمر وفي ماذا. يقرّر الإنسان." },
  "Без планирования всё в хаосе, о масштабе можно забыть. Решает человек.": {
    en: "Without planning everything is chaos and scale is out of reach. A person decides.",
    ar: "من دون تخطيط يعمّ الفوضى ويصبح التوسّع بعيد المنال. يقرّر الإنسان.",
  },
  "Ценностное предложение: какую проблему ниши решаем, каким продуктом и на чём выигрываем у лидеров. Для клиентов, которым цена уже не главное, продуктом становится скорость, сервис, гарантия или гибкая оплата. Решает человек.": {
    en: "The value proposition: which problem of the niche we solve, with which product, and where we beat the leaders. For customers for whom price is no longer the main thing, the product becomes speed, service, a guarantee or flexible payment. A person decides.",
    ar: "عرض القيمة: أي مشكلة في المجال نحلّ، وبأي منتج، وبماذا نتفوق على الشركات الرائدة. للعملاء الذين لم يعد السعر همّهم الأول يصبح المنتج هو السرعة أو الخدمة أو الضمان أو مرونة الدفع. يقرّر الإنسان.",
  },
  "Комплектация, тарифы, цена, условия.": { en: "Packages, price plans, price, terms.", ar: "الباقات، خطط الأسعار، السعر، الشروط." },
  "Физическая упаковка, в B2B презентация, спецификация и КП: всё, что раскладывает утверждённый продукт на носители.": {
    en: "Physical packaging, and in B2B the presentation, the specification and the commercial proposal: everything that puts the approved product onto its carriers.",
    ar: "العبوة المادية، وفي B2B العرض التقديمي والمواصفات والعرض التجاري: كل ما يضع المنتج المعتمد على وسائطه.",
  },
  "Имя, айдентика, тон, по которым нас узнают везде. Имя и финальный облик решает человек.": {
    en: "The name, identity and tone by which we are recognised everywhere. A person decides the name and the final look.",
    ar: "الاسم والهوية والنبرة التي نُعرف بها في كل مكان. الاسم والمظهر النهائي يقرّرهما الإنسان.",
  },
  "Сайт, покупка и сервис на каждом шаге.": { en: "The website, the purchase and the service at every step.", ar: "الموقع والشراء والخدمة في كل خطوة." },
  "О чём и как говорим. Решает человек.": { en: "What we talk about and how. A person decides.", ar: "عمّ نتحدث وكيف. يقرّر الإنسان." },
  "Claude собирает бриф из утверждённых записей плана (сегмент, позиционирование, большая идея, бренд, конкуренты) и верстает визуал кодом: бренд-борд со знаком, палитрой и шрифтом или готовый макет креатива с настоящим текстом. Человек принимает его или берёт как основу для дизайнера. Финальный облик решается в уровне «Бренд».": {
    en: "Claude builds a brief from the approved records of the plan (segment, positioning, big idea, brand, competitors) and lays out the visual in code: a brand board with a mark, palette and typeface, or a finished creative mock-up with real copy. A person accepts it or takes it as a basis for a designer. The final look is decided at the “Brand” level.",
    ar: "يُعدّ Claude موجزًا من سجلات الخطة المعتمدة (الشريحة، التموضع، الفكرة الكبرى، العلامة التجارية، المنافسون) ويصمّم المرئي بالشيفرة: لوحة علامة تجارية بالشعار والألوان والخط، أو نموذجًا جاهزًا للإعلان بنص حقيقي. الإنسان يعتمده أو يأخذه أساسًا للمصمّم. المظهر النهائي يُحسم في مستوى «العلامة التجارية».",
  },
  "Find → Trust → Buy → Stay. Каждый шаг отвечает, где упирается рост: аудитория, доверие, монетизация, возврат.": {
    en: "Find → Trust → Buy → Stay. Each step answers what holds growth back: audience, trust, monetisation, return.",
    ar: "Find → Trust → Buy → Stay. كل خطوة تجيب عمّا يعيق النمو: الجمهور، الثقة، تحقيق الدخل، العودة.",
  },
  "Какие площадки и каналы нужны, а какие нет, и какими инструментами их вести: сайт, соцсети, мессенджеры, реклама, CRM и автоматизация. Язык Design повторяется в каждой точке контакта.": {
    en: "Which platforms and channels are needed and which are not, and which tools to run them with: website, social networks, messengers, advertising, CRM and automation. The language of Design is repeated at every touchpoint.",
    ar: "أي المنصات والقنوات لازمة وأيها لا، وبأي أدوات تُدار: الموقع، شبكات التواصل، تطبيقات المراسلة، الإعلان، CRM والأتمتة. لغة Design تتكرر في كل نقطة تواصل.",
  },
  "Сколько денег в месяц идёт в каждый канал и сколько заявок и продаж это даст. Платформа считает прогноз по цене заявки и конверсии. Глубокая стратегия.": {
    en: "How much money a month goes into each channel and how many leads and sales it will bring. The platform calculates the forecast from the cost per lead and the conversion. Deep strategy.",
    ar: "كم من المال يذهب شهريًا إلى كل قناة وكم طلبًا وعملية بيع سيجلب. تحسب المنصة التوقع من كلفة العميل المحتمل ومعدل التحويل. استراتيجية معمّقة.",
  },
  "Темы по неделям на первые 13 недель: из большой идеи, принципов продвижения и проблем ниши. Глубокая стратегия.": {
    en: "Topics by week for the first 13 weeks: from the big idea, the promotion principles and the niche problems. Deep strategy.",
    ar: "موضوعات أسبوعية لأول 13 أسبوعًا: من الفكرة الكبرى ومبادئ الترويج ومشكلات المجال. استراتيجية معمّقة.",
  },
  "Оригинальное, датированное, проверенное знание. Факты в публичном проверяет человек.": {
    en: "Original, dated, verified knowledge. A person checks the facts in anything public.",
    ar: "معرفة أصلية مؤرَّخة ومتحقَّق منها. الحقائق في كل ما يُنشر يراجعها الإنسان.",
  },
  "Обязательный результат этапа: кто делает, сроки, бюджет, процессы.": {
    en: "The mandatory result of the stage: who does what, deadlines, budget, processes.",
    ar: "النتيجة الإلزامية للمرحلة: من ينفّذ، المواعيد، الميزانية، الإجراءات.",
  },
  "Запуск денег в рекламу, ответ на жалобу или кризис, первая публикация на новом рынке. Это необратимо и выходит наружу, поэтому решает человек.": {
    en: "Releasing money into advertising, answering a complaint or a crisis, the first publication in a new market. It is irreversible and public, so a person decides.",
    ar: "إطلاق المال في الإعلان، الرد على شكوى أو أزمة، أول نشر في سوق جديدة. هذا لا رجعة فيه ويظهر للعلن، ولذلك يقرّر الإنسان.",
  },
  "Лиды, отзывы, данные CRM уходят в Control.": { en: "Leads, reviews and CRM data go to Control.", ar: "العملاء المحتملون والمراجعات وبيانات CRM تنتقل إلى Control." },
  "В пределах горизонта плана.": { en: "Within the plan horizon.", ar: "ضمن أفق الخطة." },
  "Панель KPI и отчёты. ИИ собирает и находит отклонения. Повторные продажи и отток, если такую цель поставила Strategy.": {
    en: "The KPI panel and reports. The AI collects them and finds the deviations. Repeat sales and churn, if Strategy set such a goal.",
    ar: "لوحة KPI والتقارير. يجمعها الذكاء الاصطناعي ويكتشف الانحرافات. المبيعات المتكررة وتسرّب العملاء إن وضعت Strategy هدفًا كهذا.",
  },
  "ИИ читает факт по целям из Контроля и сигналы рынка и пишет, что пошло не так, почему и что поменять. Глубокая стратегия.": {
    en: "The AI reads the actuals for the goals from Control and the market signals, and writes what went wrong, why, and what to change. Deep strategy.",
    ar: "يقرأ الذكاء الاصطناعي النتائج الفعلية للأهداف من المتابعة وإشارات السوق، ويكتب ما الذي لم يسر كما يجب ولماذا وما الذي يُغيَّر. استراتيجية معمّقة.",
  },
  "От новшеств никто не застрахован.": { en: "No one is insured against novelty.", ar: "لا أحد بمنأى عن المستجدات." },
  "Пять проверок Бернарда Марра: затраты, управление, ответственность, метрика, люди.": {
    en: "Bernard Marr's five checks: costs, governance, accountability, metrics, people.",
    ar: "فحوص برنارد مار الخمسة: التكاليف، الحوكمة، المسؤولية، المقاييس، الأشخاص.",
  },
  "Стратегия, дизайн и взаимодействие по ответу рынка. Единство дизайн-языка: индекс по точкам контакта, связь элементов со стратегией, узнавание.": {
    en: "Strategy, design and interaction judged by the market's response. Unity of the design language: an index across touchpoints, the link between the elements and the strategy, recognition.",
    ar: "الاستراتيجية والتصميم والتفاعل وفق استجابة السوق. وحدة لغة التصميم: مؤشر عبر نقاط التواصل، ارتباط العناصر بالاستراتيجية، وسهولة التعرّف.",
  },
  "Что менять: стратегию, дизайн или каналы. Запуск нового круга с Analysis: достигнутая B становится новой точкой A. Решает человек.": {
    en: "What to change: strategy, design or channels. A new cycle starts from Analysis: the B that was reached becomes the new point A. A person decides.",
    ar: "ما الذي يُغيَّر: الاستراتيجية أم التصميم أم القنوات. تبدأ دورة جديدة من Analysis: النقطة B التي تحققت تصبح النقطة A الجديدة. يقرّر الإنسان.",
  },
  // требования уровней
  "Не меньше 3 факторов среды": { en: "At least 3 factors of the environment", ar: "3 عوامل بيئية على الأقل" },
  "Хотя бы 1 фактор регулирования": { en: "At least 1 regulation factor", ar: "عامل تنظيمي واحد على الأقل" },
  "Хотя бы 1 сегмент": { en: "At least 1 segment", ar: "شريحة واحدة على الأقل" },
  "Отмечен основной сегмент": { en: "The main segment is marked", ar: "حُدّدت الشريحة الرئيسية" },
  "Не меньше 2 конкурентов": { en: "At least 2 competitors", ar: "منافسان على الأقل" },
  "Не меньше 2 проблем": { en: "At least 2 problems", ar: "مشكلتان على الأقل" },
  "Хотя бы 1 сильная боль": { en: "At least 1 strong pain", ar: "مشكلة حادّة واحدة على الأقل" },
  "Не меньше 2 бенчмарков": { en: "At least 2 benchmarks", ar: "معياران مرجعيان على الأقل" },
  "Хотя бы 1 сильная сторона": { en: "At least 1 strength", ar: "نقطة قوة واحدة على الأقل" },
  "Хотя бы 1 слабая сторона": { en: "At least 1 weakness", ar: "نقطة ضعف واحدة على الأقل" },
  "Оценены все 5 этапов": { en: "All 5 stages are rated", ar: "قُيّمت المراحل الخمس كلها" },
  "Подписанное решение": { en: "A signed decision", ar: "قرار موقَّع" },
  "Проверенный расчёт": { en: "A reviewed calculation", ar: "حساب مُراجَع" },
  "Хотя бы 1 подписанная цель": { en: "At least 1 signed goal", ar: "هدف موقَّع واحد على الأقل" },
  "Хотя бы 2 сценария": { en: "At least 2 scenarios", ar: "سيناريوهان على الأقل" },
  "Хотя бы 1 подписанный сегмент": { en: "At least 1 signed segment", ar: "شريحة موقَّعة واحدة على الأقل" },
  "Хотя бы 1 принцип": { en: "At least 1 principle", ar: "مبدأ واحد على الأقل" },
  "Хотя бы 1 предложение": { en: "At least 1 offer", ar: "عرض واحد على الأقل" },
  "Хотя бы 1 элемент упаковки": { en: "At least 1 packaging item", ar: "عنصر تقديم واحد على الأقل" },
  "Подписанное решение по бренду": { en: "A signed brand decision", ar: "قرار موقَّع بشأن العلامة التجارية" },
  "Не меньше 3 точек опыта": { en: "At least 3 experience points", ar: "3 نقاط تجربة على الأقل" },
  "Все 4 шага пути": { en: "All 4 steps of the journey", ar: "خطوات الرحلة الأربع كلها" },
  "Хотя бы 1 нужный канал": { en: "At least 1 needed channel", ar: "قناة لازمة واحدة على الأقل" },
  "Хотя бы 1 канал с бюджетом": { en: "At least 1 channel with a budget", ar: "قناة واحدة بميزانية على الأقل" },
  "Хотя бы 4 недели плана": { en: "At least 4 weeks of the plan", ar: "4 أسابيع من الخطة على الأقل" },
  "Хотя бы 1 действие": { en: "At least 1 action", ar: "إجراء واحد على الأقل" },
  "Хотя бы 1 подписанный запуск": { en: "At least 1 signed launch", ar: "إطلاق موقَّع واحد على الأقل" },
  "Хотя бы 1 контрольная точка": { en: "At least 1 checkpoint", ar: "نقطة مراجعة واحدة على الأقل" },
  "Хотя бы 1 показатель": { en: "At least 1 metric", ar: "مؤشر واحد على الأقل" },
  "Хотя бы 1 разбор": { en: "At least 1 review", ar: "مراجعة واحدة على الأقل" },
  "Все 5 проверок": { en: "All 5 checks", ar: "الفحوص الخمسة كلها" },
  // кнопки уровней
  "Найти проблемы ниши": { en: "Find niche problems", ar: "البحث عن مشكلات المجال" },
  "Найти бенчмарки": { en: "Find benchmarks", ar: "البحث عن المعايير المرجعية" },
  "Собрать визуальные концепции": { en: "Build visual concepts", ar: "إعداد المفاهيم البصرية" },
  "Подобрать каналы": { en: "Select channels", ar: "اختيار القنوات" },
  "Разобрать месяц": { en: "Review the month", ar: "مراجعة الشهر" },
  "Сделаю сам": { en: "I'll do it myself", ar: "سأنجزه بنفسي" },
  "Добавить сильную сторону": { en: "Add a strength", ar: "إضافة نقطة قوة" },
  "Добавить слабую сторону": { en: "Add a weakness", ar: "إضافة نقطة ضعف" },
  Нужен: { en: "Needed", ar: "لازمة" },
  Позже: { en: "Later", ar: "لاحقًا" },
  "Не нужен": { en: "Not needed", ar: "غير لازمة" },
};
