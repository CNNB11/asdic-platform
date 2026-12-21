import type { Dict } from "../core";

/** Тест готовности стратегии: страница, вопросы, результат */
export const TEST: Dict = {
  // страница теста
  "Насколько готова ваша стратегия? · ASDIC™": { en: "How ready is your strategy? · ASDIC™", ar: "ما مدى جاهزية استراتيجيتك؟ · ASDIC™" },
  "10 вопросов по пяти этапам ASDIC™: оценка по каждому этапу и место, с которого стоит начать.": {
    en: "10 questions across the five ASDIC™ stages: a score for each stage and the place to start from.",
    ar: "10 أسئلة على مراحل ASDIC™ الخمس: تقييم لكل مرحلة والموضع الذي يحسن أن تبدأ منه.",
  },
  "Бесплатный тест · 3 минуты · без регистрации": { en: "Free test · 3 minutes · no sign-up", ar: "اختبار مجاني · 3 دقائق · دون تسجيل" },
  "Насколько готова ваша стратегия?": { en: "How ready is your strategy?", ar: "ما مدى جاهزية استراتيجيتك؟" },
  "Десять вопросов, по два на каждый этап: Анализ, Стратегия, Дизайн, Взаимодействие и Контроль. Отвечайте как есть, а не как хотелось бы: результат покажет, с какого этапа начинать.": {
    en: "Ten questions, two per stage: Analysis, Strategy, Design, Interaction and Control. Answer as things are, not as you wish they were: the result shows which stage to start from.",
    ar: "عشرة أسئلة، سؤالان لكل مرحلة: التحليل، الاستراتيجية، التصميم، التفاعل والمتابعة. أجب بما هو قائم فعلًا لا بما تتمناه: النتيجة تبيّن من أي مرحلة تبدأ.",
  },

  // этапы
  Анализ: { en: "Analysis", ar: "التحليل" },
  Стратегия: { en: "Strategy", ar: "الاستراتيجية" },
  Дизайн: { en: "Design", ar: "التصميم" },
  Взаимодействие: { en: "Interaction", ar: "التفاعل" },
  Контроль: { en: "Control", ar: "المتابعة" },
  "Где мы сейчас?": { en: "Where are we now?", ar: "أين نحن الآن؟" },
  "Куда идём и как туда попасть?": { en: "Where are we going and how do we get there?", ar: "إلى أين نتجه وكيف نصل؟" },
  "Как стратегия становится формой?": { en: "How does strategy take shape?", ar: "كيف تتحوّل الاستراتيجية إلى شكل؟" },
  "Как продукт доходит до клиента?": { en: "How does the product reach the client?", ar: "كيف يصل المنتج إلى العميل؟" },
  "Как понять, что мы идём к цели?": { en: "How do we know we are moving toward the goal?", ar: "كيف نعرف أننا نتجه نحو الهدف؟" },

  // ход теста
  "Почти готово": { en: "Almost done", ar: "أوشكنا على الانتهاء" },
  "Вопрос {i} из {n}": { en: "Question {i} of {n}", ar: "السؤال {i} من {n}" },
  "остался один шаг": { en: "one step left", ar: "بقيت خطوة واحدة" },
  "осталось около {n} мин": { en: "about {n} min left", ar: "بقي نحو {n} د" },
  Назад: { en: "Back", ar: "رجوع" },
  "Куда сохранить результат?": { en: "Where should we save the result?", ar: "أين نحفظ النتيجة؟" },
  "Результат по каждому из пяти этапов появится на следующем экране. По почте мы найдём его, когда вы начнёте план, и перенесём в него.": {
    en: "The result for each of the five stages appears on the next screen. We use your email to find it when you start a plan and carry it over.",
    ar: "ستظهر نتيجة كل مرحلة من المراحل الخمس في الشاشة التالية. بالبريد نعثر عليها حين تبدأ خطتك وننقلها إليها.",
  },
  "Рабочая почта": { en: "Work email", ar: "البريد الإلكتروني للعمل" },
  "Даю согласие на обработку моей почты, чтобы сохранить результат теста.": {
    en: "I agree to my email being processed in order to save the test result.",
    ar: "أوافق على معالجة بريدي الإلكتروني لحفظ نتيجة الاختبار.",
  },
  "Как мы храним данные": { en: "How we store data", ar: "كيف نحفظ البيانات" },
  "Хочу получать письма ASDIC™ о стратегии и новых инструментах, не чаще раза в месяц. Можно отказаться в любой момент.": {
    en: "I want to receive ASDIC™ emails about strategy and new tools, no more than once a month. I can unsubscribe at any time.",
    ar: "أرغب في تلقّي رسائل ASDIC™ عن الاستراتيجية والأدوات الجديدة، بما لا يزيد على مرة في الشهر. يمكن إلغاء الاشتراك في أي وقت.",
  },
  "Считаю…": { en: "Calculating…", ar: "جارٍ الحساب…" },
  "Показать результат": { en: "Show the result", ar: "اعرض النتيجة" },
  "К вопросам": { en: "Back to questions", ar: "العودة إلى الأسئلة" },

  // ошибки формы
  "Не получилось отправить. Обновите страницу и попробуйте ещё раз.": { en: "Could not send. Refresh the page and try again.", ar: "تعذّر الإرسال. حدّث الصفحة وحاول مرة أخرى." },
  "Проверьте почту: похоже, в ней опечатка.": { en: "Check the email: it seems to contain a typo.", ar: "تحقّق من البريد الإلكتروني: يبدو أن فيه خطأ مطبعيًا." },
  "Чтобы показать результат, нужно согласие на обработку почты.": { en: "To show the result we need your consent to process the email.", ar: "لعرض النتيجة نحتاج موافقتك على معالجة البريد الإلكتروني." },
  "Ответьте на все вопросы теста.": { en: "Answer all the questions of the test.", ar: "أجب عن جميع أسئلة الاختبار." },

  // вопросы
  "Можете ли вы назвать трёх главных конкурентов и в чём каждый из них сильнее вас?": {
    en: "Can you name your three main competitors and say where each of them is stronger than you?",
    ar: "هل تستطيع تسمية أهم ثلاثة منافسين وبيان ما يتفوّق به كل منهم عليك؟",
  },
  "Да, и могу показать, откуда это знаю": { en: "Yes, and I can show how I know it", ar: "نعم، وأستطيع أن أبيّن مصدر معرفتي" },
  "Конкурентов знаю, их сильные стороны скорее предполагаю": { en: "I know the competitors; their strengths are more of a guess", ar: "أعرف المنافسين، أما نقاط قوتهم فأقرب إلى التخمين" },
  "Нет, или конкурентов у нас нет": { en: "No, or we have no competitors", ar: "لا، أو ليس لدينا منافسون" },
  "Где сейчас упирается рост вашего бизнеса?": { en: "What is holding your business growth back right now?", ar: "ما الذي يعيق نمو عملك الآن؟" },
  "Мало новых клиентов, им не хватает доверия, они не доходят до покупки или не возвращаются.": {
    en: "Too few new clients, they lack trust, they do not reach the purchase, or they do not come back.",
    ar: "عملاء جدد قليلون، أو تنقصهم الثقة، أو لا يصلون إلى الشراء، أو لا يعودون.",
  },
  "Знаю точно и вижу это в цифрах": { en: "I know exactly and see it in the numbers", ar: "أعرف بدقة وأراه في الأرقام" },
  "Есть догадка, цифрами не проверяли": { en: "I have a guess, not checked against numbers", ar: "لدي تخمين لم نتحقق منه بالأرقام" },
  "Не знаю": { en: "I do not know", ar: "لا أعرف" },
  "У вашей главной цели на год есть число и дата?": { en: "Does your main goal for the year have a number and a date?", ar: "هل لهدفك الرئيسي لهذا العام رقم وتاريخ؟" },
  "Например: выручка 90 млн ₽ к 31 декабря.": { en: "For example: revenue of 90 million by 31 December.", ar: "مثلًا: إيرادات 90 مليونًا بحلول 31 ديسمبر." },
  "Да, число и дата": { en: "Yes, a number and a date", ar: "نعم، رقم وتاريخ" },
  "Цель есть, но без числа или без срока": { en: "There is a goal, but without a number or a deadline", ar: "يوجد هدف، لكن دون رقم أو دون موعد" },
  "Цели на год нет": { en: "There is no goal for the year", ar: "لا يوجد هدف لهذا العام" },
  "Знаете ли вы, сколько заявок и продаж в месяц нужно, чтобы прийти к этой цели?": {
    en: "Do you know how many leads and sales a month you need to reach this goal?",
    ar: "هل تعرف كم طلبًا وكم عملية بيع تحتاج شهريًا لبلوغ هذا الهدف؟",
  },
  "Да, посчитано от среднего чека и конверсии": { en: "Yes, calculated from average order value and conversion", ar: "نعم، محسوب من متوسط قيمة الطلب ونسبة التحويل" },
  "Примерно, в голове": { en: "Roughly, in my head", ar: "تقريبًا، في ذهني" },
  Нет: { en: "No", ar: "لا" },
  "Может ли ваш клиент одной фразой сказать, почему стоит выбрать вас, а не конкурента?": {
    en: "Can your client say in one sentence why to choose you and not a competitor?",
    ar: "هل يستطيع عميلك أن يقول في جملة واحدة لماذا يختارك أنت لا المنافس؟",
  },
  "Да, мы это проверяли на клиентах": { en: "Yes, we have tested it with clients", ar: "نعم، اختبرنا ذلك مع العملاء" },
  "Думаем, что да, но не проверяли": { en: "We think so, but have not tested it", ar: "نظن ذلك، لكننا لم نختبره" },
  "Сайт, соцсети и коммерческое предложение говорят одно и то же и выглядят как одна компания?": {
    en: "Do your website, social media and sales proposal say the same thing and look like one company?",
    ar: "هل يقول موقعك وحساباتك الاجتماعية وعرضك التجاري الشيء نفسه وتبدو كلها شركة واحدة؟",
  },
  "Да, есть единый стиль и единые формулировки": { en: "Yes, there is one style and one wording", ar: "نعم، لدينا أسلوب موحّد وصياغة موحّدة" },
  Частично: { en: "Partly", ar: "جزئيًا" },
  "Каждый канал живёт сам по себе": { en: "Each channel lives on its own", ar: "كل قناة تعمل بمعزل عن غيرها" },
  "Есть ли у вас план действий: кто что делает и к какому сроку?": { en: "Do you have an action plan: who does what and by when?", ar: "هل لديك خطة عمل: من يفعل ماذا وبحلول أي موعد؟" },
  "Да, с ответственными и сроками": { en: "Yes, with owners and deadlines", ar: "نعم، مع المسؤولين والمواعيد" },
  "Есть список дел без сроков и ответственных": { en: "There is a to-do list without deadlines or owners", ar: "توجد قائمة مهام دون مواعيد أو مسؤولين" },
  "Знаете ли вы, какие каналы приводят клиентов, а какие только тратят деньги?": {
    en: "Do you know which channels bring clients and which only spend money?",
    ar: "هل تعرف أي القنوات تجلب العملاء وأيها يستهلك المال فقط؟",
  },
  "Да, по цифрам": { en: "Yes, from the numbers", ar: "نعم، من الأرقام" },
  Примерно: { en: "Roughly", ar: "تقريبًا" },
  "Как часто вы сверяете фактические цифры с планом?": { en: "How often do you compare actual numbers with the plan?", ar: "كم مرة تقارن الأرقام الفعلية بالخطة؟" },
  "Каждый месяц или чаще": { en: "Every month or more often", ar: "كل شهر أو أكثر" },
  "Раз в квартал или реже": { en: "Once a quarter or less often", ar: "مرة كل ربع سنة أو أقل" },
  "Не сверяем": { en: "We do not compare", ar: "لا نقارن" },
  "Записано ли, кто, когда и почему принял ключевые решения по стратегии?": {
    en: "Is it written down who made the key strategy decisions, when and why?",
    ar: "هل هو مدوَّن من اتخذ القرارات الأساسية في الاستراتيجية ومتى ولماذا؟",
  },
  "Да, это можно найти и показать": { en: "Yes, it can be found and shown", ar: "نعم، يمكن العثور عليه وعرضه" },
  "Частично, в переписке и протоколах": { en: "Partly, in messages and meeting notes", ar: "جزئيًا، في المراسلات والمحاضر" },

  // результат
  "Результат теста готовности · ASDIC™": { en: "Readiness test result · ASDIC™", ar: "نتيجة اختبار الجاهزية · ASDIC™" },
  "Результат теста": { en: "Test result", ar: "نتيجة الاختبار" },
  "{n} из 100": { en: "{n} out of 100", ar: "{n} من 100" },
  "Стратегия в хорошей форме": { en: "Your strategy is in good shape", ar: "استراتيجيتك في حالة جيدة" },
  "Начните с этапа {letter}, «{name}»": { en: "Start with stage {letter}, {name}", ar: "ابدأ من المرحلة {letter}، «{name}»" },
  "Готовых этапов: {g}, с пробелами: {y}, с большим пробелом: {r}.": { en: "Stages ready: {g}, with gaps: {y}, with a big gap: {r}.", ar: "مراحل جاهزة: {g}، فيها ثغرات: {y}، فيها ثغرة كبيرة: {r}." },
  "Самое ценное для вас сейчас: регулярная сверка факта с целью и журнал решений.": {
    en: "The most valuable thing for you now is a regular check of actuals against the goal and a decision log.",
    ar: "الأثمن لك الآن: مقارنة منتظمة بين الفعلي والهدف وسجلّ للقرارات.",
  },
  "Этапы ASDIC™ идут по порядку, поэтому начинать стоит с первого, где большой пробел.": {
    en: "ASDIC™ stages go in order, so it is best to start with the first one that has a big gap.",
    ar: "مراحل ASDIC™ تسير بالترتيب، لذا يحسن البدء من أول مرحلة فيها ثغرة كبيرة.",
  },
  "Этапы ASDIC™ идут по порядку, поэтому начинать стоит с первого, где есть пробелы.": {
    en: "ASDIC™ stages go in order, so it is best to start with the first one that has gaps.",
    ar: "مراحل ASDIC™ تسير بالترتيب، لذا يحسن البدء من أول مرحلة فيها ثغرات.",
  },
  "Сохранить и начать план": { en: "Save and start a plan", ar: "احفظ وابدأ الخطة" },
  "Пример стратегии": { en: "Sample strategy", ar: "مثال على استراتيجية" },
  "Готовность по этапам": { en: "Readiness by stage", ar: "الجاهزية حسب المرحلة" },
  "{name}: {v} из 100": { en: "{name}: {v} out of 100", ar: "{name}: {v} من 100" },
  "Столбики сравнивают этапы между собой, по 100 баллов на этап.": { en: "The bars compare the stages with each other, 100 points per stage.", ar: "الأعمدة تقارن المراحل ببعضها، 100 نقطة لكل مرحلة." },
  "Начать отсюда": { en: "Start here", ar: "ابدأ من هنا" },
  Готово: { en: "Ready", ar: "جاهزة" },
  "Есть пробелы": { en: "Has gaps", ar: "فيها ثغرات" },
  "Большой пробел": { en: "Big gap", ar: "ثغرة كبيرة" },
  "Что будет после регистрации": { en: "What happens after you sign up", ar: "ماذا يحدث بعد التسجيل" },
  "Вы создадите план с точками A и B и сразу попадёте в этап «{name}». ИИ предложит черновики, вы проверите их и подпишете решения, которые остаются за человеком. Регистрация бесплатная, на старте {n} кредитов.": {
    en: "You create a plan with points A and B and go straight to the {name} stage. AI suggests drafts, you review them and sign the decisions that stay with a human. Sign-up is free, with {n} credits to start.",
    ar: "ستنشئ خطة بالنقطتين A وB وتنتقل مباشرة إلى مرحلة «{name}». الذكاء الاصطناعي يقترح المسودات، وأنت تراجعها وتوقّع القرارات التي تبقى للإنسان. التسجيل مجاني، ومعه {n} رصيدًا للبداية.",
  },
  "Начать бесплатно": { en: "Start free", ar: "ابدأ مجانًا" },
  "В кабинете на вашем языке уже работают меню, главная, планы, клиенты, настройки и весь план стратегии: этапы, записи, проверка, документы, контроль и команда. Из инструментов уже переведены анкеты, калькулятор цели, визуалы и контент; светофор решений и оплата пока на русском.": {
    en: "In the workspace the menu, home, plans, clients, settings and the whole strategy plan already work in your language: stages, records, checks, documents, control and team. Of the tools, questionnaires, the goal calculator, visuals and content are translated; the decision traffic light and billing are still in Russian.",
    ar: "في مساحة العمل تعمل بلغتك القائمة والرئيسية والخطط والعملاء والإعدادات وخطة الاستراتيجية كاملة: المراحل والسجلات والفحص والمستندات والمتابعة والفريق. من الأدوات تُرجمت الاستبيانات وحاسبة الهدف والهوية البصرية والمحتوى، وما زالت إشارة القرارات والدفع بالروسية.",
  },
  "Результат сохранён по этой ссылке. Тест показывает картину по вашим ответам и не заменяет разбор с экспертом.": {
    en: "The result is saved at this link. The test shows the picture based on your answers and does not replace a review with an expert.",
    ar: "النتيجة محفوظة على هذا الرابط. الاختبار يعرض الصورة بحسب إجاباتك ولا يغني عن مراجعة مع خبير.",
  },

  // советы по этапам
  "Вы знаете рынок и своё узкое место. В ASDIC этот этап пройдёт быстро: перенесёте то, что знаете, и приложите источники.": {
    en: "You know the market and your bottleneck. In ASDIC this stage will go quickly: you bring in what you know and attach the sources.",
    ar: "أنت تعرف السوق ونقطة الاختناق لديك. في ASDIC ستمرّ هذه المرحلة سريعًا: تنقل ما تعرفه وترفق المصادر.",
  },
  "Картина есть, но часть выводов держится на догадках. ASDIC проверит их по источникам и покажет, где не хватает фактов.": {
    en: "There is a picture, but some conclusions rest on guesses. ASDIC checks them against sources and shows where facts are missing.",
    ar: "الصورة موجودة، لكن بعض الاستنتاجات قائم على التخمين. ASDIC يتحقق منها بالمصادر ويبيّن أين تنقص الحقائق.",
  },
  "Без ясной точки A любая стратегия строится на ощущениях. Начните с анализа: рынок, клиенты, конкуренты и главное узкое место.": {
    en: "Without a clear point A any strategy is built on feelings. Start with analysis: market, clients, competitors and the main bottleneck.",
    ar: "دون نقطة A واضحة تُبنى أي استراتيجية على الانطباعات. ابدأ بالتحليل: السوق، العملاء، المنافسون وأهم نقطة اختناق.",
  },
  "Цель посчитана. Осталось связать её с сегментами, бюджетом и сроками, чтобы каждое действие вело к ней.": {
    en: "The goal is calculated. What remains is to tie it to segments, budget and deadlines so that every action leads to it.",
    ar: "الهدف محسوب. بقي ربطه بالشرائح والميزانية والمواعيد ليقود كل إجراء إليه.",
  },
  "Цель есть, но не разложена на заявки и продажи. Калькулятор цели покажет, реальна ли она и что для этого нужно в месяц.": {
    en: "There is a goal, but it is not broken down into leads and sales. The goal calculator shows whether it is realistic and what it takes per month.",
    ar: "الهدف موجود، لكنه غير مفصَّل إلى طلبات ومبيعات. حاسبة الهدف تبيّن هل هو واقعي وما المطلوب شهريًا.",
  },
  "Нет цели с числом и сроком, значит, нечем мерить успех. Здесь вы зададите точку B и маршрут к ней.": {
    en: "No goal with a number and a deadline means there is nothing to measure success with. Here you set point B and the route to it.",
    ar: "لا هدف برقم وموعد يعني أنه لا شيء تقيس به النجاح. هنا تحدّد النقطة B والطريق إليها.",
  },
  "Предложение и облик согласованы. ASDIC будет следить, чтобы новые материалы им не противоречили.": {
    en: "The offer and the look are aligned. ASDIC will make sure new materials do not contradict them.",
    ar: "العرض والمظهر متّسقان. ASDIC سيحرص على ألا تناقضهما المواد الجديدة.",
  },
  "Предложение есть, но не проверено или звучит по-разному в разных местах. Соберём одно предложение и одну систему облика.": {
    en: "There is an offer, but it is untested or sounds different in different places. We will put together one offer and one visual system.",
    ar: "العرض موجود، لكنه غير مختبَر أو يختلف من موضع لآخر. سنجمع عرضًا واحدًا ونظامًا بصريًا واحدًا.",
  },
  "Клиенту трудно понять, почему именно вы. Этап Design собирает предложение, бренд и опыт клиента из выводов стратегии.": {
    en: "It is hard for a client to see why you. The Design stage builds the offer, the brand and the client experience from the strategy's conclusions.",
    ar: "يصعب على العميل أن يفهم لماذا أنت بالذات. مرحلة Design تبني العرض والعلامة وتجربة العميل من استنتاجات الاستراتيجية.",
  },
  "План действий и каналы под контролем. Дальше важна регулярная сверка с фактом.": {
    en: "The action plan and channels are under control. What matters next is a regular check against actuals.",
    ar: "خطة العمل والقنوات تحت السيطرة. المهم بعد ذلك المقارنة المنتظمة بالفعلي.",
  },
  "Дела есть, но без сроков или без понимания, какие каналы работают. Разложим каналы на «нужен», «позже» и «не нужен».": {
    en: "There are tasks, but without deadlines or without knowing which channels work. We will sort channels into “needed”, “later” and “not needed”.",
    ar: "توجد مهام، لكن دون مواعيد أو دون معرفة أي القنوات تعمل. سنصنّف القنوات إلى «مطلوبة» و«لاحقًا» و«غير مطلوبة».",
  },
  "Нет плана, кто и что делает. Этап Interaction превращает стратегию в действия с ответственными и сроками.": {
    en: "There is no plan of who does what. The Interaction stage turns strategy into actions with owners and deadlines.",
    ar: "لا توجد خطة تبيّن من يفعل ماذا. مرحلة Interaction تحوّل الاستراتيجية إلى إجراءات لها مسؤولون ومواعيد.",
  },
  "Вы сверяете факт с планом и помните, почему принимали решения. Это редкость.": {
    en: "You compare actuals with the plan and remember why decisions were made. That is rare.",
    ar: "أنت تقارن الفعلي بالخطة وتتذكر لماذا اتُّخذت القرارات. هذا نادر.",
  },
  "Сверки бывают, но редко, а решения теряются в переписке. ASDIC напоминает о сверке и хранит журнал подписанных решений.": {
    en: "Checks happen, but rarely, and decisions get lost in messages. ASDIC reminds you of the check and keeps a log of signed decisions.",
    ar: "المقارنات تحدث لكن نادرًا، والقرارات تضيع في المراسلات. ASDIC يذكّر بالمقارنة ويحفظ سجلّ القرارات الموقَّعة.",
  },
  "Без сверки отклонение видно только в конце года. Control сравнивает факт с целью каждый месяц.": {
    en: "Without a check a deviation is visible only at the end of the year. Control compares actuals with the goal every month.",
    ar: "دون مقارنة لا يظهر الانحراف إلا في نهاية العام. Control يقارن الفعلي بالهدف كل شهر.",
  },
};
