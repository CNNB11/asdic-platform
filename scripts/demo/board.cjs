const { chromium } = require('playwright');
const T = {
  ru: { name: 'Зерно', tag: 'Свежесть по расписанию', dir: 'ltr', pal: ['Бренд · рекомендуем', 'Тренд 2027', 'Против конкурентов'], font: 'Шрифт', sample: 'Обжарка, которая не подводит', body: 'Свежий кофе к кофейне за 24 часа в любом сезоне.', pack: '250 г · обжарка 18.12', roles: ['Обжарка', 'Крафт', 'Сливки', 'Эспрессо'] },
  en: { name: 'Grain', tag: 'Freshness on schedule', dir: 'ltr', pal: ['Brand · recommended', 'Trend 2027', 'Against competitors'], font: 'Typeface', sample: 'The roaster that never lets you down', body: 'Fresh coffee at your café within 24 hours, any season.', pack: '250 g · roasted 18.12', roles: ['Roast', 'Kraft', 'Cream', 'Espresso'] },
  ar: { name: 'حبّة', tag: 'النضارة في موعدها', dir: 'rtl', pal: ['العلامة · نوصي بها', 'اتجاه 2027', 'مقابل المنافسين'], font: 'الخط', sample: 'محمصة لا تخذلك', body: 'قهوة طازجة إلى مقهاك خلال 24 ساعة في أي موسم.', pack: '250 غ · حُمّص 18.12', roles: ['تحميص', 'كرافت', 'كريمي', 'إسبريسو'] },
};
const PALS = [['#7A3E1D', '#C9A27E', '#F3E9D8', '#2A1A12'], ['#B5543A', '#E8C9A0', '#FAF4EA', '#3B2F2A'], ['#C2410C', '#F5E6D3', '#FFFFFF', '#1C1917']];
const bean = (c) => `<svg viewBox="0 0 100 100" width="100%" height="100%"><ellipse cx="50" cy="50" rx="30" ry="42" transform="rotate(28 50 50)" fill="${c}"/><path d="M38 14 C62 36 38 64 62 86" stroke="#F3E9D8" stroke-width="5" fill="none" transform="rotate(28 50 50)"/></svg>`;
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
  for (const [l, t] of Object.entries(T)) {
    const html = `<html dir="${t.dir}"><head><style>
@import url('https://fonts.googleapis.com/css2?family=Lora:wght@500&family=Golos+Text&family=IBM+Plex+Sans+Arabic&display=swap');
body{margin:0;width:1080px;height:1350px;background:#FBF6EC;font-family:'Golos Text','IBM Plex Sans Arabic',sans-serif;color:#2A1A12;display:grid;grid-template-rows:500px 1fr}
.hero{background:#7A3E1D;color:#F3E9D8;padding:64px;display:flex;flex-direction:column;justify-content:space-between}
.mk{width:150px;height:150px}.nm{font-family:Lora,'IBM Plex Sans Arabic',serif;font-size:124px;line-height:1}.tg{font-size:30px;opacity:.85}
.row{display:flex;gap:28px;align-items:flex-end}
.lo{padding:48px 64px;display:grid;grid-template-columns:1.15fr 1fr;gap:48px}
.cap{font:600 15px/1 'Golos Text','IBM Plex Sans Arabic';letter-spacing:.12em;text-transform:uppercase;color:#8A6A55;margin:0 0 14px}
[dir=rtl] .cap{letter-spacing:0}
.pal{margin-bottom:26px}.sw{display:flex;height:70px;border-radius:10px;overflow:hidden;border:1px solid #E4D8C6}.sw i{flex:1}
.ro{display:flex;font-size:14px;color:#8A6A55;margin-top:6px}.ro span{flex:1}
.fs{font-family:Lora,'IBM Plex Sans Arabic',serif;font-size:44px;line-height:1.15;margin:0 0 14px}.fb{font-size:22px;line-height:1.45;color:#5A4335}
.bag{margin-top:34px;height:440px;background:#C9A27E;border-radius:14px 14px 22px 22px;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;color:#2A1A12}
.bag:before{content:'';position:absolute;top:0;left:0;right:0;height:34px;background:#B48D69;border-radius:14px 14px 0 0}
.bag .m{width:88px;height:88px}.bag b{font-family:Lora,'IBM Plex Sans Arabic',serif;font-size:46px;font-weight:500}.bag small{font-size:17px}
</style></head><body>
<div class="hero"><div class="mk">${bean('#F3E9D8').replace('#F3E9D8" stroke','#7A3E1D" stroke')}</div><div class="row"><div><div class="nm">${t.name}</div><div class="tg">${t.tag}</div></div></div></div>
<div class="lo"><div>${PALS.map((c, i) => `<div class="pal"><p class="cap">${t.pal[i]}</p><div class="sw">${c.map((x) => `<i style="background:${x}"></i>`).join('')}</div>${i === 0 ? `<div class="ro">${t.roles.map((r) => `<span>${r}</span>`).join('')}</div>` : ''}</div>`).join('')}</div>
<div><p class="cap">${t.font} · Lora / Golos</p><p class="fs">${t.sample}</p><p class="fb">${t.body}</p>
<div class="bag"><div class="m">${bean('#7A3E1D')}</div><b>${t.name}</b><small>${t.pack}</small></div></div></div>
</body></html>`;
    await p.setContent(html, { waitUntil: 'networkidle' });
    await p.screenshot({ path: `/tmp/ob/board/${l}.png` });
  }
  await b.close();
})();
