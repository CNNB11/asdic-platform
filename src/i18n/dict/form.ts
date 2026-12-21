import type { Dict } from "../core";

/** Форма записи: служебные пометки у полей, связи, подпись и сохранение. Уходит в браузер, поэтому маленький. */
export const FORM: Dict = {
  "Не выбрано": { en: "Not selected", ar: "غير محدد" },
  Да: { en: "Yes", ar: "نعم" },
  обязательное: { en: "required", ar: "إلزامي" },
  "нужен источник": { en: "needs a source", ar: "يحتاج إلى مصدر" },
  "На какие записи опирается решение": { en: "Records this decision rests on", ar: "السجلات التي يستند إليها القرار" },
  "На какие записи опирается запись": { en: "Records this record rests on", ar: "السجلات التي يستند إليها هذا السجل" },
  "выбрано {n}": { en: "{n} selected", ar: "المحدد: {n}" },
  "Связи видны в записи и в документе: по ним понятно, из каких фактов анализа вырос вывод.": {
    en: "Links are shown in the record and in the document: they make it clear which facts from the analysis the conclusion grew from.",
    ar: "تظهر الروابط في السجل وفي المستند: منها يتضح من أي حقائق التحليل خرج الاستنتاج.",
  },
  Подпись: { en: "Signature", ar: "التوقيع" },
  "Решение принимает и отвечает за него человек по имени. Причину выбора запишите в поле «Обоснование»: к ней вернутся на этапе «Контроль».": {
    en: "The decision is made by a named person who answers for it. Write the reason for the choice in the “Rationale” field: it will be revisited at the Control stage.",
    ar: "القرار يتخذه شخص باسمه ويتحمّل مسؤوليته. اكتب سبب الاختيار في حقل «المبرّر»: سيُرجَع إليه في مرحلة «المتابعة».",
  },
  "Подтвердил второй человек, необязательно": { en: "Confirmed by a second person, optional", ar: "أكّده شخص ثانٍ، اختياري" },
  "Имя и роль, например заказчик": { en: "Name and role, for example the client", ar: "الاسم والدور، مثلاً العميل" },
  "Подписываю…": { en: "Signing…", ar: "جارٍ التوقيع…" },
  "Подписать решение": { en: "Sign the decision", ar: "توقيع القرار" },
  Отмена: { en: "Cancel", ar: "إلغاء" },
  Сохранение: { en: "Saving", ar: "الحفظ" },
  "Сохраняя запись, вы подтверждаете, что проверили её содержание. Сохраняет: {name}.": {
    en: "By saving the record you confirm that you have checked its content. Saved by: {name}.",
    ar: "بحفظ السجل تؤكّد أنك راجعت محتواه. يحفظه: {name}.",
  },
  Сохранить: { en: "Save", ar: "حفظ" },
};
