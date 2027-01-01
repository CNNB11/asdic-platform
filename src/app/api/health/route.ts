export const dynamic = "force-dynamic";

// Проверка для хостинга: приложение отвечает. Базу здесь не трогаем:
// Render зовёт эту проверку постоянно, и запрос к базе не давал бы Neon засыпать (бесплатные часы бы кончались).
export async function GET() {
  return Response.json({ ok: true });
}
