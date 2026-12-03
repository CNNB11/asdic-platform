// Методика описывается как данные. Движок платформы не знает ничего про конкретную методику.

export type DecisionMode = "red" | "yellow" | "green";

export type FieldType = "text" | "longtext" | "enum" | "bool" | "number" | "date";

export interface FieldDef {
  key: string;
  label: string;
  help?: string;
  placeholder?: string;
  type: FieldType;
  options?: { value: string; label: string }[];
  required?: boolean;
  /** Нужно ли подтверждать поле источником */
  evidence?: "none" | "recommended";
  /** Только одна запись в уровне может иметь true (например, «основной сегмент») */
  uniqueTrue?: boolean;
  /** Платформа считает поле сама при сохранении: в форме его не показываем, только в записи */
  computed?: boolean;
}

export interface Requirement {
  /** Сколько записей нужно минимум */
  min: number;
  /** Необязательный фильтр по значению поля, например {field: "kind", equals: "strength"} */
  where?: { field: string; equals: string };
  label: string;
}

export interface ManualVariant {
  label: string;
  preset: Record<string, string>;
}

export interface Section {
  key: string;
  title: string;
  description: string;
  /** Цвет светофора: кто решает на этом уровне */
  mode: DecisionMode;
  itemLabel: string;
  itemLabelPlural: string;
  fields: FieldDef[];
  /** Поле, которое служит названием записи */
  titleField: string;
  requirements: Requirement[];
  manualVariants?: ManualVariant[];
  /** Сколько записей ИИ предлагает за раз (для жёлтых и зелёных уровней) */
  draftLimit: number;
  /** Критерии качества для критики ИИ */
  rubric: string[];
  /** Особая задача для ИИ на этом уровне вместо стандартного черновика */
  ai?: {
    /** Текст задачи для ИИ (заменяет стандартную формулировку черновика) */
    task?: string;
    /** Подпись кнопки запуска, например «Подобрать каналы» */
    cta?: string;
    /** Пояснение на странице запуска */
    intro?: string;
    /** Опираться только на утверждённые и подписанные записи плана */
    approvedOnly?: boolean;
  };
  /** deep — уровень есть только в глубокой стратегии */
  depth?: "deep";
  /** Записи уровня можно превращать в изображения (визуальные концепции) */
  visuals?: boolean;
}

export interface Stage {
  key: string;
  num: string;
  title: string;
  titleRu: string;
  frame: string;
  question: string;
  description: string;
  aiRole: string;
  humanRole: string;
  errorCost?: string;
  /** Перед закрытием этапа нужна свежая проверка фактов и противоречий, а красные вопросы подписывает человек */
  factCheck?: boolean;
  sections: Section[];
}

export interface Method {
  key: string;
  name: string;
  version: string;
  author: string;
  stages: Stage[];
}
