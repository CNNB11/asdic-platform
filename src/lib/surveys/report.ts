import "server-only";
import type { SurveyInsights, SurveyQuestion } from "@/db/schema";
import { funnel, questionStat, type Recip, type Resp } from "./stats";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) : 0);

interface ReportSurvey {
  title: string;
  client: string;
  purpose: string;
  audience: string;
  questions: SurveyQuestion[];
  insights: SurveyInsights | null;
  views: number;
}

/**
 * Кабинет анкеты одним документом для PDF и HTML: воронка, выводы, график на каждый вопрос, темы текстовых ответов.
 * Без личных данных участников: документ можно отдавать заказчику.
 */
export function reportHtml(s: ReportSurvey, rs: Resp[], recips: Recip[], fontCss = "", brandNote = "Подготовлено по методике ASDIC™") {
  const done = rs.filter((r) => r.status === "completed");
  const f = funnel(s.views, recips, rs);
  const date = new Date().toLocaleDateString("ru-RU", { day: "2-digit", month: "long", year: "numeric" });
  const qs = s.questions.filter((q) => q.type !== "info" && q.type !== "consent" && !q.personal);
  const blocks = qs
    .map((q) => {
      const st = questionStat(q, s.questions, [{ key: "all", label: "Все", rs: done }]);
      if (!st.answered) return "";
      let body = "";
      if (st.bars.length) {
        const max = Math.max(1, ...st.bars.map((b) => b.values[0]));
        body = `<table class="bars">${st.bars
          .map(
            (b) =>
              `<tr${pct(b.values[0], st.base[0]) < 10 ? ' class="rare"' : ""}><td class="l">${esc(b.label)}</td><td class="b"><span style="width:${(b.values[0] / max) * 100}%"></span></td><td class="v">${pct(b.values[0], st.base[0])}%</td><td class="n">${b.values[0]}</td></tr>`,
          )
          .join("")}</table>`;
        if (st.numbers) body += `<p class="cap">Среднее ${st.numbers.mean.toFixed(1)} · медиана ${st.numbers.median} · от ${st.numbers.min} до ${st.numbers.max}</p>`;
      }
      const themes = s.insights?.themes[q.id];
      if (themes?.length) {
        body += `<ul class="themes">${themes.map((t) => `<li><b>${esc(t.theme)}</b> <span class="cap">${t.count}</span>${t.quotes.map((x) => `<div class="q">«${esc(x)}»</div>`).join("")}</li>`).join("")}</ul>`;
      } else if (st.texts?.length) {
        body += `<ul class="themes">${st.texts.slice(0, 6).map((t) => `<li><div class="q">«${esc(t.slice(0, 300))}»</div></li>`).join("")}</ul>`;
      }
      return `<section class="qb"><div class="cap">${esc(q.block ?? "")}</div><h3>${esc(q.text)}</h3><div class="cap">Ответили ${st.answered}${q.type === "multi" ? " · можно было выбрать несколько" : ""}</div>${body}</section>`;
    })
    .join("");
  const findings = s.insights?.findings.length
    ? `<section><h2>${s.insights.accepted ? `Главные выводы <span class="cap">проверил(а) ${esc(s.insights.accepted.by)}</span>` : `Главные выводы <span class="cap">подготовлены ИИ</span>`}</h2>${s.insights.warning ? `<p class="warn">${esc(s.insights.warning)}</p>` : ""}<ol class="findings">${s.insights.findings.map((x) => `<li><b>${esc(x.title)}</b><div>${esc(x.detail)}</div><div class="cap">на ${x.basedOn} ответах</div></li>`).join("")}</ol></section>`
    : "";
  const kpi = (v: string, l: string) => `<div class="kpi"><div class="kv">${v}</div><div class="cap">${l}</div></div>`;
  return `<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(s.title)}</title>
<style>
${fontCss}
@page{size:A4;margin:22mm 18mm 18mm}
@page:first{margin:0}
*{box-sizing:border-box}
body{font-family:SG,"Helvetica Neue",Arial,sans-serif;color:#0b0b0c;margin:0;font-size:12.5px;line-height:1.5;background:#f6f5f2;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cover{height:297mm;padding:40mm 22mm;display:flex;flex-direction:column;justify-content:space-between;background:#0a0a0b;color:#ededef;page-break-after:always}
.cover h1{font-size:38px;line-height:1.1;letter-spacing:-.03em;font-weight:400;margin:10px 0 18px}
.cover .cap{color:#9a9aa3}
.wrap{max-width:820px;margin:0 auto;padding:0 4px}
@media screen{.wrap{padding:32px 16px}.cover{height:auto;min-height:60vh}}
@media print{body{background:#fff}.kpi{background:#f6f5f2}}
h2{font-size:22px;letter-spacing:-.02em;font-weight:400;margin:30px 0 10px}
h2 .cap{margin-left:8px}
h3{font-size:15px;font-weight:400;margin:2px 0}
.cap{font-family:JBM,ui-monospace,monospace;font-size:9.5px;color:#6e6e76;letter-spacing:.06em;text-transform:uppercase}
.kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin:14px 0}
.kpi{border:1px solid #dedcd7;border-radius:10px;padding:10px 12px;background:#fff}
.kv{font-size:24px;letter-spacing:-.02em}
.qb{break-inside:avoid;border-top:1px solid #dedcd7;padding:14px 0}
table.bars{width:100%;border-collapse:collapse;margin-top:8px}
.bars td{padding:3px 0;vertical-align:middle}
.bars .l{width:44%;padding-right:10px}
.bars .b span{display:block;height:10px;background:#0b0b0c;border-radius:0 4px 4px 0;min-width:2px}
.bars .rare .b span{background:#a8a6a0}
.bars .rare .l{color:#4b4b52}
.bars .v{width:44px;text-align:right}
.bars .n{width:34px;text-align:right;color:#6e6e76}
.themes{padding-left:16px;margin:8px 0}
.themes li{margin:6px 0}
.themes b,.findings b{font-weight:400;font-size:13.5px}
.q{color:#4b4b52}
.findings{padding-left:20px}
.findings li{margin:10px 0}
.findings li>div{color:#4b4b52}
.warn{border:1px solid #c2c0ba;background:#fff;padding:8px 12px;border-radius:8px}
</style></head><body>
<div class="cover"><div><div class="cap">Результаты опроса</div><h1>${esc(s.title)}</h1><div>${esc(s.client)}</div></div>
<div><div class="cap">Цель</div><div>${esc(s.purpose)}</div><br><div class="cap">Кого спрашивали</div><div>${esc(s.audience)}</div><br><div class="cap">${date} · ${done.length} законченных анкет · ${esc(brandNote)}</div></div></div>
<div class="wrap">
<h2>Как шёл опрос</h2>
<div class="kpis">${f.sent ? kpi(String(f.sent), "отправлено") + kpi(`${pct(f.opened, f.sent)}%`, "открыли письмо") : kpi(String(f.views), "открыли ссылку")}${kpi(String(f.started), "начали")}${kpi(String(f.completed), `закончили${f.started ? ` (${pct(f.completed, f.started)}%)` : ""}`)}${f.medianSec ? kpi(`${Math.max(1, Math.round(f.medianSec / 60))} мин`, "медиана времени") : ""}</div>
${findings}
<h2>Ответы по вопросам</h2>
${blocks || "<p>Законченных анкет пока нет.</p>"}
<p class="cap" style="margin-top:28px">Отдельные ответы и личные данные участников в отчёт не включены. ${esc(brandNote)}.</p>
</div></body></html>`;
}
