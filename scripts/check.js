#!/usr/bin/env node
// فحص سلامة المشروع قبل النشر: بيانات المنتجات، الصور، الإعدادات، والصفحات المولّدة.
// أي خطأ (✖) يوقف البناء برمز خروج 1، أما التحذيرات (⚠) فتُعرض فقط.
const { fs, path, ROOT, readJson, listDirs, IMG_EXT, numPrice } = require("./lib/common");
let errors = 0, warns = 0;
const err = (m) => { errors++; console.error("✖ " + m); };
const warn = (m) => { warns++; console.warn("⚠ " + m); };

const cfg = readJson(path.join(ROOT, "data", "config.json"), null);
if (!cfg) err("data/config.json غير موجود أو JSON غير صالح");
else {
  if (!/^\d{8,15}$/.test(String(cfg.whatsapp || ""))) err("يجب أن يتكوّن config.whatsapp من أرقام فقط مع رمز الدولة (مثال 201060200718)");
  if (!cfg.siteUrl || /example/.test(cfg.siteUrl)) warn("config.siteUrl ما زال قيمة افتراضية — حدّثه برابط موقعك الحقيقي لتعمل خريطة الموقع والمعاينة");
  const h = cfg.hours || {};
  if ((h.open || h.close) && !(/^\d{1,2}:\d{2}$/.test(h.open) && /^\d{1,2}:\d{2}$/.test(h.close))) err("يجب أن تكون config.hours.open/close بصيغة HH:MM");
  (cfg.coupons || []).forEach((c, i) => {
    if (!c.code) err(`كوبون رقم ${i + 1} بدون code`);
    if (!["percent", "fixed"].includes(c.type)) err(`كوبون ${c.code}: يجب أن يكون type إما percent أو fixed`);
    if (!(+c.value > 0)) err(`كوبون ${c.code}: يجب أن تكون value رقمًا أكبر من صفر`);
  });
}


// الصلاحيات وأقسام الرئيسية والإشعارات (اختيارية)
if (cfg) {
  const PK = ["browse", "prices", "cart", "checkout", "search", "compare", "favorites", "service", "orders", "share", "delivery", "pickup"];
  Object.keys(cfg.permissions || {}).forEach((k) => { if (!PK.includes(k)) warn(`permissions.${k}: صلاحية غير معروفة`); else if (typeof cfg.permissions[k] !== "boolean") err(`permissions.${k} يجب أن تكون true أو false`); });
  const ST = ["rec", "best", "new", "feat", "off", "badge", "category", "ids", "latest", "all", "random"];
  ((cfg.home || {}).sections || []).forEach((s, i) => {
    if (!s.id || !/^[\w-]+$/.test(s.id)) err(`home.sections[${i}]: المعرّف id مطلوب (حروف إنجليزية/أرقام/-)`);
    if (!ST.includes(s.type)) err(`home.sections[${i}]: النوع ${s.type} غير معروف`);
    if (s.type === "random" && ((s.categories || []).length + (s.badges || []).length === 0)) warn(`home.sections[${i}]: صف عشوائي بلا تصنيفات أو شارات سيعرض كل المنتجات`);
    if ((s.type === "badge" || s.type === "category") && !s.value) err(`home.sections[${i}]: يلزم تحديد value`);
  });
}
const nf = path.join(ROOT, "data", "notifications.json");
if (fs.existsSync(nf)) { try { const n = readJson(nf); (n.items || []).forEach((x, i) => { if (!x.id || !x.title) err(`notifications.items[${i}]: id و title مطلوبان`); }); } catch (e) { err("data/notifications.json: JSON غير صالح — " + e.message); } }

// data/layout.json (المحرر المرئي) — اختياري
const lj = path.join(ROOT, "data", "layout.json");
if (fs.existsSync(lj)) {
  let L = null; try { L = readJson(lj); } catch (e) { err("data/layout.json: JSON غلط — " + e.message); }
  if (L) {
    const T = ["button", "banner", "heading", "text", "image", "spacer"], ids = new Set();
    for (const dv of Object.keys(L.devices || {})) {
      if (!["phone", "tablet", "desktop"].includes(dv)) err(`layout.json: جهاز غير معروف ${dv}`);
      const d = L.devices[dv] || {};
      (d.rules || []).forEach((r, i) => { if (!r.k && !r.s) err(`layout.json ${dv}.rules[${i}] بدون k أو s`); });
      (d.blocks || []).forEach((b, i) => {
        if (!T.includes(b.t)) err(`layout.json ${dv}.blocks[${i}]: نوع غير معروف ${b.t}`);
        if (!b.id || ids.has(dv + b.id)) err(`layout.json ${dv}.blocks[${i}]: id ناقص أو مكرر`); ids.add(dv + b.id);
        if (!b.a || !b.a.k) err(`layout.json ${dv}.blocks[${i}]: anchor ناقص`);
        if (b.t === "image" && b.src && !fs.existsSync(path.join(ROOT, b.src.replace(/^\//, "")))) warn(`layout.json ${dv}: الصورة ${b.src} غير موجودة`);
      });
    }
  }
}

// خريطة الموقع: روابط مطلقة وتغطي كل منتج وتصنيف
const smf = path.join(ROOT, "sitemap.xml");
if (fs.existsSync(smf) && fs.existsSync(path.join(ROOT, "data", "products.json"))) {
  const xml = fs.readFileSync(smf, "utf8"), locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]), P = readJson(path.join(ROOT, "data", "products.json"));
  if (locs.some((l) => !/^https?:\/\//.test(l))) err("sitemap.xml يحوي روابط غير مطلقة");
  if (new Set(locs).size !== locs.length) err("sitemap.xml فيه روابط مكررة");
  const miss = P.products.filter((p) => !locs.some((l) => l.endsWith("/product/" + p.id.split("/").map(encodeURIComponent).join("/") + "/")));
  if (miss.length) err(`sitemap.xml ناقص ${miss.length} منتج (مثلًا ${miss[0].id}) — شغّل npm run build`);
} else if (!fs.existsSync(smf)) warn("لا يوجد sitemap.xml — حدّد siteUrl حقيقيًا في data/config.json أو المتغير SITE_URL");

const dir = path.join(ROOT, "products");
const ids = new Set(), slugs = new Set();
let n = 0;
for (const cat of listDirs(dir)) {
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(cat)) err(`اسم تصنيف غير صالح للرابط: ${cat}`);
  const cj = path.join(dir, cat, "category.json");
  if (!fs.existsSync(cj)) err(`${cat}: مجلد تصنيف بلا category.json — أضف category.json أو احذف المجلد (البناء يتخطاه ولا يظهر في المتجر)`);
  else { try { const c = readJson(cj); if (!c.name) err(`${cat}/category.json دون name`); if (c.color && !/^#[0-9a-f]{6}$/i.test(c.color)) warn(`${cat}: color ليس بصيغة HEX`); } catch (e) { err(`${cat}/category.json: ${e.message}`); } }
  for (const slug of listDirs(path.join(dir, cat))) {
    const p = path.join(dir, cat, slug), dj = path.join(p, "data.json"), id = cat + "/" + slug;
    if (!/^[a-z0-9][a-z0-9_-]*$/i.test(slug)) err(`${id}: اسم المنتج غير صالح للرابط (حروف إنجليزي/أرقام/-/_ فقط)`);
    if (!fs.existsSync(dj)) { err(`${id}: لا يوجد data.json`); continue; }
    let d; try { d = readJson(dj); } catch (e) { err(`${id}: data.json غلط — ${e.message}`); continue; }
    n++; ids.add(id);
    if (!d.name) err(`${id}: name ناقص`);
    if (d.price != null && d.price !== "" && !(numPrice(d.price) >= 0)) err(`${id}: price ليس رقمًا (المقبول: 8200 أو "8,200" أو "8200 ج.م")`);
    if (d.oldPrice && d.price && numPrice(d.oldPrice) != null && numPrice(d.price) != null && numPrice(d.oldPrice) <= numPrice(d.price)) warn(`${id}: oldPrice ليس أكبر من price (لن يظهر خصم)`);
    if (d.price == null && !(d.priceMode || []).some((m) => m === "text" || m === "whatsapp")) warn(`${id}: لا يوجد سعر — سيظهر «استفسر عن السعر»`);
    if ((d.priceMode || []).includes("text") && !d.priceText) warn(`${id}: priceMode يحوي text لكن priceText فارغ`);
    const imgs = fs.readdirSync(p).filter((f) => IMG_EXT.includes(path.extname(f).toLowerCase()));
    if (!imgs.length) { /* مسموح: تظهر أيقونة التصنيف */ }
    imgs.forEach((f) => { if (fs.statSync(path.join(p, f)).size > 1.5 * 1024 * 1024) warn(`${id}/${f}: الصورة أكبر من 1.5MB — استخدم npm run webp`); });
  }
}
if (!n) err("لا توجد أي منتجات");

const pj = path.join(ROOT, "data", "products.json");
if (!fs.existsSync(pj)) err("data/products.json غير موجود — شغّل npm run build");
else {
  const d = readJson(pj);
  if (d.products.length !== n) warn(`products.json يحوي ${d.products.length} منتجًا بينما مجلد products يحوي ${n} (مخفي؟ أو يحتاج إعادة بناء)`);
  d.products.forEach((p) => { if (!fs.existsSync(path.join(ROOT, "product", p.id, "index.html"))) err(`صفحة المنتج ناقصة: product/${p.id}/ — شغّل npm run build`); });
  d.categories.forEach((c) => { if (!fs.existsSync(path.join(ROOT, "store", c.slug, "index.html"))) err(`صفحة التصنيف ناقصة: store/${c.slug}/`); });
}
// الفهرس الخفيف + حمولات التصنيفات (تقسيم data/products.json)
const idxFile = path.join(ROOT, "data", "index.json");
if (!fs.existsSync(idxFile)) err("data/index.json غير موجود — شغّل npm run build");
else if (fs.existsSync(pj)) {
  const idx = readJson(idxFile), full = readJson(pj);
  if (!Array.isArray(idx.products) || idx.products.length !== full.products.length) err(`data/index.json يحوي ${(idx.products || []).length} منتجًا بدل ${full.products.length}`);
  if (!Array.isArray(idx.categories) || idx.categories.length !== full.categories.length) err("data/index.json: عدد التصنيفات لا يطابق data/products.json");
  if (idx.rev !== full.rev) err("data/index.json وdata/products.json بنسختين مختلفتين — أعد البناء");
  full.categories.forEach((c) => {
    const cf = path.join(ROOT, "data", "cat", c.slug + ".json");
    if (!fs.existsSync(cf)) return err(`حمولة التصنيف ناقصة: data/cat/${c.slug}.json`);
    const pl = readJson(cf);
    if (!Array.isArray(pl.products) || pl.products.length !== c.products.length) err(`data/cat/${c.slug}.json: ${(pl.products || []).length} منتجًا بدل ${c.products.length}`);
    (pl.products || []).forEach((p) => { if (!Array.isArray(p.images) || !p.specs) err(`data/cat/${c.slug}.json: تفاصيل ناقصة للمنتج ${p.id}`); });
  });
}
if (!fs.existsSync(path.join(ROOT, "offline", "index.html"))) err("offline/index.html غير موجود — صفحة «لا يوجد اتصال» لن تعمل (شغّل npm run build)");

// كل صفحة مخدومة: عنوان h1 واحد، ووصف حقيقي لا يساوي العنوان، وعنوان بطول معقول
const H1_CHECK = [path.join(ROOT, "index.html"), path.join(ROOT, "404.html")]
  .concat(["store", "service", "about", "terms", "cart", "favorites", "orders"].map((d) => path.join(ROOT, d, "index.html")));
if (fs.existsSync(path.join(ROOT, "store"))) listDirs(path.join(ROOT, "store")).forEach((d) => H1_CHECK.push(path.join(ROOT, "store", d, "index.html")));
if (fs.existsSync(path.join(ROOT, "product"))) listDirs(path.join(ROOT, "product")).forEach((c) => listDirs(path.join(ROOT, "product", c)).forEach((s) => H1_CHECK.push(path.join(ROOT, "product", c, s, "index.html"))));
let h1Bad = 0, descBad = 0, titleBad = 0;
H1_CHECK.forEach((f) => {
  if (!fs.existsSync(f)) return;
  const html = fs.readFileSync(f, "utf8");
  const h1 = (html.match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1 && h1Bad++ < 3) err(`${path.relative(ROOT, f)}: عدد عناوين h1 = ${h1} (المطلوب 1)`);
  const tm = /<title>([\s\S]*?)<\/title>/.exec(html), dm = /<meta name="description" content="([^"]*)"/.exec(html);
  if (!dm || !dm[1].trim()) { if (descBad++ < 3) err(`${path.relative(ROOT, f)}: لا يوجد meta description`); }
  else if (tm && dm[1].trim() === tm[1].trim()) { if (descBad++ < 3) err(`${path.relative(ROOT, f)}: الوصف مساوي للعنوان`); }
  if (tm && tm[1].length > 75) { if (titleBad++ < 3) err(`${path.relative(ROOT, f)}: العنوان ${tm[1].length} حرفًا (الحد 75)`); }
});

["index.html", "404.html", "robots.txt", "manifest.json", "sw.js", "assets/css/style.css", "assets/js/app.js", "assets/js/cart.js", "assets/js/extras.js", "assets/js/layout.js", "assets/js/config.js", "assets/js/search.js", "assets/js/live.js", "data/status.json", "offline.html"].forEach((f) => { if (!fs.existsSync(path.join(ROOT, f))) err("ملف ناقص: " + f); });

console.log(errors ? `\n✖ فشل الفحص: ${errors} خطأ، ${warns} تحذير` : `\n✔ الفحص تمام — ${n} منتج، ${H1_CHECK.length} صفحة بعنوان h1 واحد ووصف مستقل${warns ? "، " + warns + " تحذير" : ""}`);
process.exit(errors ? 1 : 0);
