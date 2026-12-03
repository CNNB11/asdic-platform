import type { PlanProfile } from "@/db/schema";

/** Поля профиля компании. required — без них ИИ не делает черновики, а просит заполнить. */
export const PROFILE_FIELDS: { key: "company" | "pointA" | "pointB" | keyof PlanProfile; label: string; help: string; required?: boolean; rows?: number }[] = [
  { key: "company", label: "Компания и чем занимается", help: "Название и суть бизнеса одной-двумя фразами.", required: true, rows: 2 },
  { key: "offer", label: "Что продаём и кому", help: "Главные продукты или услуги и кто их покупает.", required: true, rows: 2 },
  { key: "countries", label: "Страны и регионы", help: "Где продаёте сейчас и куда собираетесь. От этого зависят рынок, законы и культура.", required: true, rows: 1 },
  { key: "pointA", label: "Точка A: где бизнес сейчас", help: "Выручка, клиенты, команда, что работает и что нет. Честно и с цифрами, если они есть.", required: true, rows: 3 },
  { key: "pointB", label: "Точка B: куда хотим прийти", help: "Что должно измениться и к какому сроку.", required: true, rows: 3 },
  { key: "mission", label: "Миссия", help: "Зачем компания существует для клиента. Можно пропустить.", rows: 2 },
  { key: "goals", label: "Цели на 1–3 года", help: "Лучше с цифрами: выручка, доля, число клиентов, новые страны.", rows: 2 },
  { key: "size", label: "Размер сейчас", help: "Примерно: выручка в год, число клиентов, людей в команде.", rows: 1 },
  { key: "website", label: "Сайт и соцсети", help: "Ссылки, по которым видно компанию.", rows: 1 },
  { key: "notes", label: "Что ещё важно знать", help: "История, ограничения, чего точно не делаем.", rows: 2 },
];

type PlanLike = { company: string; pointA: string; pointB: string; profile?: PlanProfile | null };

export function profileValue(plan: PlanLike, key: (typeof PROFILE_FIELDS)[number]["key"]): string {
  if (key === "company" || key === "pointA" || key === "pointB") return plan[key] ?? "";
  return plan.profile?.[key] ?? "";
}

/** Обязательные поля профиля, которые не заполнены (или заполнены отпиской короче 3 символов) */
export function profileGaps(plan: PlanLike) {
  return PROFILE_FIELDS.filter((f) => f.required && profileValue(plan, f.key).trim().length < 3);
}
