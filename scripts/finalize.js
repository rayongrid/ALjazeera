#!/usr/bin/env node
/**
 * مرحلة ما قبل النشر (GitHub Pages / Cloudflare) — تُشغَّل بعد البناء مباشرة: npm run build:prod
 *  1) دعم المسار الفرعي (ALJ_BASE_PATH مثل /ALjazeera) لأن موقع GitHub Pages الخاص بمستودع يقع في مسار فرعي.
 *  2) ترقيم الملفات الثابتة بنسخة البيانات (?v=…) حتى لا يعرض المتصفح ملفًا قديمًا أبدًا.
 *  3) إيقاف الموقع فعليًا عند تفعيل «الموقع تحت الصيانة»: تُستبدل كل الصفحات بصفحة صيانة، وتُحذف بيانات المنتجات وصورها من النشر.
 *  4) (اختياري ALJ_CLEAN=1) حذف الملفات غير العامة من ناتج النشر.
 * ملاحظة: هذا السكربت يعدّل ملفات البناء، فلا تشغّله على نسختك المحلية للتعديل (المعاينة المحلية لا تحتاجه).
 */
const { fs, path, ROOT, readJson } = require("./lib/common");

let BASE = String(process.env.ALJ_BASE_PATH || "").trim();
if (BASE === "none" || BASE === "/") BASE = "";
if (BASE && !BASE.startsWith("/")) BASE = "/" + BASE;
BASE = BASE.replace(/\/+$/, "");

const cfg = readJson(path.join(ROOT, "data", "config.json"), {});
const status = readJson(path.join(ROOT, "data", "status.json"), { rev: "0" });
const REV = String(status.rev || "0").slice(0, 12);
const DOWN = !!(cfg.maintenance && cfg.maintenance.siteDown === true);
const SKIP_DIRS = new Set(["node_modules", ".git", ".github", "scripts", "tests", "supabase", "studio-data"]);

function walk(dir, out) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f), st = fs.statSync(p);
    if (st.isDirectory()) { if (!SKIP_DIRS.has(f)) walk(p, out); } else out.push(p);
  }
  return out;
}
const write = (p, t) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, t, "utf8"); };

/* ---------- صفحة الصيانة (مستقلة تمامًا، وتعود تلقائيًا للموقع عند إعادة التشغيل) ---------- */
function maintenancePage() {
  const name = cfg.siteName || "ALjazeera";
  const msg = (cfg.maintenance && cfg.maintenance.siteMessage) || "نعمل حاليًا على تحديث الموقع، ونعود إليكم قريبًا بإذن الله.";
  const wa = String(cfg.whatsapp || "").replace(/\D/g, "");
  const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  return `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex"><meta name="theme-color" content="#0F2A4A"><title>${esc(name)} | الموقع تحت الصيانة</title>
<style>
*{box-sizing:border-box}html,body{height:100%;margin:0}
body{display:grid;place-items:center;padding:20px;font-family:Tajawal,Cairo,"Segoe UI",Tahoma,sans-serif;color:#EAF1FB;background:radial-gradient(circle at 20% 15%,#1b4a86 0,#0F2A4A 55%,#081a30 100%)}
.box{max-width:520px;width:100%;text-align:center;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.14);border-radius:26px 26px 26px 8px;padding:36px 26px;backdrop-filter:blur(6px);animation:rise .9s cubic-bezier(.2,.8,.2,1) both}
.ic{width:84px;height:84px;margin:0 auto 18px;border-radius:24px 24px 24px 8px;background:#F28C38;color:#0F2A4A;display:grid;place-items:center;font-size:42px;animation:spin 6s ease-in-out infinite}
h1{margin:0 0 10px;font-size:26px}p{margin:0 0 22px;line-height:1.9;color:#C9D8EE}
a.b{display:inline-flex;align-items:center;gap:8px;background:#25D366;color:#06210f;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:99px;animation:pulse 2.4s ease-in-out infinite}
.dots{display:flex;gap:7px;justify-content:center;margin-top:24px}.dots i{width:9px;height:9px;border-radius:50%;background:#F28C38;animation:bl 1.2s infinite ease-in-out}.dots i:nth-child(2){animation-delay:.2s}.dots i:nth-child(3){animation-delay:.4s}
@keyframes rise{from{opacity:0;transform:translateY(24px) scale(.97)}to{opacity:1;transform:none}}
@keyframes spin{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}
@keyframes pulse{0%,100%{box-shadow:0 0 0 0 rgba(37,211,102,.5)}50%{box-shadow:0 0 0 12px rgba(37,211,102,0)}}
@keyframes bl{0%,80%,100%{transform:scale(.5);opacity:.4}40%{transform:scale(1);opacity:1}}
</style></head><body>
<div class="box"><div class="ic">🛠</div><h1>الموقع تحت الصيانة</h1><p>${esc(msg)}</p>
${wa ? `<a class="b" href="https://wa.me/${wa}" target="_blank" rel="noopener">تواصل معنا عبر واتساب</a>` : ""}
<div class="dots"><i></i><i></i><i></i></div></div>
<script>
// عند إعادة تشغيل الموقع من لوحة الإدارة يعود الزائر إليه تلقائيًا دون تدخل منه
(function(){var B=${JSON.stringify(BASE)};function c(){fetch(B+"/data/status.json?_="+Date.now(),{cache:"no-store"}).then(function(r){return r.json()}).then(function(s){if(s&&s.down===false)location.reload()}).catch(function(){})}setInterval(c,30000);document.addEventListener("visibilitychange",function(){if(!document.hidden)c()})})();
</script></body></html>
`;
}

const files = walk(ROOT, []);
const htmls = files.filter((f) => f.endsWith(".html"));

if (DOWN) {
  const page = maintenancePage();
  for (const f of htmls) write(f, page);
  write(path.join(ROOT, "index.html"), page);
  write(path.join(ROOT, "404.html"), page);
  // الإيقاف حقيقي: تُحذف كل صفحات المتجر وبيانات المنتجات وصورها من ناتج النشر
  for (const d of ["product", "store", "service", "about", "terms", "cart", "favorites", "orders", "products", "themes"]) fs.rmSync(path.join(ROOT, d), { recursive: true, force: true });
  write(path.join(ROOT, "data", "products.json"), JSON.stringify({ rev: REV, generatedAt: new Date().toISOString(), categories: [], products: [] }));
  for (const f of ["layout.json", "env.json", "env.example.json"]) fs.rmSync(path.join(ROOT, "data", f), { force: true });
  write(path.join(ROOT, "data", "notifications.json"), JSON.stringify({ enabled: false, items: [] }));
  fs.rmSync(path.join(ROOT, "sitemap.xml"), { force: true });
  write(path.join(ROOT, "robots.txt"), "User-agent: *\nDisallow: /\n");
  console.log("⛔ الموقع في وضع الصيانة: استُبدلت كل الصفحات وحُذفت بيانات المنتجات من ناتج النشر.");
} else {
  const inject = `<script>window.ALJ_BASE=${JSON.stringify(BASE)};window.ALJ_REV0=${JSON.stringify(REV)};</script>`;
  for (const f of htmls) {
    let t = fs.readFileSync(f, "utf8");
    if (BASE) t = t.replace(/(\s(?:href|src|action|content|poster)=")\/(?!\/)/g, "$1" + BASE + "/");
    t = t.replace(/(\/assets\/(?:js|css)\/[\w.-]+\.(?:js|css))\?v=[\w.-]+/g, "$1?v=" + REV);
    t = t.replace(/<head>/, "<head>\n" + inject);
    write(f, t);
  }
  console.log(`✔ ${htmls.length} صفحة${BASE ? " — المسار الفرعي: " + BASE : " — مسار جذري"} — نسخة الملفات: ${REV}`);
}

// Service Worker: نسخة جديدة لكل بناء
const swp = path.join(ROOT, "sw.js");
if (fs.existsSync(swp)) write(swp, fs.readFileSync(swp, "utf8").replace(/__REV__|alj-[0-9a-f]{12}/, (m) => (m === "__REV__" ? REV : "alj-" + REV)));

if (process.env.ALJ_CLEAN === "1") {
  for (const f of ["scripts", "tests", "supabase", ".github", ".telegram", "package.json", "package-lock.json", "README.md", "ENV_SETUP.md", "CHANGELOG.md", "DEPLOY_VARIABLES.md", "deploy-variables.example.json", "data/env.example.json"]) fs.rmSync(path.join(ROOT, f), { recursive: true, force: true });
  console.log("✔ حُذفت الملفات غير العامة من ناتج النشر");
}
