/**
 * Демо-компания для главной и примера документа: обжарка кофе, вымышленная.
 * Одна история на трёх языках, у каждого языка свой рынок и своя валюта:
 * ru — «Зерно», Казань → Поволжье, ₽; en — Grain Coffee Roasters, Austin → Texas, $; ar — «حبّة», الرياض → جدة والدمام, ر.س.
 * Все люди, компании и цифры придуманы.
 */
import type { PlanBrand, PlanControl, PlanProfile, StageSummaryData, TeamRole } from "../../src/db/schema";
import type { Digest } from "../../src/lib/export/digest";

export type Lang = "ru" | "en" | "ar";
type Tr = { ru: string; en: string; ar: string };
const tr = (ru: string, en: string, ar: string): Tr => ({ ru, en, ar });
/** Деньги: в рублях, долларах и риялах (свои круглые числа на каждом рынке) */
const M = (ru: number, en: number, ar: number) => ({ ru, en, ar });

export type V = string | number | boolean | Tr | ReturnType<typeof M>;
export interface SeedItem {
  key: string;
  sec: string;
  status: "approved" | "signed" | "unreviewed";
  origin?: "manual" | "ai_sources" | "ai_web";
  values: Record<string, V>;
  /** Красное решение: рассмотренные варианты */
  options?: { title: Tr; pros: Tr; cons: Tr; risks: Tr }[];
}

export const CUR = tr("₽", "$", "ر.س");

export const PERSON = tr("Мария Соколова", "Sarah Mitchell", "سارة العتيبي");
export const OWNER = tr("Илья Гарипов", "Daniel Reyes", "فيصل القحطاني");

export const PLAN = {
  title: tr("Зерно: рост 2027", "Grain: growth 2027", "حبّة: النمو 2027"),
  client: tr("Зерно", "Grain", "حبّة"),
  company: tr("Обжарочная «Зерно»", "Grain Coffee Roasters", "محمصة حبّة"),
  pointA: tr(
    "Выручка 48 млн ₽ в 2026 году, 70% — кофейни Казани, рост остановился, маржа упала с 38% до 29%.",
    "Revenue $4.8M in 2026, 70% from Austin cafés; growth has stalled and margin fell from 38% to 29%.",
    "إيرادات 19.2 مليون ر.س في 2026، و70% منها من مقاهي الرياض؛ توقف النمو وانخفض الهامش من 38% إلى 29%.",
  ),
  pointB: tr(
    "Выручка 90 млн ₽ к концу 2027 года, выход в Поволжье, доля онлайн 40%.",
    "Revenue $9M by the end of 2027, expansion across Texas, online share 40%.",
    "إيرادات 36 مليون ر.س بنهاية 2027، والتوسع إلى جدة والدمام، وحصة المبيعات الإلكترونية 40%.",
  ),
};

export const PROFILE: Record<Lang, PlanProfile> = {
  ru: {
    offer: "Обжариваем specialty-кофе для кофеен и офисов, обучаем бариста, продаём подписку на зерно онлайн.",
    countries: "Россия: Казань, выход в Самару, Нижний Новгород и Уфу",
    mission: "Чтобы в любой кофейне региона кофе был таким же свежим, как у нас в цехе.",
    goals: "90 млн ₽ выручки и 40 новых кофеен вне Казани к концу 2027 года.",
    size: "Выручка 48 млн ₽, 120 кофеен-клиентов, 2 600 подписчиков, команда 24 человека.",
    website: "zerno.example",
    notes: "Не открываем свои кофейни: работаем только как поставщик.",
  },
  en: {
    offer: "We roast specialty coffee for cafés and offices, train baristas and sell an online bean subscription.",
    countries: "USA: Austin, expanding to Houston, Dallas and San Antonio",
    mission: "Coffee in every café in the region as fresh as it is in our roastery.",
    goals: "$9M revenue and 40 new cafés outside Austin by the end of 2027.",
    size: "Revenue $4.8M, 120 café clients, 2,600 subscribers, a team of 24.",
    website: "grain.example",
    notes: "We do not open our own cafés: we only supply.",
  },
  ar: {
    offer: "نحمّص القهوة المختصة للمقاهي والمكاتب، وندرّب الباريستا، ونبيع اشتراك البن عبر الإنترنت.",
    countries: "السعودية: الرياض، والتوسع إلى جدة والدمام والخبر",
    mission: "أن تكون القهوة في كل مقهى في المنطقة طازجة كما هي في محمصتنا.",
    goals: "إيرادات 36 مليون ر.س و40 مقهى جديدًا خارج الرياض بنهاية 2027.",
    size: "إيرادات 19.2 مليون ر.س، و120 مقهى عميلًا، و2,600 مشترك، وفريق من 24 شخصًا.",
    website: "habba.example",
    notes: "لا نفتح مقاهي خاصة بنا: نعمل مورّدين فقط.",
  },
};

export const BRAND: Record<Lang, PlanBrand> = {
  ru: { companyName: "Зерно", preparedFor: "Совет директоров", contact: "Мария Соколова · strategy@zerno.example", theme: "warm", confidential: true, autoStyle: false },
  en: { companyName: "Grain", preparedFor: "Board of directors", contact: "Sarah Mitchell · strategy@grain.example", theme: "warm", confidential: true, autoStyle: false },
  ar: { companyName: "حبّة", preparedFor: "مجلس الإدارة", contact: "سارة العتيبي · strategy@habba.example", theme: "warm", confidential: true, autoStyle: false },
};

export const CONTROL: PlanControl = { window: "month", startAt: "2026-08-01", enabledBy: "" };

export const TEAM: Record<Lang, TeamRole[]> = {
  ru: [
    { key: "owner", label: "Собственник или директор", status: "have", name: "Илья Гарипов" },
    { key: "marketer", label: "Маркетолог", status: "have", name: "Мария Соколова" },
    { key: "sales", label: "Продавец или менеджер по продажам", status: "partial", name: "Ринат Ахметов" },
    { key: "web", label: "Веб-разработчик", status: "missing", cover: "freelance" },
    { key: "ads", label: "Таргетолог или специалист по рекламе", status: "missing", cover: "agency" },
  ],
  en: [
    { key: "owner", label: "Owner or director", status: "have", name: "Daniel Reyes" },
    { key: "marketer", label: "Marketer", status: "have", name: "Sarah Mitchell" },
    { key: "sales", label: "Sales manager", status: "partial", name: "Mike Turner" },
    { key: "web", label: "Web developer", status: "missing", cover: "freelance" },
    { key: "ads", label: "Ads specialist", status: "missing", cover: "agency" },
  ],
  ar: [
    { key: "owner", label: "المالك أو المدير", status: "have", name: "فيصل القحطاني" },
    { key: "marketer", label: "مسوّق", status: "have", name: "سارة العتيبي" },
    { key: "sales", label: "مدير مبيعات", status: "partial", name: "خالد الشهري" },
    { key: "web", label: "مطوّر مواقع", status: "missing", cover: "freelance" },
    { key: "ads", label: "أخصائي إعلانات", status: "missing", cover: "agency" },
  ],
};

const NA = tr("", "", "");

export const ITEMS: SeedItem[] = [
  // ───────── A · Analysis
  {
    key: "m1", sec: "market", status: "approved", origin: "ai_web",
    values: {
      name: tr("Рынок specialty в Поволжье растёт 18% в год", "Specialty coffee in Texas grows 18% a year", "سوق القهوة المختصة في جدة والدمام ينمو 18% سنويًا"),
      area: "market", impact: "opportunity",
      region: tr("Поволжье", "Texas", "جدة والمنطقة الشرقية"),
      description: tr(
        "Кофеен specialty в Самаре, Нижнем Новгороде и Уфе за два года стало на треть больше. Большинство закупает зерно у федеральных обжарщиков с доставкой 3–5 дней.",
        "Specialty cafés in Houston, Dallas and San Antonio grew by a third in two years. Most buy beans from national roasters with 3–5 day delivery.",
        "زاد عدد المقاهي المختصة في جدة والدمام والخبر بمقدار الثلث خلال عامين. ويشتري معظمها البن من محامص كبيرة بتوصيل يستغرق 3–5 أيام.",
      ),
      implication: tr(
        "Есть спрос, который никто не обслуживает быстро. Региональная обжарка с поставкой за сутки выигрывает у федеральных игроков на скорости.",
        "There is demand nobody serves fast. A regional roaster with next-day delivery beats national players on speed.",
        "هناك طلب لا يخدمه أحد بسرعة. المحمصة الإقليمية التي توصل خلال يوم تتفوق على الكبار في السرعة.",
      ),
    },
  },
  {
    key: "m2", sec: "market", status: "approved", origin: "ai_web",
    values: {
      name: tr("Зелёное зерно подорожало на 30%", "Green coffee prices up 30%", "ارتفاع سعر البن الأخضر 30%"),
      area: "economy", impact: "threat",
      region: tr("Мир", "Global", "عالميًا"),
      description: tr(
        "Биржевая цена арабики за год выросла примерно на 30%, поставщики пересматривают контракты раз в квартал.",
        "Arabica prices rose about 30% in a year; importers now reprice contracts every quarter.",
        "ارتفع سعر الأرابيكا نحو 30% خلال عام، ويعيد الموردون تسعير العقود كل ربع سنة.",
      ),
      implication: tr(
        "Маржа уже упала с 38% до 29%. Демпинг нам не по карману: продаём скорость и надёжность, а не цену.",
        "Margin has already fallen from 38% to 29%. We cannot afford to undercut: we sell speed and reliability, not price.",
        "انخفض الهامش بالفعل من 38% إلى 29%. لا نستطيع خفض الأسعار: نبيع السرعة والموثوقية لا السعر.",
      ),
    },
  },
  {
    key: "m3", sec: "market", status: "approved", origin: "ai_web",
    values: {
      name: tr("Обязательная маркировка кофе с 2027", "Stricter labelling and traceability rules from 2027", "اشتراطات جديدة لبطاقات القهوة وتتبّعها من 2027"),
      area: "regulation", impact: "threat",
      region: tr("Россия", "USA", "السعودية"),
      description: tr(
        "С 2027 года обжаренный кофе нужно маркировать. Мелкие обжарщики не готовы, часть уйдёт с рынка.",
        "From 2027 roasted coffee needs origin and roast-date traceability on every pack. Small roasters are not ready; some will exit.",
        "من 2027 يجب أن تحمل كل عبوة قهوة محمصة بيانات المنشأ وتاريخ التحميص. المحامص الصغيرة غير جاهزة وسيخرج بعضها من السوق.",
      ),
      implication: tr(
        "Готовим линию маркировки к декабрю 2026. Готовность становится аргументом для кофеен, которые боятся штрафов.",
        "We set up labelling by December 2026. Compliance becomes a selling point for cafés afraid of fines.",
        "نجهّز خط الملصقات بحلول ديسمبر 2026. يصبح الالتزام حجة بيع للمقاهي التي تخشى المخالفات.",
      ),
    },
  },
  {
    key: "c1", sec: "customers", status: "approved", origin: "ai_sources",
    values: {
      name: tr("Кофейни Поволжья, уставшие от срывов", "Texas cafés tired of late deliveries", "مقاهي جدة والدمام المتضررة من تأخر التوريد"),
      model: "b2b", primary: true, share: tr("70% выручки сейчас (Казань)", "70% of revenue today (Austin)", "70% من الإيرادات حاليًا (الرياض)"),
      who: tr("Независимые кофейни и сети до 10 точек, 300–900 чашек в день.", "Independent cafés and chains of up to 10 sites, 300–900 cups a day.", "مقاهٍ مستقلة وسلاسل حتى 10 فروع، 300–900 كوب يوميًا."),
      why: tr("Нужен стабильный вкус и поставка без перебоев: пустая кофемашина в пятницу стоит дневной выручки.", "They need consistent taste and no gaps in supply: an empty grinder on Friday costs a day's revenue.", "يحتاجون طعمًا ثابتًا وتوريدًا بلا انقطاع: نفاد البن يوم الخميس يكلّف إيراد يوم كامل."),
      how: tr("Закупает владелец или старший бариста, раз в неделю, по рекомендации коллег и после дегустации.", "The owner or head barista orders weekly, by peer recommendation and after a cupping.", "يطلب المالك أو كبير الباريستا أسبوعيًا، بتوصية من الزملاء وبعد التذوق."),
    },
  },
  {
    key: "c2", sec: "customers", status: "approved", origin: "ai_sources",
    values: {
      name: tr("Онлайн-подписчики", "Online subscribers", "المشتركون عبر الإنترنت"),
      model: "b2c", share: tr("30%", "30%", "30%"),
      who: tr("Любители specialty дома и небольшие офисы.", "Home specialty fans and small offices.", "محبو القهوة المختصة في المنزل والمكاتب الصغيرة."),
      why: tr("Свежая обжарка раз в две недели без похода в магазин.", "Fresh roast every two weeks without a trip to the shop.", "تحميص طازج كل أسبوعين دون الذهاب إلى المتجر."),
      how: tr("Через сайт и Telegram, оплата картой раз в месяц.", "Via the website and Instagram, monthly card payment.", "عبر الموقع وإنستغرام، بالدفع الشهري بالبطاقة."),
    },
  },
  {
    key: "k1", sec: "competitors", status: "approved", origin: "ai_web",
    values: {
      name: tr("«Северная обжарка»", "Bold Bean Co.", "محمصة الريادة"),
      kind: "direct",
      strengths: tr("Цена на 10–15% ниже, бесплатное оборудование в аренду.", "Prices 10–15% lower, free equipment on loan.", "أسعار أقل بنسبة 10–15%، ومعدات مجانية على سبيل الإعارة."),
      weaknesses: tr("Срывает поставки в сезон: в отзывах кофеен ждут по 5–7 дней.", "Misses deliveries in peak season: cafés report waiting 5–7 days.", "تتأخر في التوريد في المواسم: تشكو المقاهي من انتظار 5–7 أيام."),
      positioning: tr("Самый доступный specialty для сетей.", "The most affordable specialty for chains.", "أرخص قهوة مختصة للسلاسل."),
      brand: tr("Синий и жёлтый, логотип-зерно", "Blue and yellow, bean logo", "أزرق وأصفر، شعار حبة"),
    },
  },
  {
    key: "k2", sec: "competitors", status: "approved", origin: "ai_web",
    values: {
      name: tr("«Кофейный двор»", "Summit Roasters", "محمصة القمة"),
      kind: "direct",
      strengths: tr("Узнаваемый федеральный бренд, широкая линейка.", "Well-known national brand, wide range.", "علامة معروفة على مستوى المملكة وتشكيلة واسعة."),
      weaknesses: tr("Нет обучения бариста, поддержка только по почте.", "No barista training, support by email only.", "لا تدريب للباريستا، والدعم عبر البريد فقط."),
      positioning: tr("Премиальный кофе для ресторанов.", "Premium coffee for restaurants.", "قهوة فاخرة للمطاعم."),
      brand: tr("Чёрный и золото", "Black and gold", "أسود وذهبي"),
    },
  },
  {
    key: "n1", sec: "niche_problems", status: "approved", origin: "ai_web",
    values: {
      problem: tr("Поставщик срывает сроки в сезон", "Supplier misses delivery dates in peak season", "المورّد يتأخر في المواسم"),
      whose: tr("Клиенты «Северной обжарки»", "Bold Bean Co. clients", "عملاء محمصة الريادة"),
      client_type: "b2b", pain: "high", can_solve: "yes",
      evidence: tr("«Третий раз за месяц ждём зерно неделю» — отзыв кофейни на 2ГИС; 14 похожих отзывов за полгода.", "“Third time this month we've waited a week for beans” — café review on Google; 14 similar reviews in six months.", "«للمرة الثالثة هذا الشهر ننتظر البن أسبوعًا» — تقييم مقهى على خرائط Google؛ 14 تقييمًا مشابهًا خلال ستة أشهر."),
      now: tr("Держат запас на две недели и теряют свежесть.", "They keep two weeks of stock and lose freshness.", "يحتفظون بمخزون أسبوعين فيفقد البن نضارته."),
    },
  },
  {
    key: "n2", sec: "niche_problems", status: "approved", origin: "ai_sources",
    values: {
      problem: tr("Нестабильная обжарка от партии к партии", "Roast varies from batch to batch", "تفاوت التحميص من دفعة لأخرى"),
      whose: tr("Сетевые обжарщики", "Large roasters", "المحامص الكبيرة"),
      client_type: "b2b", pain: "medium", can_solve: "yes",
      evidence: tr("Интервью с 9 владельцами кофеен в Самаре.", "Interviews with 9 café owners in Houston.", "مقابلات مع 9 من ملاك المقاهي في جدة."),
      now: tr("Перенастраивают помол каждую поставку.", "They re-dial the grinder with every delivery.", "يعيدون ضبط الطحن مع كل شحنة."),
    },
  },
  {
    key: "b1", sec: "benchmarks", status: "approved", origin: "ai_web",
    values: {
      metric: tr("Конверсия заявки в продажу B2B", "B2B lead-to-sale conversion", "تحويل الطلب إلى بيع B2B"),
      niche_value: "15–25%", our_value: "25%",
      region: tr("Россия", "USA", "السعودية"),
      source: tr("Отраслевые обзоры HoReCa, 2026", "HoReCa industry reviews, 2026", "تقارير قطاع الضيافة 2026"),
    },
  },
  {
    key: "b2", sec: "benchmarks", status: "approved", origin: "ai_sources",
    values: {
      metric: tr("Отток кофеен в год", "Annual café churn", "تسرب المقاهي سنويًا"),
      niche_value: "20–30%", our_value: "12%",
      region: tr("Россия", "USA", "السعودية"),
      source: tr("Интервью и наша CRM", "Interviews and our CRM", "المقابلات ونظام CRM لدينا"),
    },
  },
  {
    key: "s1", sec: "company", status: "approved", origin: "manual",
    values: {
      name: tr("Стабильная обжарка и обучение бариста", "Consistent roast and barista training", "تحميص ثابت وتدريب الباريستا"),
      kind: "strength",
      description: tr("Профиль обжарки контролируем по каждой партии, бесплатно обучаем бариста клиента.", "We profile every batch and train each client's baristas for free.", "نضبط ملف التحميص لكل دفعة وندرّب باريستا العميل مجانًا."),
      proof: tr("Отток кофеен 12% против 20–30% в нише.", "Café churn 12% vs 20–30% in the niche.", "تسرب المقاهي 12% مقابل 20–30% في المجال."),
    },
  },
  {
    key: "s2", sec: "company", status: "approved", origin: "manual",
    values: {
      name: tr("Подписка онлайн с удержанием 70%", "Online subscription with 70% retention", "اشتراك إلكتروني باحتفاظ 70%"),
      kind: "strength",
      description: tr("2 600 подписчиков, 70% продлевают через полгода.", "2,600 subscribers; 70% renew after six months.", "2,600 مشترك، يجدد 70% منهم بعد ستة أشهر."),
    },
  },
  {
    key: "s3", sec: "company", status: "approved", origin: "manual",
    values: {
      name: tr("Нет продаж за пределами Казани", "No sales outside Austin", "لا مبيعات خارج الرياض"),
      kind: "weakness",
      description: tr("Ни одного менеджера и склада в других городах, вся логистика из одного цеха.", "No sales rep or stock in other cities; all logistics run from one roastery.", "لا مندوب ولا مخزون في مدن أخرى، وكل الخدمات اللوجستية من محمصة واحدة."),
    },
  },
  ...(["Analysis", "Strategy", "Design", "Interaction", "Control"] as const).map((stage, i): SeedItem => ({
    key: `mat${i}`, sec: "maturity", status: "approved", origin: "manual",
    values: {
      stage, level: ["system", "adhoc", "system", "adhoc", "none"][i],
      comment: [
        tr("Знаем рынок Казани, по регионам данных мало.", "We know Austin well; little data on other cities.", "نعرف سوق الرياض جيدًا، وبيانات المدن الأخرى قليلة."),
        tr("Цели ставились на год без расчёта.", "Annual goals were set without any maths.", "كانت الأهداف السنوية تُوضع دون حساب."),
        tr("Продукт и упаковка сильные.", "Product and packaging are strong.", "المنتج والتغليف قويان."),
        tr("Продажи держатся на рекомендациях.", "Sales rely on word of mouth.", "تعتمد المبيعات على التوصيات."),
        tr("Факт с планом не сверяли.", "Results were never checked against a plan.", "لم تُقارن النتائج بخطة من قبل."),
      ][i],
    },
  })),
  {
    key: "g1", sec: "growth_block", status: "signed", origin: "manual",
    values: {
      problem: "audience", design_depth: "standard",
      statement: tr("Рост упёрся в аудиторию: в Казани мы взяли почти всех, кого могли, а в других городах нас не знают.", "Growth is capped by audience: we have most of Austin, and other cities don't know us.", "النمو متوقف عند الجمهور: حصلنا على معظم الرياض، والمدن الأخرى لا تعرفنا."),
      point_a: PLAN_A(),
      rationale: tr("Отток низкий, повторные продажи в порядке. Не хватает новых кофеен.", "Churn is low and repeat sales are fine. We lack new cafés.", "التسرب منخفض والمبيعات المتكررة جيدة. ما ينقصنا مقاهٍ جديدة."),
    },
  },
  // ───────── S · Strategy
  {
    key: "gm", sec: "goal_math", status: "signed", origin: "manual",
    values: {
      revenue_target: M(90000000, 9000000, 36000000), currency: CUR, period_end: "2027-12-31",
      revenue_now: M(48000000, 4800000, 19200000), avg_check: M(2400, 240, 960),
      lead_conv: 25, traffic_conv: 3, work_days: 22, cycle_days: 21,
      what_change: tr("Поднимаем чек за счёт «Поставки 24 часа» (+10%) и берём новый регион, а не дожимаем Казань.", "We raise the ticket with “24-hour delivery” (+10%) and open a new region instead of squeezing Austin.", "نرفع متوسط الفاتورة عبر «توريد خلال 24 ساعة» (+10%) ونفتح منطقة جديدة بدل الضغط على الرياض."),
    },
  },
  {
    key: "goal1", sec: "goals", status: "signed", origin: "manual",
    values: {
      goal: tr("Выручка 90 млн ₽", "Revenue $9M", "إيرادات 36 مليون ر.س"),
      metric: tr("Выручка за год", "Annual revenue", "الإيرادات السنوية"),
      unit: tr("млн ₽", "$M", "مليون ر.س"),
      current: M(48, 4.8, 19.2), target: M(90, 9, 36), deadline: "2027-12-31",
      rationale: tr("Почти вдвое: напряжённо, но реально с новым регионом и ценой +10%.", "Nearly double: a stretch, but doable with a new region and +10% price.", "قرابة الضعف: هدف طموح لكنه ممكن مع منطقة جديدة وسعر +10%."),
    },
  },
  {
    key: "goal2", sec: "goals", status: "signed", origin: "manual",
    values: {
      goal: tr("40 новых кофеен в Поволжье", "40 new cafés across Texas", "40 مقهى جديدًا في جدة والدمام"),
      metric: tr("Кофейни-клиенты вне Казани", "Café clients outside Austin", "مقاهٍ عملاء خارج الرياض"),
      unit: tr("кофеен", "cafés", "مقهى"),
      current: 0, target: 40, deadline: "2027-09-30",
      rationale: tr("Одна новая кофейня приносит около 650 тыс. ₽ в год.", "One new café brings about $65k a year.", "يجلب المقهى الجديد نحو 260 ألف ر.س سنويًا."),
    },
  },
  {
    key: "goal3", sec: "goals", status: "signed", origin: "manual",
    values: {
      goal: tr("Доля онлайн 40%", "Online share 40%", "حصة إلكترونية 40%"),
      metric: tr("Доля онлайн-продаж", "Online sales share", "حصة المبيعات الإلكترونية"),
      unit: "%", current: 30, target: 40, deadline: "2027-12-31",
      rationale: tr("Подписка даёт лучшую маржу и сглаживает сезон.", "The subscription has the best margin and smooths seasonality.", "الاشتراك يحقق أعلى هامش ويخفف أثر المواسم."),
    },
  },
  {
    key: "ue", sec: "unit_economics", status: "approved", origin: "manual",
    values: {
      name: tr("Кофейня на подписке", "Café on subscription", "مقهى بالاشتراك"),
      currency: CUR, avg_check: M(2400, 240, 960), margin_pct: 38, purchases_year: 24, years: 3,
      cac: M(9000, 900, 3600), fixed_month: M(1800000, 180000, 720000),
    },
  },
  {
    key: "sc1", sec: "scenarios", status: "approved", origin: "ai_sources",
    values: { name: tr("Цена +10%", "Price +10%", "السعر +10%"), price_change: 10, conv_change: -5, comment: tr("Премиум «24 часа» оправдывает надбавку.", "The “24 hours” premium justifies the mark-up.", "ميزة «24 ساعة» تبرر الزيادة.") },
  },
  {
    key: "sc2", sec: "scenarios", status: "approved", origin: "ai_sources",
    values: { name: tr("Конверсия +20%", "Conversion +20%", "التحويل +20%"), price_change: 0, conv_change: 20, comment: tr("Пробная поставка и обучение бариста.", "Trial delivery and barista training.", "توريد تجريبي وتدريب الباريستا.") },
  },
  {
    key: "sc3", sec: "scenarios", status: "approved", origin: "ai_sources",
    values: { name: tr("Скидка −15%", "Discount −15%", "خصم −15%"), price_change: -15, conv_change: 10, comment: tr("Демпинг против «Северной обжарки»: рискованно.", "Undercutting Bold Bean Co.: risky.", "منافسة الريادة بالسعر: مخاطرة.") },
  },
  {
    key: "seg", sec: "segments", status: "signed", origin: "manual",
    values: {
      name: tr("Кофейни Поволжья, уставшие от срывов", "Texas cafés tired of late deliveries", "مقاهي جدة والدمام المتضررة من تأخر التوريد"),
      priority: "1", potential: tr("≈ 400 кофеен в трёх городах", "≈ 400 cafés in three cities", "≈ 400 مقهى في ثلاث مدن"),
      why: tr("Самая сильная боль ниши, и мы умеем её решать.", "The strongest pain in the niche, and we know how to solve it.", "أقوى مشكلة في المجال، ونعرف كيف نحلها."),
      rationale: tr("Срывы поставок в сезон — сильная боль клиентов конкурента, и мы можем её решить.", "Seasonal delivery failures are a strong pain for a competitor's clients, and we can solve it.", "تأخر التوريد في المواسم مشكلة كبيرة لعملاء المنافس، ونستطيع حلها."),
    },
    options: [
      { title: tr("Кофейни Поволжья", "Texas cafés", "مقاهي جدة والدمام"), pros: tr("Сильная боль, понятный канал", "Strong pain, clear channel", "مشكلة قوية وقناة واضحة"), cons: tr("Нужен менеджер в регионе", "Needs a rep in the region", "يحتاج مندوبًا في المنطقة"), risks: tr("Логистика", "Logistics", "اللوجستيات") },
      { title: tr("Офисы Казани", "Austin offices", "مكاتب الرياض"), pros: tr("Рядом с цехом", "Close to the roastery", "قريبة من المحمصة"), cons: tr("Низкий чек", "Low ticket", "فاتورة منخفضة"), risks: tr("Долгие тендеры", "Slow tenders", "مناقصات طويلة") },
    ],
  },
  {
    key: "pos", sec: "positioning", status: "signed", origin: "manual",
    values: {
      statement: tr("Обжарка, которая не подводит: свежий кофе к кофейне за 24 часа в любом сезоне", "The roaster that never lets you down: fresh coffee at your café within 24 hours, any season", "محمصة لا تخذلك: قهوة طازجة إلى مقهاك خلال 24 ساعة في أي موسم"),
      for_whom: tr("Кофейни Поволжья", "Texas cafés", "مقاهي جدة والدمام"),
      category: tr("Региональная specialty-обжарка", "Regional specialty roaster", "محمصة قهوة مختصة إقليمية"),
      benefit: tr("Кофемашина никогда не стоит без зерна, вкус одинаковый каждую неделю.", "The grinder is never empty, and the taste is the same every week.", "لا ينفد البن أبدًا، والطعم نفسه كل أسبوع."),
      difference: tr("Отгрузка за 24 часа с неустойкой за опоздание.", "Dispatch within 24 hours, with a penalty if we're late.", "الشحن خلال 24 ساعة مع تعويض عند التأخير."),
      rationale: tr("Скорость и надёжность — то, чего не дают лидеры.", "Speed and reliability are what the leaders don't offer.", "السرعة والموثوقية هما ما لا يقدمه الكبار."),
    },
  },
  {
    key: "pr", sec: "principles", status: "approved", origin: "ai_sources",
    values: {
      message: tr("Ни одной пустой кофемашины", "Never an empty grinder", "لا مطحنة فارغة أبدًا"),
      why: tr("Посыл повторяет главную боль и обещание продукта.", "The message mirrors the main pain and the product promise.", "الرسالة تعكس المشكلة الرئيسية ووعد المنتج."),
      not_do: tr("Не говорим про «самый дешёвый кофе».", "We never talk about “the cheapest coffee”.", "لا نتحدث عن «أرخص قهوة»."),
    },
  },
  {
    key: "bud", sec: "budget", status: "signed", origin: "manual",
    values: {
      total: tr("12 млн ₽", "$1.2M", "4.8 مليون ر.س"),
      split: tr("Design 1,5 млн, Interaction 9,5 млн, Control 1 млн", "Design $150k, Interaction $950k, Control $100k", "التصميم 600 ألف، التفاعل 3.8 مليون، المتابعة 400 ألف ر.س"),
      rationale: tr("Основная часть идёт на привлечение кофеен в новом регионе.", "Most of it goes to winning cafés in the new region.", "يذهب معظمها إلى كسب المقاهي في المنطقة الجديدة."),
    },
  },
  {
    key: "hor", sec: "horizon", status: "signed", origin: "manual",
    values: {
      period: tr("01.01.2027 – 31.12.2027", "01.01.2027 – 31.12.2027", "01.01.2027 – 31.12.2027"),
      checkpoints: tr("Ежеквартально: 31.03, 30.06, 30.09", "Quarterly: 31 Mar, 30 Jun, 30 Sep", "كل ربع سنة: 31 مارس، 30 يونيو، 30 سبتمبر"),
      rationale: tr("Квартал — достаточно, чтобы увидеть отклонение и успеть его исправить.", "A quarter is enough to spot a gap and still fix it.", "الربع كافٍ لرؤية الانحراف وتصحيحه في الوقت."),
    },
  },
  // ───────── D · Design
  {
    key: "prod", sec: "product", status: "signed", origin: "manual",
    values: {
      name: tr("Поставка «24 часа»", "“24-hour” supply", "توريد «24 ساعة»"),
      segment: tr("Кофейни Поволжья", "Texas cafés", "مقاهي جدة والدمام"),
      problem: tr("Срывы поставок в сезон", "Late deliveries in peak season", "تأخر التوريد في المواسم"),
      product_type: "subscription", factor_1: "speed", factor_2: "reliability", factor_3: "expertise",
      factor_how: tr("Отгрузка за 24 часа, неустойка за опоздание, бариста-тренер раз в квартал.", "Dispatch within 24 hours, a penalty for delays, a barista trainer every quarter.", "الشحن خلال 24 ساعة، وتعويض عن التأخير، ومدرّب باريستا كل ربع سنة."),
      content: tr("Зерно под рецепт кофейни, склад-хаб в Самаре, личный менеджер.", "Beans matched to the café's recipe, a hub warehouse in Houston, a personal account manager.", "بن مطابق لوصفة المقهى، ومستودع في جدة، ومدير حساب شخصي."),
      rationale: tr("Превращает скорость и надёжность в гарантию, а не в обещание.", "Turns speed and reliability into a guarantee, not a promise.", "يحوّل السرعة والموثوقية إلى ضمان لا وعد."),
    },
  },
  {
    key: "off", sec: "offer", status: "approved", origin: "ai_sources",
    values: {
      name: tr("Тариф «Кофейня»", "“Café” plan", "باقة «المقهى»"),
      bundle: tr("Зерно 20–40 кг в месяц, обучение бариста, сервис кофемашины.", "20–40 kg of beans a month, barista training, machine servicing.", "20–40 كغ بن شهريًا، وتدريب الباريستا، وصيانة الآلة."),
      price: tr("от 2 400 ₽ за кг", "from $24 per kg", "من 96 ر.س للكيلو"),
      terms: tr("Первая поставка пробная, без договора.", "First delivery is a trial, no contract.", "التوريد الأول تجريبي بلا عقد."),
    },
  },
  {
    key: "pack", sec: "packaging", status: "approved", origin: "ai_sources",
    values: {
      name: tr("КП для кофейни", "Café proposal deck", "عرض تقديمي للمقهى"),
      kind: "proposal",
      description: tr("Две страницы: условия «24 часа», расчёт экономии, отзывы трёх кофеен.", "Two pages: the 24-hour terms, a savings estimate and three café reviews.", "صفحتان: شروط «24 ساعة»، وحساب التوفير، وآراء ثلاثة مقاهٍ."),
    },
  },
  {
    key: "brand", sec: "brand", status: "signed", origin: "manual",
    values: {
      name: tr("Зерно", "Grain", "حبّة"),
      description: tr("Тёплый терракотовый цвет, честная крафтовая упаковка, тон — спокойный эксперт.", "Warm terracotta, honest kraft packaging, the tone of a calm expert.", "لون تيراكوتا دافئ، وتغليف كرافت صادق، ونبرة خبير هادئ."),
      vs_competitors: tr("У конкурентов синий и чёрный, мы выделяемся тёплым цветом.", "Competitors use blue and black; we stand out with warm colour.", "المنافسون يستخدمون الأزرق والأسود، ونتميز باللون الدافئ."),
      rationale: tr("Цвет обжарки, который запоминают.", "The colour of the roast, easy to remember.", "لون التحميص الذي يُتذكّر."),
    },
  },
  ...[
    ["site", tr("Сайт для кофеен", "Website for cafés", "موقع للمقاهي"), tr("Цены, условия «24 часа», форма пробной поставки.", "Prices, 24-hour terms, a trial-delivery form.", "الأسعار وشروط «24 ساعة» ونموذج التوريد التجريبي.")],
    ["purchase", tr("Заказ в Telegram-боте", "Ordering by WhatsApp", "الطلب عبر واتساب"), tr("Повтор заказа в один клик, статус отгрузки.", "One-tap reorder and dispatch status.", "إعادة الطلب بنقرة وحالة الشحن.")],
    ["service", tr("Бариста-тренер раз в квартал", "Quarterly barista trainer", "مدرّب باريستا كل ربع سنة"), tr("Настройка помола и меню под новую партию.", "Grinder and menu set-up for each new lot.", "ضبط الطحن والقائمة لكل دفعة جديدة.")],
  ].map(([step, name, sees], i): SeedItem => ({ key: `ex${i}`, sec: "experience", status: "approved", origin: "ai_sources", values: { step: step as string, name: name as Tr, sees: sees as Tr } })),
  {
    key: "idea", sec: "big_idea", status: "signed", origin: "manual",
    values: {
      idea: tr("Свежесть по расписанию", "Freshness on schedule", "النضارة في موعدها"),
      themes: tr("Кейсы кофеен без срывов, цех изнутри, сезонные партии.", "Cafés with zero gaps, inside the roastery, seasonal lots.", "مقاهٍ بلا انقطاع، ومن داخل المحمصة، ودفعات موسمية."),
      avoid: tr("Скидки и сравнение цен.", "Discounts and price comparisons.", "الخصومات ومقارنة الأسعار."),
      rationale: tr("Связывает продукт и позиционирование одной фразой.", "Ties product and positioning in one phrase.", "تربط المنتج بالتموضع في عبارة واحدة."),
    },
  },
  {
    key: "vis", sec: "visuals", status: "approved", origin: "ai_sources",
    values: {
      name: tr("Бренд-борд «Зерно»", "Grain brand board", "لوحة هوية حبّة"),
      kind: "moodboard", aspect: "4:5",
      idea: tr("Тёплая терракота против синих и чёрных конкурентов.", "Warm terracotta against blue and black competitors.", "تيراكوتا دافئة مقابل المنافسين بالأزرق والأسود."),
      prompt: tr("Бренд-борд: знак-зерно, три палитры, шрифт, пример упаковки.", "Brand board: bean mark, three palettes, typeface, packaging sample.", "لوحة هوية: شعار الحبة، ثلاث لوحات ألوان، خط، ونموذج تغليف."),
      basis: tr("Позиционирование, бренд, конкуренты.", "Positioning, brand, competitors.", "التموضع والعلامة والمنافسون."),
    },
  },
  // ───────── I · Interaction
  ...([
    ["Find", tr("Кофейня узнаёт о нас из рекламы и на выставке.", "A café hears about us from ads or a trade show.", "يعرف المقهى عنا من الإعلانات أو المعرض."), tr("Яндекс Директ, выставки HoReCa", "Google Ads, HoReCa shows", "إعلانات Google، معارض الضيافة"), tr("Заявки в месяц", "Leads per month", "الطلبات شهريًا")],
    ["Trust", tr("Пробует пробную поставку и обучение.", "Tries a trial delivery and training.", "يجرب توريدًا تجريبيًا وتدريبًا."), tr("Дегустация, кейсы", "Cupping, case studies", "التذوق، دراسات الحالة"), tr("Пробные поставки", "Trial deliveries", "التوريدات التجريبية")],
    ["Buy", tr("Подписывает договор «24 часа».", "Signs the 24-hour contract.", "يوقّع عقد «24 ساعة»."), tr("Менеджер, КП", "Account manager, proposal", "مدير الحساب، العرض"), tr("Конверсия в договор", "Conversion to contract", "التحويل إلى عقد")],
    ["Stay", tr("Получает зерно без срывов и тренера раз в квартал.", "Gets beans without gaps and a trainer every quarter.", "يستلم البن بلا انقطاع ومدربًا كل ربع سنة."), tr("Telegram-бот, тренер", "WhatsApp, trainer", "واتساب، المدرّب"), tr("Отток в год", "Annual churn", "التسرب السنوي")],
  ] as const).map(([step, action, tp, metric], i): SeedItem => ({ key: `j${i}`, sec: "journey", status: "approved", origin: "ai_sources", values: { step, action, touchpoints: tp, metric } })),
  ...([
    [tr("Яндекс Директ", "Google Ads", "إعلانات Google"), "need", "Find", tr("Поиск «кофе для кофейни» в трёх городах.", "Search for “coffee supplier” in three cities.", "البحث عن «مورد قهوة» في ثلاث مدن."), tr("Спрос уже есть, его нужно поймать.", "Demand exists; we need to catch it.", "الطلب موجود ونحتاج لالتقاطه.")],
    [tr("Выставки HoReCa", "HoReCa trade shows", "معارض الضيافة"), "need", "Trust", tr("Дегустации и личные встречи с владельцами.", "Cuppings and face-to-face meetings with owners.", "تذوق ولقاءات مباشرة مع الملاك."), tr("Лучшая конверсия: 35%.", "Best conversion: 35%.", "أفضل تحويل: 35%.")],
    [tr("Партнёры по оборудованию", "Equipment partners", "شركاء المعدات"), "need", "Find", tr("Рекомендации при продаже кофемашин.", "Referrals when they sell espresso machines.", "توصيات عند بيع آلات القهوة."), tr("Дешёвые и тёплые заявки.", "Cheap, warm leads.", "طلبات رخيصة ودافئة.")],
    [tr("Холодные звонки", "Cold calls", "الاتصالات الباردة"), "need", "Find", tr("Обзвон кофеен по базе 2ГИС.", "Calling cafés from a local directory.", "الاتصال بالمقاهي من دليل محلي."), tr("Быстрый старт до выставок.", "A quick start before the shows.", "بداية سريعة قبل المعارض.")],
    [tr("Наружная реклама", "Billboards", "اللوحات الإعلانية"), "skip", "Find", tr("Не нужна B2B-аудитории.", "Not needed for a B2B audience.", "غير مطلوبة لجمهور B2B."), tr("Дорого и не целится в кофейни.", "Expensive and doesn't target cafés.", "مكلفة ولا تستهدف المقاهي.")],
  ] as const).map(([name, need, step, task, why], i): SeedItem => ({ key: `ch${i}`, sec: "channels", status: "approved", origin: "ai_sources", values: { name, need, step, task, rationale: why } })),
  ...([
    [tr("Яндекс Директ", "Google Ads", "إعلانات Google"), M(350000, 35000, 140000), M(2500, 250, 1000), 25],
    [tr("Выставки HoReCa", "HoReCa trade shows", "معارض الضيافة"), M(200000, 20000, 80000), M(4000, 400, 1600), 35],
    [tr("Холодные звонки", "Cold calls", "الاتصالات الباردة"), M(150000, 15000, 60000), M(1500, 150, 600), 15],
    [tr("Партнёры по оборудованию", "Equipment partners", "شركاء المعدات"), M(80000, 8000, 32000), M(2000, 200, 800), 30],
  ] as const).map(([channel, budget, cpl, conv], i): SeedItem => ({ key: `cb${i}`, sec: "channel_budget", status: "approved", origin: "ai_sources", values: { channel, currency: CUR, budget_month: budget, cpl, lead_conv: conv, why: tr("По цене заявки прошлого года.", "Based on last year's cost per lead.", "بناءً على تكلفة الطلب في العام الماضي.") } })),
  ...([
    [tr("Почему кофейни теряют гостей из-за перебоев", "Why cafés lose guests when beans run out", "لماذا تخسر المقاهي زبائنها عند نفاد البن"), tr("Telegram", "LinkedIn", "لينكدإن"), "article", tr("Пробная поставка", "Trial delivery", "توريد تجريبي")],
    [tr("Кейс: кофейня в Самаре без срывов 12 месяцев", "Case: a Houston café with zero gaps for 12 months", "حالة: مقهى في جدة بلا انقطاع 12 شهرًا"), tr("VK", "Instagram", "إنستغرام"), "case", tr("Заявка на дегустацию", "Book a cupping", "احجز تذوقًا")],
    [tr("Как мы обжариваем: видео из цеха", "How we roast: inside the roastery", "كيف نحمّص: من داخل المحمصة"), tr("Reels", "Reels", "ريلز"), "short", tr("Подписаться", "Follow", "تابِعنا")],
    [tr("Чек-лист закупки зерна на сезон", "Seasonal bean buying checklist", "قائمة شراء البن للموسم"), tr("Email", "Email", "البريد"), "email", tr("Скачать чек-лист", "Download the checklist", "حمّل القائمة")],
    [tr("Вебинар для владельцев кофеен", "Webinar for café owners", "ندوة لملاك المقاهي"), tr("Zoom", "Zoom", "زوم"), "webinar", tr("Регистрация", "Register", "سجّل")],
    [tr("Сезонная партия: Эфиопия Гуджи", "Seasonal lot: Ethiopia Guji", "دفعة موسمية: إثيوبيا جوجي"), tr("Telegram", "Instagram", "إنستغرام"), "post", tr("Заказать пробник", "Order a sample", "اطلب عينة")],
    [tr("Сколько стоит пустая кофемашина", "What an empty grinder really costs", "كم تكلّف مطحنة فارغة"), tr("VK", "LinkedIn", "لينكدإن"), "article", tr("Посчитать потери", "Calculate the loss", "احسب الخسارة")],
    [tr("Бариста-тренер в гостях у кофейни", "A barista trainer visits a café", "مدرّب الباريستا في زيارة مقهى"), tr("Reels", "Reels", "ريلز"), "video", tr("Записаться на обучение", "Book a training", "احجز تدريبًا")],
  ] as const).map(([topic, channel, format, cta], i): SeedItem => ({ key: `cp${i}`, sec: "content_plan", status: "approved", origin: "ai_sources", values: { week: i + 1, topic, channel, format, cta, message: tr("Срыв поставки стоит дороже зерна.", "A missed delivery costs more than the beans.", "تأخر التوريد أغلى من البن نفسه.") } })),
  ...([
    [tr("Нанять менеджера по Поволжью", "Hire a Texas sales rep", "توظيف مندوب لجدة والدمام"), "owner", OWNER, "2027-01-31", tr("150 000 ₽ в месяц", "$15k a month", "60 ألف ر.س شهريًا")],
    [tr("Запустить сайт для B2B", "Launch the B2B website", "إطلاق موقع B2B"), "web", tr("фриланс", "freelancer", "مستقل"), "2027-02-15", tr("400 000 ₽", "$40k", "160 ألف ر.س")],
    [tr("Склад-хаб в Самаре", "Hub warehouse in Houston", "مستودع في جدة"), "logistics", OWNER, "2027-02-28", tr("600 000 ₽", "$60k", "240 ألف ر.س")],
    [tr("Реклама в Яндекс Директ", "Google Ads campaign", "حملة إعلانات Google"), "ads", tr("агентство", "agency", "وكالة"), "2027-03-01", tr("350 000 ₽ в месяц", "$35k a month", "140 ألف ر.س شهريًا")],
    [tr("Обучение бариста в Самаре", "Barista training in Houston", "تدريب الباريستا في جدة"), "product", PERSON, "2027-04-10", tr("80 000 ₽", "$8k", "32 ألف ر.س")],
    [tr("Выставка в Нижнем Новгороде", "Coffee trade show in Dallas", "معرض القهوة في الدمام"), "sales", tr("Ринат Ахметов", "Mike Turner", "خالد الشهري"), "2027-06-05", tr("500 000 ₽", "$50k", "200 ألف ر.س")],
  ] as const).map(([what, owner, name, deadline, budget], i): SeedItem => ({ key: `ap${i}`, sec: "action_plan", status: "approved", origin: "manual", values: { what, owner, owner_name: name, deadline, budget } })),
  {
    key: "launch", sec: "launch", status: "signed", origin: "manual",
    values: {
      what: tr("Старт рекламы в Поволжье", "Ads go live across Texas", "انطلاق الإعلانات في جدة والدمام"),
      kind: "new_market", date: "2027-03-01",
      budget: tr("350 000 ₽ в месяц", "$35k a month", "140 ألف ر.س شهريًا"),
      rationale: tr("Сначала менеджер, сайт и склад, потом реклама: иначе заявки некому обработать.", "Rep, website and warehouse first, ads second: otherwise nobody handles the leads.", "المندوب والموقع والمستودع أولًا ثم الإعلانات: وإلا فلن يعالج أحد الطلبات."),
    },
  },
  // ───────── C · Control
  ...([
    ["2027-03-31", tr("10 новых кофеен", "10 new cafés", "10 مقاهٍ جديدة"), tr("Не меньше 8: иначе пересматриваем каналы.", "At least 8, otherwise we revisit channels.", "8 على الأقل، وإلا نراجع القنوات.")],
    ["2027-06-30", tr("20 новых кофеен", "20 new cafés", "20 مقهى جديدًا"), tr("Не меньше 16.", "At least 16.", "16 على الأقل.")],
    ["2027-09-30", tr("40 новых кофеен", "40 new cafés", "40 مقهى جديدًا"), tr("Не меньше 34.", "At least 34.", "34 على الأقل.")],
  ] as const).map(([date, what, threshold], i): SeedItem => ({ key: `cpt${i}`, sec: "checkpoints", status: "approved", origin: "manual", values: { date, what, threshold } })),
  {
    key: "met1", sec: "metrics", status: "approved", origin: "manual",
    values: { name: tr("Цена заявки", "Cost per lead", "تكلفة الطلب"), goal: tr("Выручка 90 млн ₽", "Revenue $9M", "إيرادات 36 مليون ر.س"), plan: tr("2 500 ₽", "$250", "1,000 ر.س"), fact: tr("2 300 ₽", "$230", "920 ر.س") },
  },
  {
    key: "met2", sec: "metrics", status: "approved", origin: "manual",
    values: { name: tr("Отток кофеен", "Café churn", "تسرب المقاهي"), goal: tr("40 новых кофеен", "40 new cafés", "40 مقهى جديدًا"), plan: "≤ 15%", fact: "12%" },
  },
];

function PLAN_A(): Tr {
  return PLAN.pointA;
}

/** Факт Контроля по целям: на 1-е число месяца */
export const CHECKINS: { goal: string; date: string; value: Record<Lang, string> }[] = [
  { goal: "goal1", date: "2026-10-01", value: { ru: "52", en: "5.2", ar: "20.8" } },
  { goal: "goal1", date: "2026-11-01", value: { ru: "55", en: "5.5", ar: "22" } },
  { goal: "goal2", date: "2026-10-01", value: { ru: "4", en: "4", ar: "4" } },
  { goal: "goal2", date: "2026-11-01", value: { ru: "6", en: "6", ar: "6" } },
  { goal: "goal3", date: "2026-10-01", value: { ru: "31", en: "31", ar: "31" } },
  { goal: "goal3", date: "2026-11-01", value: { ru: "32", en: "32", ar: "32" } },
  { goal: "goal1", date: "2026-12-01", value: { ru: "57", en: "5.7", ar: "22.8" } },
  { goal: "goal2", date: "2026-12-01", value: { ru: "9", en: "9", ar: "9" } },
  { goal: "goal3", date: "2026-12-01", value: { ru: "33", en: "33", ar: "33" } },
];

/** Подписанные выводы этапов: ими открываются главы документа */
export const SUMMARIES: Record<Lang, Record<string, StageSummaryData>> = {
  ru: {
    analysis: {
      thesis: "Рынок растёт на 18%, а конкуренты срывают сроки в сезон",
      takeaway: "Specialty в Поволжье растёт, но зерно подорожало на 30%. Лидер рынка дешевле на 10–15%, но срывает поставки: это наш вход.",
      numbers: [{ value: "18%", label: "рост рынка в Поволжье в год" }, { value: "30%", label: "подорожание зелёного зерна" }, { value: "12%", label: "наш отток кофеен (в нише 20–30%)" }],
      chart: { title: "Выручка по сегментам", unit: "млн ₽", rows: [{ label: "Кофейни Казани", value: 33.6 }, { label: "Онлайн-подписка", value: 14.4 }] },
      tasks: [{ title: "Подготовить линию маркировки", owner: "Илья Гарипов", due: "2026-12-31" }],
    },
    strategy: {
      thesis: "Берём Поволжье: 90 млн ₽ и 40 новых кофеен к осени 2027",
      takeaway: "Первый сегмент — кофейни Поволжья, уставшие от срывов. Цель напряжённая: почти вдвое к 2026 году.",
      numbers: [{ value: "90 млн ₽", label: "выручка к 31.12.2027" }, { value: "40", label: "кофеен вне Казани к 30.09.2027" }, { value: "12 млн ₽", label: "бюджет на год" }],
      chart: { title: "Бюджет по этапам", unit: "млн ₽", rows: [{ label: "Design", value: 1.5 }, { label: "Interaction", value: 9.5 }, { label: "Control", value: 1 }] },
      tasks: [{ title: "Нанять менеджера по Поволжью", owner: "Илья Гарипов", due: "2027-01-31" }],
    },
    design: {
      thesis: "«Поставка 24 часа» с неустойкой — продукт со здоровой экономикой",
      takeaway: "Подписка для кофеен: отгрузка за 24 часа, неустойка за опоздание. LTV/CAC 7,3: каждая кофейня окупается за пять месяцев.",
      numbers: [{ value: "24 ч", label: "срок отгрузки" }, { value: "7,3×", label: "LTV / CAC" }, { value: "38%", label: "маржинальность подписки" }],
      chart: null,
      tasks: [{ title: "Склад-хаб в Самаре", owner: "Илья Гарипов", due: "2027-02-28" }],
    },
    interaction: {
      thesis: "Реклама стартует 1 марта, заявка стоит от 1 500 до 4 000 ₽",
      takeaway: "780 тыс. ₽ в месяц на четыре канала дают около 330 заявок. Сначала менеджер, сайт и склад, потом реклама.",
      numbers: [{ value: "330", label: "заявок в месяц" }, { value: "2 500 ₽", label: "цена заявки в Директе" }, { value: "35%", label: "конверсия с выставок" }],
      chart: { title: "Заявки в месяц по каналам", unit: "заявок", rows: [{ label: "Яндекс Директ", value: 140 }, { label: "Холодные звонки", value: 100 }, { label: "Выставки HoReCa", value: 50 }, { label: "Партнёры", value: 40 }] },
      tasks: [{ title: "Запустить сайт для B2B", owner: "фриланс", due: "2027-02-15" }, { title: "Старт рекламы в Поволжье", owner: "агентство", due: "2027-03-01" }],
    },
    control: {
      thesis: "Сверяем раз в месяц: 10 кофеен к 31 марта, 20 к 30 июня",
      takeaway: "Выручка опережает план на 2 млн ₽, новых кофеен 6 из 40. Цена заявки ниже плана.",
      numbers: [{ value: "+2 млн ₽", label: "к плану по выручке" }, { value: "6 из 40", label: "новых кофеен" }, { value: "2 300 ₽", label: "цена заявки, факт" }],
      chart: null,
      tasks: [{ title: "Сверка за декабрь", owner: "Мария Соколова", due: "2027-01-05" }],
    },
  },
  en: {
    analysis: {
      thesis: "The market grows 18% a year, and competitors miss peak-season deliveries",
      takeaway: "Specialty coffee in Texas is growing, but green coffee is up 30%. The market leader is 10–15% cheaper but misses deliveries: that is our way in.",
      numbers: [{ value: "18%", label: "market growth in Texas per year" }, { value: "30%", label: "rise in green coffee prices" }, { value: "12%", label: "our café churn (niche: 20–30%)" }],
      chart: { title: "Revenue by segment", unit: "$M", rows: [{ label: "Austin cafés", value: 3.36 }, { label: "Online subscription", value: 1.44 }] },
      tasks: [{ title: "Set up the labelling line", owner: "Daniel Reyes", due: "2026-12-31" }],
    },
    strategy: {
      thesis: "We take Texas: $9M and 40 new cafés by autumn 2027",
      takeaway: "First segment: Texas cafés tired of late deliveries. The goal is a stretch: nearly double 2026.",
      numbers: [{ value: "$9M", label: "revenue by 31.12.2027" }, { value: "40", label: "cafés outside Austin by 30.09.2027" }, { value: "$1.2M", label: "annual budget" }],
      chart: { title: "Budget by stage", unit: "$k", rows: [{ label: "Design", value: 150 }, { label: "Interaction", value: 950 }, { label: "Control", value: 100 }] },
      tasks: [{ title: "Hire a Texas sales rep", owner: "Daniel Reyes", due: "2027-01-31" }],
    },
    design: {
      thesis: "“24-hour supply” with a lateness penalty: a product with healthy economics",
      takeaway: "A café subscription: dispatch within 24 hours, a penalty if we are late. LTV/CAC 7.3: each café pays back in five months.",
      numbers: [{ value: "24 h", label: "dispatch time" }, { value: "7.3×", label: "LTV / CAC" }, { value: "38%", label: "subscription margin" }],
      chart: null,
      tasks: [{ title: "Hub warehouse in Houston", owner: "Daniel Reyes", due: "2027-02-28" }],
    },
    interaction: {
      thesis: "Ads go live on 1 March; a lead costs $150 to $400",
      takeaway: "$78k a month across four channels brings about 330 leads. Rep, website and warehouse first, then ads.",
      numbers: [{ value: "330", label: "leads per month" }, { value: "$250", label: "cost per lead, Google Ads" }, { value: "35%", label: "conversion from trade shows" }],
      chart: { title: "Leads per month by channel", unit: "leads", rows: [{ label: "Google Ads", value: 140 }, { label: "Cold calls", value: 100 }, { label: "HoReCa shows", value: 50 }, { label: "Partners", value: 40 }] },
      tasks: [{ title: "Launch the B2B website", owner: "freelancer", due: "2027-02-15" }, { title: "Ads go live across Texas", owner: "agency", due: "2027-03-01" }],
    },
    control: {
      thesis: "Monthly check: 10 cafés by 31 March, 20 by 30 June",
      takeaway: "Revenue is $200k ahead of plan; 6 of 40 new cafés signed. Cost per lead is below plan.",
      numbers: [{ value: "+$0.2M", label: "revenue vs plan" }, { value: "6 of 40", label: "new cafés" }, { value: "$230", label: "cost per lead, actual" }],
      chart: null,
      tasks: [{ title: "December check-in", owner: "Sarah Mitchell", due: "2027-01-05" }],
    },
  },
  ar: {
    analysis: {
      thesis: "السوق ينمو 18% سنويًا، والمنافسون يتأخرون في التوريد في المواسم",
      takeaway: "القهوة المختصة في جدة والدمام تنمو، لكن البن الأخضر ارتفع 30%. المنافس الأكبر أرخص بنسبة 10–15% لكنه يتأخر في التوريد: هذا مدخلنا.",
      numbers: [{ value: "18%", label: "نمو السوق سنويًا" }, { value: "30%", label: "ارتفاع سعر البن الأخضر" }, { value: "12%", label: "تسرب المقاهي لدينا (المجال: 20–30%)" }],
      chart: { title: "الإيرادات حسب الشريحة", unit: "مليون ر.س", rows: [{ label: "مقاهي الرياض", value: 13.4 }, { label: "الاشتراك الإلكتروني", value: 5.8 }] },
      tasks: [{ title: "تجهيز خط الملصقات", owner: "فيصل القحطاني", due: "2026-12-31" }],
    },
    strategy: {
      thesis: "نتوسع إلى جدة والدمام: 36 مليون ر.س و40 مقهى جديدًا بحلول خريف 2027",
      takeaway: "الشريحة الأولى: مقاهي جدة والدمام المتضررة من تأخر التوريد. الهدف طموح: قرابة ضعف 2026.",
      numbers: [{ value: "36 مليون", label: "إيرادات بحلول 31.12.2027" }, { value: "40", label: "مقهى خارج الرياض بحلول 30.09.2027" }, { value: "4.8 مليون", label: "الميزانية السنوية (ر.س)" }],
      chart: { title: "الميزانية حسب المرحلة", unit: "ألف ر.س", rows: [{ label: "Design", value: 600 }, { label: "Interaction", value: 3800 }, { label: "Control", value: 400 }] },
      tasks: [{ title: "توظيف مندوب لجدة والدمام", owner: "فيصل القحطاني", due: "2027-01-31" }],
    },
    design: {
      thesis: "«توريد خلال 24 ساعة» مع تعويض عن التأخير: منتج باقتصاديات سليمة",
      takeaway: "اشتراك للمقاهي: شحن خلال 24 ساعة وتعويض عند التأخير. نسبة LTV/CAC تبلغ 7.3: يسترد كل مقهى تكلفته خلال خمسة أشهر.",
      numbers: [{ value: "24 س", label: "مدة الشحن" }, { value: "7.3×", label: "LTV / CAC" }, { value: "38%", label: "هامش الاشتراك" }],
      chart: null,
      tasks: [{ title: "مستودع في جدة", owner: "فيصل القحطاني", due: "2027-02-28" }],
    },
    interaction: {
      thesis: "الإعلانات تنطلق في 1 مارس، وتكلفة الطلب بين 600 و1,600 ر.س",
      takeaway: "312 ألف ر.س شهريًا على أربع قنوات تجلب نحو 330 طلبًا. المندوب والموقع والمستودع أولًا، ثم الإعلانات.",
      numbers: [{ value: "330", label: "طلبًا شهريًا" }, { value: "1,000 ر.س", label: "تكلفة الطلب في Google" }, { value: "35%", label: "التحويل من المعارض" }],
      chart: { title: "الطلبات شهريًا حسب القناة", unit: "طلب", rows: [{ label: "إعلانات Google", value: 140 }, { label: "الاتصالات الباردة", value: 100 }, { label: "معارض الضيافة", value: 50 }, { label: "الشركاء", value: 40 }] },
      tasks: [{ title: "إطلاق موقع B2B", owner: "مستقل", due: "2027-02-15" }, { title: "انطلاق الإعلانات في جدة والدمام", owner: "وكالة", due: "2027-03-01" }],
    },
    control: {
      thesis: "متابعة شهرية: 10 مقاهٍ بحلول 31 مارس، و20 بحلول 30 يونيو",
      takeaway: "الإيرادات متقدمة على الخطة بـ0.8 مليون ر.س، وتم التعاقد مع 6 من 40 مقهى. تكلفة الطلب أقل من المخطط.",
      numbers: [{ value: "+0.8 مليون", label: "الإيرادات مقابل الخطة" }, { value: "6 من 40", label: "مقاهٍ جديدة" }, { value: "920 ر.س", label: "تكلفة الطلب الفعلية" }],
      chart: null,
      tasks: [{ title: "متابعة ديسمبر", owner: "سارة العتيبي", due: "2027-01-05" }],
    },
  },
};

/** Слой быстрого чтения документа (обычно его пишет ИИ при сборке; здесь написан вручную, без вызова ИИ) */
export const DIGEST: Record<Lang, Omit<Digest, "stages">> = {
  ru: {
    headline: "Вырасти с 48 до 90 млн ₽ через Поволжье: поставка за 24 часа без срывов в сезон",
    subline: "Цель — выручка 90 млн ₽ к 31.12.2027; 40 новых кофеен в Поволжье к 30.09.2027 и доля онлайн 40%.",
    decisions: [
      { title: "Первый сегмент — кофейни Поволжья, уставшие от срывов", why: "Срывы поставок в сезон — сильная боль клиентов конкурента, и мы можем её решить." },
      { title: "Продукт «Поставка 24 часа» с неустойкой за опоздание", why: "Скорость и надёжность становятся гарантией, а не обещанием." },
      { title: "Бюджет 12 млн ₽: 9,5 млн на взаимодействие с рынком", why: "Основная часть идёт на привлечение кофеен в новом регионе." },
    ],
    risks: [
      { risk: "Цель оценена как «напряжённая»", answer: "Ежемесячная сверка: 10 кофеен к 31.03, 20 к 30.06, коррекция каналов по итогам." },
      { risk: "Зерно +30%, маржа упала с 38% до 29%", answer: "Премиум «24 часа» с ценой +10%; скидку −15% не берём." },
      { risk: "Нет веб-разработчика, а сайт нужен к 15.02.2027", answer: "Разовый проект с фрилансером, без найма в штат." },
    ],
  },
  en: {
    headline: "Grow from $4.8M to $9M across Texas: 24-hour supply with no peak-season gaps",
    subline: "Goal: $9M revenue by 31.12.2027; 40 new cafés across Texas by 30.09.2027 and a 40% online share.",
    decisions: [
      { title: "First segment: Texas cafés tired of late deliveries", why: "Seasonal delivery failures are a strong pain for a competitor's clients, and we can solve it." },
      { title: "Product: “24-hour supply” with a lateness penalty", why: "Speed and reliability become a guarantee, not a promise." },
      { title: "Budget $1.2M: $950k on market interaction", why: "Most of it goes to winning cafés in the new region." },
    ],
    risks: [
      { risk: "The goal is rated a stretch", answer: "Monthly check-ins: 10 cafés by 31 Mar, 20 by 30 Jun, channels adjusted on results." },
      { risk: "Green coffee +30%, margin down from 38% to 29%", answer: "A “24 hours” premium at +10%; no −15% discount." },
      { risk: "No web developer, but the website is due 15.02.2027", answer: "A one-off freelance project, no full-time hire." },
    ],
  },
  ar: {
    headline: "النمو من 19.2 إلى 36 مليون ر.س عبر جدة والدمام: توريد خلال 24 ساعة بلا انقطاع في المواسم",
    subline: "الهدف: إيرادات 36 مليون ر.س بحلول 31.12.2027، و40 مقهى جديدًا بحلول 30.09.2027، وحصة إلكترونية 40%.",
    decisions: [
      { title: "الشريحة الأولى: مقاهي جدة والدمام المتضررة من تأخر التوريد", why: "تأخر التوريد في المواسم مشكلة كبيرة لعملاء المنافس، ونستطيع حلها." },
      { title: "المنتج: «توريد خلال 24 ساعة» مع تعويض عن التأخير", why: "تتحول السرعة والموثوقية إلى ضمان لا وعد." },
      { title: "ميزانية 4.8 مليون ر.س: 3.8 مليون للتفاعل مع السوق", why: "يذهب معظمها إلى كسب المقاهي في المنطقة الجديدة." },
    ],
    risks: [
      { risk: "الهدف مصنّف «طموحًا»", answer: "متابعة شهرية: 10 مقاهٍ بحلول 31 مارس، و20 بحلول 30 يونيو، وتعديل القنوات حسب النتائج." },
      { risk: "البن +30% والهامش انخفض من 38% إلى 29%", answer: "ميزة «24 ساعة» بسعر +10%؛ ولا خصم −15%." },
      { risk: "لا مطوّر مواقع، والموقع مطلوب بحلول 15.02.2027", answer: "مشروع لمرة واحدة مع مستقل، دون توظيف دائم." },
    ],
  },
};

/** Противоречие для экрана проверки: контрольная точка спорит с датой старта рекламы */
export const CONFLICT: Record<Lang, { title: string; why: string; proposed: string; rationale: string; summary: string }> = {
  ru: {
    title: "10 новых кофеен к 31 марта при старте рекламы 1 марта",
    why: "Контрольная точка ждёт 10 новых кофеен к 31.03.2027, а реклама в Поволжье стартует только 01.03.2027. При цикле сделки 21 день за месяц рекламы B2B-продажи не дадут десять подписанных кофеен. Первая же сверка покажет провал, хотя план может идти по графику.",
    proposed: "Менеджер по Поволжью нанят, сайт для B2B запущен, реклама идёт с 1 марта; в воронке есть заявки и переговоры с кофейнями",
    rationale: "К 31 марта можно проверить подготовительные шаги и первую воронку. Порог по клиентам разумнее ставить после первых данных по конверсии; 20 кофеен к 30 июня тоже стоит пересмотреть после этой сверки.",
    summary: "Проверено 58 записей. Найдено 2 вопроса, один решён.",
  },
  en: {
    title: "10 new cafés by 31 March, but ads start on 1 March",
    why: "The checkpoint expects 10 new cafés by 31.03.2027, while ads across Texas only start on 01.03.2027. With a 21-day sales cycle, one month of advertising will not produce ten signed B2B cafés. The first check-in will show a failure even if the plan is on track.",
    proposed: "Texas rep hired, B2B website live, ads running since 1 March; leads and café negotiations in the pipeline",
    rationale: "By 31 March we can check the preparation steps and the first pipeline. A café-count threshold makes more sense after the first conversion data; the 20 cafés by 30 June should also be reviewed after that check-in.",
    summary: "58 records checked. 2 issues found, one resolved.",
  },
  ar: {
    title: "10 مقاهٍ جديدة بحلول 31 مارس بينما تنطلق الإعلانات في 1 مارس",
    why: "نقطة المتابعة تتوقع 10 مقاهٍ جديدة بحلول 31.03.2027، بينما تنطلق الإعلانات في جدة والدمام في 01.03.2027 فقط. مع دورة بيع مدتها 21 يومًا، لن يحقق شهر واحد من الإعلانات عشرة عقود مع مقاهٍ. ستُظهر أول متابعة فشلًا حتى لو كانت الخطة تسير وفق الجدول.",
    proposed: "تم توظيف المندوب، وإطلاق موقع B2B، والإعلانات تعمل منذ 1 مارس؛ وفي مسار المبيعات طلبات ومفاوضات مع مقاهٍ",
    rationale: "بحلول 31 مارس يمكن التحقق من الخطوات التحضيرية وأول مسار مبيعات. وضع حد لعدد المقاهي منطقي بعد أول بيانات التحويل؛ ويجب مراجعة هدف 20 مقهى بحلول 30 يونيو بعد هذه المتابعة أيضًا.",
    summary: "تم فحص 58 سجلًا. وُجدت مسألتان، حُلّت إحداهما.",
  },
};

export const SOURCES: Record<Lang, { title: string; url?: string; summary: string }[]> = {
  ru: [
    { title: "Интервью с владельцами кофеен, Самара", summary: "9 интервью: срывы поставок, нестабильная обжарка, цена." },
    { title: "Отзывы кофеен о поставщиках на 2ГИС", summary: "14 жалоб на сроки поставки за полгода." },
    { title: "Выгрузка CRM за 2026 год", summary: "120 кофеен, отток 12%, средний чек 2 400 ₽." },
    { title: "Обзор рынка specialty-кофе Поволжья, 2026", url: "https://example.com/obzor-specialty-2026", summary: "Число кофеен specialty в регионе выросло на треть за два года, рынок растёт на 18% в год." },
    { title: "Цены на зелёное зерно и новые правила маркировки", url: "https://example.com/zerno-ceny-2026", summary: "Арабика подорожала примерно на 30% за год; с 2027 года обжаренный кофе нужно маркировать." },
  ],
  en: [
    { title: "Interviews with café owners, Houston", summary: "9 interviews: late deliveries, inconsistent roast, price." },
    { title: "Café reviews of suppliers on Google", summary: "14 complaints about delivery times in six months." },
    { title: "CRM export for 2026", summary: "120 cafés, 12% churn, average ticket $240." },
    { title: "Texas specialty coffee market review, 2026", url: "https://example.com/texas-specialty-2026", summary: "Specialty cafés in the region grew by a third in two years; the market grows 18% a year." },
    { title: "Green coffee prices and new labelling rules", url: "https://example.com/green-coffee-2026", summary: "Arabica rose about 30% in a year; from 2027 every pack needs origin and roast-date traceability." },
  ],
  ar: [
    { title: "مقابلات مع ملاك مقاهٍ، جدة", summary: "9 مقابلات: تأخر التوريد، وتفاوت التحميص، والسعر." },
    { title: "تقييمات المقاهي للموردين على خرائط Google", summary: "14 شكوى من مواعيد التوريد خلال ستة أشهر." },
    { title: "تصدير CRM لعام 2026", summary: "120 مقهى، تسرب 12%، متوسط الفاتورة 960 ر.س." },
    { title: "مراجعة سوق القهوة المختصة في جدة والمنطقة الشرقية، 2026", url: "https://example.com/saudi-specialty-2026", summary: "زاد عدد المقاهي المختصة بمقدار الثلث خلال عامين، وينمو السوق 18% سنويًا." },
    { title: "أسعار البن الأخضر واشتراطات الملصقات الجديدة", url: "https://example.com/green-coffee-sa-2026", summary: "ارتفعت الأرابيكا نحو 30% خلال عام؛ ومن 2027 يجب أن تحمل كل عبوة بيانات المنشأ وتاريخ التحميص." },
  ],
};

export { NA };
