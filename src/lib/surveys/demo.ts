import type { SurveyInsights, SurveyQuestion } from "@/db/schema";
import type { Resp } from "./stats";
import { templateOf } from "./templates";

/**
 * Пример анкеты с готовыми результатами для новых пользователей.
 * Настоящее исследование B2B-рынка промышленной автоматики (23 ответа, ноябрь 2026), обезличенное:
 * без названия заказчика, без личных данных, без текстовых ответов и уточнений «Другое».
 */

const ANSWERS: [string, Record<string, unknown>][] = [["2026-12-01",{"industry":"__other","process":"mixed","staff":"s500","revenue":"rna","sites":"few","ownership":"private","role":"mech","control":"plc","age":"none","service":"own","incidents":"i2","problems":["remote","legacy","history","manual"],"costliest":"legacy","hour_cost":"c200","duration":"d4","approach":"unknown","contractors":"never","decider":"board","first_step":"none","why_not":"ourselves","payment":"unknown","want_report":"no","call":"no","consent":true}],["2026-12-01",{"industry":"chem","process":"mixed","staff":"s250","revenue":"r2000","sites":"few","ownership":"private","role":"__other","control":"unknown","age":"unknown","service":"own","incidents":"i2","problems":["defects"],"costliest":"defects","hour_cost":"cna","duration":"d4","stop_cost":"u300","approach":"extend","contractors":"never","decider":"board","first_step":"audit","budget":"b100","payment":"stages","want_report":"no","call":"no","consent":true}],["2026-11-30",{"industry":"food","process":"engineering","staff":"s250","revenue":"rna","sites":"one","ownership":"private","role":"cto","control":"relay","age":"half","service":"short","incidents":"i5","problems":["legacy"],"costliest":"__other","hour_cost":"cna","duration":"d4","stop_cost":"una","approach":"pilot","contractors":"never","decider":"board","first_step":"pilot","budget":"bna","payment":"stages","want_report":"no","call":"no","consent":true}],["2026-11-27",{"industry":"metal","process":"discrete","staff":"s100","revenue":"rna","sites":"few","ownership":"private","role":"__other","control":"mixed","age":"quarter","service":"own","incidents":"zero","problems":["none"],"hour_cost":"cna","approach":"unknown","contractors":"never","decider":"board","first_step":"none","why_not":"budget","payment":"unknown","want_report":"yes","call":"no","consent":true}],["2026-11-26",{"industry":"metal","process":"discrete","staff":"s500p","revenue":"r2000p","sites":"many","ownership":"state","role":"cto","control":"mixed","age":"most","service":"own","incidents":"i10","problems":["manual","import"],"costliest":"import","hour_cost":"cna","duration":"d24","stop_cost":"una","approach":"pilot","contractors":"never","decider":"tender","first_step":"look","budget":"b100","payment":"stages","want_report":"yes","call":"no","consent":true}],["2026-11-26",{"industry":"__other","process":"engineering","staff":"s50","revenue":"r100","sites":"few","ownership":"private","role":"cto","control":"scada","age":"none","service":"contractor","incidents":"i5","problems":["legacy","import","link","power","staff","remote"],"costliest":"import","hour_cost":"c10","duration":"d4","approach":"extend","contractors":"bad","what_wrong":["broken"],"decider":"board","first_step":"pilot","budget":"b100","payment":"monthly","want_report":"no","call":"no","consent":true}],["2026-11-26",{"industry":"utility","process":"engineering","staff":"s50","revenue":"r800","sites":"many","ownership":"private","role":"cto","control":"mixed","age":"none","service":"own","incidents":"zero","problems":["remote"],"costliest":"late","hour_cost":"c200","approach":"extend","contractors":"never","decider":"board","first_step":"pilot","budget":"bna","payment":"unknown","want_report":"no","call":"no","consent":true}],["2026-11-24",{"industry":"food","process":"engineering","staff":"s50","revenue":"r2000","sites":"few","ownership":"private","role":"cto","control":"unknown","age":"none","service":"nobody","incidents":"zero","problems":["power"],"costliest":"power","hour_cost":"cna","approach":"unknown","contractors":"never","decider":"me","first_step":"none","why_not":"other","payment":"unknown","want_report":"no","call":"no","consent":true}],["2026-11-24",{"industry":"metal","process":"discrete","staff":"s500","revenue":"r2000","sites":"few","ownership":"holding","role":"cto","control":"mixed","age":"most","service":"short","incidents":"i10p","problems":["defects","manual","staff"],"costliest":"staff","hour_cost":"cna","duration":"d24","stop_cost":"una","approach":"unknown","contractors":"bad","what_wrong":["broken","price"],"decider":"__other","first_step":"none","why_not":"budget","payment":"unknown","want_report":"yes","call":"no","consent":true}],["2026-11-23",{"industry":"__other","process":"mixed","staff":"s50","revenue":"r800","sites":"one","ownership":"private","role":"cto","control":"mixed","incidents":"zero","problems":["power"],"payment":"unknown","want_report":"yes","call":"no","consent":true}],["2026-11-19",{"industry":"wood","process":"discrete","staff":"s50","revenue":"r100","sites":"one","ownership":"private","role":"shop","control":"mixed","age":"most","service":"nobody","incidents":"i2","problems":["import","power"],"costliest":"import","hour_cost":"c10","duration":"d24p","approach":"full","contractors":"never","decider":"me","first_step":"none","why_not":"ourselves","payment":"unknown","want_report":"no","call":"no","consent":true}],["2026-11-19",{"industry":"metal","process":"discrete","staff":"s100","revenue":"r100","sites":"one","ownership":"private","role":"cto","control":"mixed","age":"most","service":"own","incidents":"i5","problems":["load","manual","energy"],"costliest":"load","hour_cost":"c50","duration":"d24p","approach":"extend","contractors":"never","first_step":"none","why_not":"notacute","want_report":"no","call":"yes","consent":true}],["2026-11-18",{"industry":"wood","process":"mixed","staff":"s50","revenue":"rna","sites":"few","ownership":"private","role":"cto","control":"plc","age":"most","service":"own","incidents":"zero","problems":["import","staff"],"costliest":"import","hour_cost":"cna","approach":"unknown","contractors":"never","decider":"board","first_step":"none","why_not":"ourselves","payment":"unknown","want_report":"no","call":"no","consent":true}],["2026-11-18",{"industry":"__other","process":"mixed","staff":"s500p","sites":"few","ownership":"private","role":"cto","control":"scada","age":"quarter","service":"own","incidents":"i2","problems":["none"],"contractors":"good","decider":"tender","first_step":"none","why_not":"ourselves","want_report":"yes","call":"no","consent":true}],["2026-11-18",{"industry":"mining","process":"mixed","staff":"s50","revenue":"r100","sites":"one","ownership":"private","role":"shop","control":"mixed","age":"none","service":"own","incidents":"i2","problems":["none"],"hour_cost":"c10","duration":"d4","approach":"extend","contractors":"never","decider":"me","first_step":"look","budget":"b100","payment":"once","want_report":"no","call":"no","consent":true}],["2026-11-14",{"industry":"food","process":"continuous","staff":"s500p","revenue":"rna","sites":"many","ownership":"holding","role":"__other","control":"scada","age":"none","service":"own","incidents":"i10p","problems":["power","history"],"costliest":"power","hour_cost":"c200p","duration":"d4","approach":"pilot","contractors":"never","decider":"tender","first_step":"none","why_not":"ourselves","payment":"unknown","want_report":"yes","call":"yes","consent":true}],["2026-11-12",{"industry":"food","process":"mixed","staff":"s500","revenue":"rna","sites":"few","ownership":"private","role":"cto","control":"mixed","age":"none","service":"own","incidents":"i2","problems":["import","power","remote"],"costliest":"power","hour_cost":"cna","duration":"d1","stop_cost":"una","approach":"extend","contractors":"never","decider":"holding","first_step":"look","budget":"bna","payment":"unknown","want_report":"yes","call":"yes","consent":true}],["2026-11-12",{"industry":"chem","process":"discrete","staff":"s100","revenue":"rna","sites":"few","ownership":"private","role":"cto","control":"plc","age":"none","service":"own","incidents":"i10p","problems":["power"],"costliest":"import","hour_cost":"cna","duration":"d24","stop_cost":"una","approach":"unknown","contractors":"never","decider":"me","first_step":"none","why_not":"ourselves","payment":"unknown","want_report":"yes","call":"no","consent":true}],["2026-11-10",{"industry":"utility","process":"engineering","staff":"s50","revenue":"rna","sites":"many","ownership":"private","role":"owner","control":"mixed","age":"none","service":"short","incidents":"i2","problems":["import","power","__other"],"costliest":"import","hour_cost":"cna","duration":"unknown","stop_cost":"una","approach":"extend","contractors":"bad","what_wrong":["__other"],"decider":"me","first_step":"audit","budget":"bna","payment":"unknown","want_report":"yes","consent":true}],["2026-11-09",{"industry":"food","process":"mixed","staff":"s100","revenue":"rna","sites":"one","ownership":"private","role":"cto","control":"manual","age":"none","service":"own","incidents":"i2","problems":["load","manual","power"],"costliest":"power","hour_cost":"cna","duration":"d4","approach":"pilot","contractors":"never","decider":"board","first_step":"none","payment":"stages","want_report":"yes","call":"no","consent":true}],["2026-11-09",{"industry":"food","process":"engineering","staff":"s50","revenue":"rna","sites":"few","ownership":"private","role":"cto","control":"mixed","age":"half","service":"short","incidents":"i5","problems":["remote","import","staff"],"costliest":"import","hour_cost":"cna","duration":"d24","approach":"pilot","contractors":"good","decider":"me","first_step":"pilot","budget":"b1m","payment":"stages","want_report":"yes","call":"yes","consent":true}],["2026-11-09",{"industry":"chem","process":"mixed","staff":"s500","revenue":"r100","sites":"one","ownership":"private","role":"cto","control":"scada","age":"quarter","service":"own","incidents":"i5","problems":["none"],"hour_cost":"c200","duration":"d4","approach":"extend","contractors":"steady","decider":"board","first_step":"none","payment":"unknown","want_report":"no","call":"no","consent":true}],["2026-11-09",{"industry":"food","process":"engineering","staff":"s500","revenue":"rna","sites":"few","ownership":"private","role":"__other","control":"mixed","age":"quarter","service":"own","incidents":"i2","problems":["power"],"costliest":"power","hour_cost":"cna","duration":"d1","approach":"extend","contractors":"good","decider":"board","first_step":"none","payment":"unknown","want_report":"yes","call":"no","consent":true}]];

export const DEMO_INSIGHTS: SurveyInsights = {
  "n": 23,
  "at": "2026-12-03T13:25:06.438Z",
  "findings": [
    {
      "title": "Главная названная проблема — импортная автоматика и отключения электричества",
      "detail": "Факт: в списке проблем чаще всего отмечали отключения электричества (10 из 23, 43%) и импортную автоматику без запчастей, лицензий и специалистов (7 из 23, 30%). Среди тех, кто выбрал самую дорогую проблему, лидируют те же две: импортная автоматика — 7 из 18 (39%), отключения — 5 из 18 (28%). Вместе это две трети выборов (12 из 18). Позднее оповещение об авариях (0 отметок) и «некуда подключить датчики» (0) почти не названы. Толкование: оповещения и удалённый контроль в этой выборке отклика почти не нашли; ближе к запросу вопросы запчастей и питания. Выборка мала, выводы предварительные.",
      "basedOn": 23
    },
    {
      "title": "Парк оборудования разнородный, но свои силы пока справляются",
      "detail": "Факт: 12 из 23 (52%) описывают оборудование как «разное разных лет вперемешку», ещё 3 (13%) — ПЛК без единой системы; современная SCADA только у 4 (17%). При этом 15 из 22 (68%) обслуживают автоматику своими силами и справляются, 4 (18%) жалуются на нехватку специалистов. Толкование: разнородность есть, но острой боли от неё респонденты не называют (проблема «старое не связано с новым» — у 3 из 23, 13%).",
      "basedOn": 23
    },
    {
      "title": "Потери от остановок реальны, но их почти никто не считает",
      "detail": "Факт: за 6 месяцев хотя бы одна авария была у 18 из 23 (78%); 3–5 раз у 5 (22%), больше 5 раз у 4 (17%). Обычная остановка длится 1–4 часа у 8 из 17 (47%), дольше 4 часов у 6 из 17 (35%). Стоимость часа не считали 13 из 21 (62%), стоимость остановки целиком не смогли оценить 6 из 7 (86%). Единственная названная сумма в описаниях случаев — 3,7 млн ₽ при отключении электричества по вине поставщика (1 ответ). Толкование: сам факт «не считаем» — важный результат, он снижает готовность покупать; калькулятор цены простоя — сильный аргумент в продаже.",
      "basedOn": 23
    },
    {
      "title": "Готовность что-то менять низкая; предпочтение — дополнять, а не заменять",
      "detail": "Факт: «Пока не готовы ничего менять» — 13 из 22 (59%), главная причина — «справляемся своими силами» (6 из 10, 60%). Пилот на одном участке за фиксированную цену приемлем для 4 (18%), бесплатная диагностика для 2 (9%), показ у других для 3 (14%). Дополнить существующее хотят 9 из 21 (43%), полную замену — 1 (5%). Бюджет на первый шаг назвали 9: до 100 тыс. ₽ — 4, 300 тыс.–1 млн — 1, не знают — 4. Толкование: вход через небольшой пилот «поверх существующего»; бюджеты пока скромные.",
      "basedOn": 22
    },
    {
      "title": "Тёплых контактов немного: отчёт хотят половина, разговор — единицы",
      "detail": "Факт: бесплатный отчёт хотят 12 из 23 (52%), на 20-минутный разговор согласны 4 из 22 (18%). Решение чаще готовит технарь, а принимает директор (10 из 21, 48%), сам решает 6 (29%); по тендеру — 3 (14%). Толкование: 4 контакта для звонка — реалистичный пул горячих лидов; отчёт подойдёт для долгого прогрева. Мало ЖКХ, добычи и собственников, поэтому сегменты сравнивать рано.",
      "basedOn": 23
    }
  ],
  "themes": {},
  "gaps": [
    "Сколько в рублях за год обходятся отключения электричества и отсутствие запчастей к импортной автоматике, и какая часть простоев связана с каждой из причин?",
    "Что делает предприятие сейчас при отключении питания и поломке импортных узлов (резервное питание, склад запчастей, аналоги, ремонт у подрядчика) и чем это не устраивает?",
    "Как быстро узнают об аварии (сразу, в течение часа, на следующей смене) и кто об этом узнаёт?",
    "Какие условия нужны, чтобы согласиться на пилот или диагностику (цена, срок, гарантия, примеры у похожих предприятий), и кто это должен утвердить?"
  ]
};

const base = templateOf("artautomation")!.questions;

export const DEMO_QUESTIONS: SurveyQuestion[] = base
  .filter((q) => !q.personal && q.type !== "longtext" && q.type !== "consent")
  .map((q) => ({ ...q }));

export const DEMO_SURVEY = {
  title: "Пример: исследование рынка промышленной автоматики",
  purpose:
    "Производитель систем управления и контроля для заводов и ЖКХ (Центральная Россия) выяснял, какие проблемы с оборудованием мешают предприятиям, сколько они стоят и как их готовы решать. 23 ответа главных инженеров и руководителей, ноябрь 2026.",
  questions: DEMO_QUESTIONS,
  insights: DEMO_INSIGHTS,
  views: ANSWERS.length,
};

export const DEMO_RESPONSES: Resp[] = ANSWERS.map(([day, answers], i) => {
  const at = new Date(`${day}T12:00:00+03:00`);
  return {
    id: `demo${i}`,
    recipientId: null,
    answers,
    status: "completed",
    lastQuestion: null,
    contactStatus: "new",
    note: "",
    startedAt: at,
    completedAt: at,
  };
});
