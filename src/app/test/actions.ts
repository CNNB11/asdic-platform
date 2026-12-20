"use server";
import { redirect } from "next/navigation";
import { db, schema } from "@/db";
import { newId } from "@/lib/ids";
import { score, validAnswers } from "@/lib/readiness";
import { localePath } from "@/i18n/core";
import { getLang } from "@/i18n/server";

export type TestState = { error?: string } | undefined;

/** Сохраняет ответы теста и почту, затем открывает страницу результата */
export async function submitReadiness(_: TestState, fd: FormData): Promise<TestState> {
  // Ловушка для ботов: настоящий человек это поле не видит и не заполняет
  if (String(fd.get("website") ?? "")) return { error: "Не получилось отправить. Обновите страницу и попробуйте ещё раз." };
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { error: "Проверьте почту: похоже, в ней опечатка." };
  if (fd.get("consent_data") !== "on") return { error: "Чтобы показать результат, нужно согласие на обработку почты." };
  let parsed: unknown;
  try {
    parsed = JSON.parse(String(fd.get("answers") ?? ""));
  } catch {
    parsed = null;
  }
  const answers = validAnswers(parsed);
  if (!answers) return { error: "Ответьте на все вопросы теста." };
  const id = newId();
  await db.insert(schema.leads).values({
    id,
    email,
    source: "test",
    answers,
    result: score(answers),
    consentData: true,
    consentNews: fd.get("consent_news") === "on",
  });
  // Результат открывается на том же языке, на котором человек проходил тест
  redirect(localePath(await getLang(), `/test/r/${id}`));
}
