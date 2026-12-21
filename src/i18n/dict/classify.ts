import type { Dict } from "../core";

/** Светофор решений: открытая страница и форма классификатора (браузер и сервер) */
export const CLS: Dict = {
  "Светофор решений ASDIC™": { en: "ASDIC™ decision traffic light", ar: "إشارة القرارات ASDIC™" },
  "Четыре вопроса, чтобы понять, что можно поручить ИИ, а что решает человек.": {
    en: "Four questions to see what you can hand to AI and what a person decides.",
    ar: "أربعة أسئلة لتعرف ما يمكن إسناده إلى الذكاء الاصطناعي وما يقرره الإنسان.",
  },
  "Бесплатно · без регистрации": { en: "Free · no sign-up", ar: "مجانًا · دون تسجيل" },
  "Светофор решений": { en: "Decision traffic light", ar: "إشارة القرارات" },
  "Что можно отдать ИИ, а что должен решать человек. Цвет зависит не от сложности задачи, а от цены ошибки, которую никто не заметил. Ответьте на четыре вопроса о своей задаче.": {
    en: "What you can hand to AI and what a person must decide. The colour depends not on how hard the task is, but on the cost of a mistake nobody noticed. Answer four questions about your task.",
    ar: "ما يمكن إسناده إلى الذكاء الاصطناعي وما يجب أن يقرره الإنسان. لا يتحدد اللون بصعوبة المهمة، بل بثمن خطأ لم يلاحظه أحد. أجب عن أربعة أسئلة حول مهمتك.",
  },
  "Правила светофора в методе {m} пока черновик и проверяются на живых проектах.": {
    en: "The traffic-light rules of the {m} method are still a draft and are being tested on live projects.",
    ar: "قواعد الإشارة في منهج {m} ما زالت مسودة وتُختبر على مشاريع حقيقية.",
  },

  "Зелёный": { en: "Green", ar: "أخضر" },
  "Жёлтый": { en: "Yellow", ar: "أصفر" },
  "Красный": { en: "Red", ar: "أحمر" },
  "ИИ делает сам, человек проверяет выборочно. Отвечает владелец процесса; записывать ничего не нужно, достаточно журнала.": {
    en: "AI does it on its own, a person spot-checks. The process owner is accountable; nothing needs to be recorded, a log is enough.",
    ar: "ينفّذ الذكاء الاصطناعي المهمة وحده، ويتحقق الإنسان بالعينة. المسؤول هو مالك العملية؛ لا حاجة لتسجيل شيء، يكفي السجل.",
  },
  "ИИ предлагает, человек проверяет всё и правит. Факты сверяются с источниками. Отвечает тот, кто проверил; записать, что исправлено.": {
    en: "AI proposes, a person checks everything and edits. Facts are checked against sources. Whoever checked is accountable; record what was corrected.",
    ar: "يقترح الذكاء الاصطناعي، ويراجع الإنسان كل شيء ويعدّله. تُطابق الحقائق مع المصادر. المسؤول من راجع؛ ويُسجَّل ما صُحِّح.",
  },
  "Решает и отвечает человек по имени, ИИ только помогает думать: три разных варианта, сначала слабые места каждого, потом сильные. Человек записывает причину выбора, к ней возвращаются в Control. Цвет подтверждает второй человек.": {
    en: "A named person decides and is accountable; AI only helps to think: three different options, the weak points of each first, then the strong ones. The person records the reason for the choice, and it is revisited in Control. A second person confirms the colour.",
    ar: "يقرر شخص مسمّى ويتحمل المسؤولية، والذكاء الاصطناعي يساعد على التفكير فقط: ثلاثة خيارات مختلفة، نقاط ضعف كل منها أولًا ثم نقاط قوتها. يسجّل الشخص سبب اختياره ويُرجع إليه في مرحلة Control. ويؤكد اللونَ شخصٌ ثانٍ.",
  },

  "Суждение": { en: "Judgement", ar: "الحكم" },
  "Задача из закрытого списка красных решений: требует выбора по ценностям, вкусу или ответственности?": {
    en: "Is the task on the closed list of red decisions: does it require a choice based on values, taste or responsibility?",
    ar: "هل المهمة من القائمة المغلقة للقرارات الحمراء: هل تتطلب اختيارًا قائمًا على القيم أو الذوق أو المسؤولية؟",
  },
  "Обратимость": { en: "Reversibility", ar: "قابلية التراجع" },
  "Результат можно отменить быстро и дёшево?": { en: "Can the result be undone quickly and cheaply?", ar: "هل يمكن التراجع عن النتيجة بسرعة وبتكلفة قليلة؟" },
  "Выход наружу": { en: "Goes outside", ar: "الخروج إلى الخارج" },
  "Результат увидит клиент, аудитория, партнёр или регулятор?": {
    en: "Will a customer, the audience, a partner or a regulator see the result?",
    ar: "هل سيرى النتيجة عميل أو جمهور أو شريك أو جهة رقابية؟",
  },
  "Проверяемость": { en: "Verifiability", ar: "قابلية التحقق" },
  "Результат можно быстро сверить с источником, данными или образцом?": {
    en: "Can the result be quickly checked against a source, data or a sample?",
    ar: "هل يمكن مطابقة النتيجة بسرعة مع مصدر أو بيانات أو نموذج؟",
  },

  "Цифры, факты, цитаты, сравнение с конкурентами": { en: "Figures, facts, quotes, comparison with competitors", ar: "أرقام وحقائق واقتباسات ومقارنة بالمنافسين" },
  "Новый рынок, язык или культура": { en: "A new market, language or culture", ar: "سوق أو لغة أو ثقافة جديدة" },
  "Юридические, медицинские или финансовые утверждения": { en: "Legal, medical or financial claims", ar: "ادعاءات قانونية أو طبية أو مالية" },
  "Личные или конфиденциальные данные": { en: "Personal or confidential data", ar: "بيانات شخصية أو سرية" },
  "Бренд или продукт делается впервые": { en: "The brand or product is being made for the first time", ar: "العلامة أو المنتج يُصنع لأول مرة" },
  "ИИ работал с чужими сайтами или файлами": { en: "AI worked with other people's websites or files", ar: "عمل الذكاء الاصطناعي على مواقع أو ملفات الآخرين" },
  "Есть утверждённый образец": { en: "There is an approved sample", ar: "يوجد نموذج معتمد" },
  "Задача повторяется без ошибок": { en: "The task repeats without errors", ar: "المهمة تتكرر دون أخطاء" },
  "ИИ работает только с данными, которые ему дали, и ссылается на них": {
    en: "AI works only with the data it was given and cites it",
    ar: "يعمل الذكاء الاصطناعي فقط على البيانات المعطاة له ويستشهد بها",
  },

  "Неясно, нужен ли выбор человека: при сомнении считаем, что нужен.": {
    en: "It is unclear whether a person's choice is needed: when in doubt, we assume it is.",
    ar: "ليس واضحًا هل يلزم اختيار الإنسان: عند الشك نعتبر أنه يلزم.",
  },
  "Задача требует суждения: верного ответа нет, есть человек, который отвечает за выбор.": {
    en: "The task requires judgement: there is no right answer, there is a person accountable for the choice.",
    ar: "المهمة تتطلب حكمًا: لا توجد إجابة صحيحة، بل شخص مسؤول عن الاختيار.",
  },
  "Результат необратим и выходит наружу: ошибку ИИ увидят, и вернуть её не получится.": {
    en: "The result is irreversible and goes outside: people will see an AI mistake, and it cannot be taken back.",
    ar: "النتيجة لا رجعة فيها وتخرج إلى الخارج: سيرى الناس خطأ الذكاء الاصطناعي ولن يمكن التراجع عنه.",
  },
  "Суждение не нужно, результат обратим, остаётся внутри и проверяется.": {
    en: "No judgement needed, the result is reversible, stays inside and can be checked.",
    ar: "لا حاجة إلى حكم، والنتيجة قابلة للتراجع وتبقى في الداخل ويمكن التحقق منها.",
  },
  "результат трудно отменить": { en: "the result is hard to undo", ar: "يصعب التراجع عن النتيجة" },
  "результат выходит наружу": { en: "the result goes outside", ar: "النتيجة تخرج إلى الخارج" },
  "результат трудно проверить": { en: "the result is hard to check", ar: "يصعب التحقق من النتيجة" },
  "Суждение не нужно, но {r}.": { en: "No judgement needed, but {r}.", ar: "لا حاجة إلى حكم، لكن {r}." },
  ", ": { en: ", ", ar: "، " },
  "Поднимает на ступень: {r}.": { en: "Raises one step: {r}.", ar: "يرفع درجة: {r}." },
  "Опускает на ступень: {r}.": { en: "Lowers one step: {r}.", ar: "يخفض درجة: {r}." },
  "Красное не опускается: суждение и ответственность не нарабатываются повторением.": {
    en: "Red is never lowered: judgement and responsibility do not come from repetition.",
    ar: "الأحمر لا يُخفَّض: الحكم والمسؤولية لا يُكتسبان بالتكرار.",
  },
  "Были ответы «не уверен»: они засчитаны как худший вариант.": {
    en: "Some answers were “not sure”: they count as the worse option.",
    ar: "كانت هناك إجابات «لست متأكدًا»: احتُسبت كأسوأ خيار.",
  },

  "Задача": { en: "Task", ar: "المهمة" },
  "Например: написать пресс-релиз о запуске в Саудовской Аравии": {
    en: "For example: write a press release about the launch in Saudi Arabia",
    ar: "مثلًا: كتابة بيان صحفي عن الإطلاق في السعودية",
  },
  "Закрытый список красных решений": { en: "Closed list of red decisions", ar: "القائمة المغلقة للقرارات الحمراء" },
  "Всё, чего нет в списке, красное только если необратимо и выходит наружу.": {
    en: "Anything not on the list is red only if it is irreversible and goes outside.",
    ar: "كل ما ليس في القائمة يكون أحمر فقط إذا كان لا رجعة فيه ويخرج إلى الخارج.",
  },
  "Да": { en: "Yes", ar: "نعم" },
  "Нет": { en: "No", ar: "لا" },
  "Не уверен": { en: "Not sure", ar: "لست متأكدًا" },
  "Что поднимает цвет": { en: "What raises the colour", ar: "ما يرفع اللون" },
  "Поднимает на ступень": { en: "Raises one step", ar: "يرفع درجة" },
  "Что опускает цвет": { en: "What lowers the colour", ar: "ما يخفض اللون" },
  "Опускает на ступень": { en: "Lowers one step", ar: "يخفض درجة" },
  "Цвет задаёт не сложность задачи, а цена непроверенной ошибки ИИ: что случится, если ИИ ошибся и никто этого не заметил.": {
    en: "The colour is set not by how hard the task is, but by the cost of an unchecked AI mistake: what happens if AI was wrong and nobody noticed.",
    ar: "لا تحدد اللونَ صعوبةُ المهمة، بل ثمنُ خطأ غير مُراجَع من الذكاء الاصطناعي: ماذا يحدث إذا أخطأ ولم يلاحظ أحد.",
  },
  "Ответьте на четыре вопроса, чтобы получить цвет.": { en: "Answer the four questions to get the colour.", ar: "أجب عن الأسئلة الأربعة لتحصل على اللون." },
};
