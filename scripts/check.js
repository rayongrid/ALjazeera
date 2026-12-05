#!/usr/bin/env node
// فحص سلامة المشروع قبل النشر: بيانات المنتجات، الصور، الإعدادات، والصفحات المولّدة.
// أي خطأ (✖) بيوقف الـ build بـ exit code 1، والتحذيرات (⚠) بس بتتعرض.
const { fs, path, ROOT, readJson, listDirs, IMG_EXT } = require("./lib/common");
let errors = 0, warns = 0;
const err = (m) => { errors++; console.error("✖ " + m); };
const warn = (m) => { warns++; console.warn("⚠ " + m); };

const cfg = readJson(path.join(ROOT, "data", "config.json"), null);
if (!cfg) err("data/config.json مش موجود أو JSON غلط");
else {
  if (!/^\d{8,15}$/.test(String(cfg.whatsapp || ""))) err("config.whatsapp لازم أرقام فقط بكود الدولة (مثال 201060200718)");
  if (!cfg.siteUrl || /example/.test(cfg.siteUrl)) warn("config.siteUrl لسه قيمة افتراضية — حدّثها برابط موقعك الحقيقي عشان الـ sitemap والمعاينة");
  const h = cfg.hours || {};
  if ((h.open || h.close) && !(/^\d{1,2}:\d{2}$/.test(h.open) && /^\d{1,2}:\d{2}$/.test(h.close))) err("config.hours.open/close لازم HH:MM");
  (cfg.coupons || []).forEach((c, i) => {
    if (!c.code) err(`كوبون رقم ${i + 1} بدون code`);
    if (!["percent", "fixed"].includes(c.type)) err(`كوبون ${c.code}: type لازم percent أو fixed`);
    if (!(+c.value > 0)) err(`كوبون ${c.code}: value لازم رقم أكبر من صفر`);
  });
}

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
        if (b.t === "image" && b.src && !fs.existsSync(path.join(ROOT, b.src.replace(/^\//, "")))) warn(`layout.json ${dv}: الصورة ${b.src} مش موجودة`);
      });
    }
  }
}

// sitemap: روابط مطلقة + بيغطي كل منتج وتصنيف
const smf = path.join(ROOT, "sitemap.xml");
if (fs.existsSync(smf) && fs.existsSync(path.join(ROOT, "data", "products.json"))) {
  const xml = fs.readFileSync(smf, "utf8"), locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]), P = readJson(path.join(ROOT, "data", "products.json"));
  if (locs.some((l) => !/^https?:\/\//.test(l))) err("sitemap.xml فيه روابط مش مطلقة");
  if (new Set(locs).size !== locs.length) err("sitemap.xml فيه روابط مكررة");
  const miss = P.products.filter((p) => !locs.some((l) => l.endsWith("/product/" + p.id.split("/").map(encodeURIComponent).join("/") + "/")));
  if (miss.length) err(`sitemap.xml ناقص ${miss.length} منتج (مثلًا ${miss[0].id}) — شغّل npm run build`);
} else if (!fs.existsSync(smf)) warn("مفيش sitemap.xml — حدّد siteUrl حقيقي في data/config.json أو متغير SITE_URL");

const dir = path.join(ROOT, "products");
const ids = new Set(), slugs = new Set();
let n = 0;
for (const cat of listDirs(dir)) {
  if (!/^[a-z0-9][a-z0-9_-]*$/i.test(cat)) err(`اسم تصنيف غير صالح للرابط: ${cat}`);
  const cj = path.join(dir, cat, "category.json");
  if (!fs.existsSync(cj)) warn(`${cat}: مفيش category.json`);
  else { try { const c = readJson(cj); if (!c.name) err(`${cat}/category.json بدون name`); if (c.color && !/^#[0-9a-f]{6}$/i.test(c.color)) warn(`${cat}: color مش HEX`); } catch (e) { err(`${cat}/category.json: ${e.message}`); } }
  for (const slug of listDirs(path.join(dir, cat))) {
    const p = path.join(dir, cat, slug), dj = path.join(p, "data.json"), id = cat + "/" + slug;
    if (!/^[a-z0-9][a-z0-9_-]*$/i.test(slug)) err(`${id}: اسم المنتج غير صالح للرابط (حروف إنجليزي/أرقام/-/_ فقط)`);
    if (!fs.existsSync(dj)) { err(`${id}: مفيش data.json`); continue; }
    let d; try { d = readJson(dj); } catch (e) { err(`${id}: data.json غلط — ${e.message}`); continue; }
    n++; ids.add(id);
    if (!d.name) err(`${id}: name ناقص`);
    if (d.price != null && d.price !== "" && !(Number(d.price) >= 0)) err(`${id}: price مش رقم`);
    if (d.oldPrice && d.price && Number(d.oldPrice) <= Number(d.price)) warn(`${id}: oldPrice مش أكبر من price (مش هيظهر خصم)`);
    if (d.price == null && !(d.priceMode || []).some((m) => m === "text" || m === "whatsapp")) warn(`${id}: مفيش سعر — هيظهر "استفسر عن السعر"`);
    if ((d.priceMode || []).includes("text") && !d.priceText) warn(`${id}: priceMode فيه text بس priceText فاضي`);
    const imgs = fs.readdirSync(p).filter((f) => IMG_EXT.includes(path.extname(f).toLowerCase()));
    if (!imgs.length) { /* مسموح: بيظهر أيقونة التصنيف */ }
    imgs.forEach((f) => { if (fs.statSync(path.join(p, f)).size > 1.5 * 1024 * 1024) warn(`${id}/${f}: الصورة أكبر من 1.5MB — استخدم npm run webp`); });
  }
}
if (!n) err("مفيش أي منتجات");

const pj = path.join(ROOT, "data", "products.json");
if (!fs.existsSync(pj)) err("data/products.json مش موجود — شغّل npm run build");
else {
  const d = readJson(pj);
  if (d.products.length !== n) warn(`products.json فيه ${d.products.length} منتج بس فولدر products فيه ${n} (مخفي؟ أو محتاج إعادة build)`);
  d.products.forEach((p) => { if (!fs.existsSync(path.join(ROOT, "product", p.id, "index.html"))) err(`صفحة المنتج ناقصة: product/${p.id}/ — شغّل npm run build`); });
  d.categories.forEach((c) => { if (!fs.existsSync(path.join(ROOT, "store", c.slug, "index.html"))) err(`صفحة التصنيف ناقصة: store/${c.slug}/`); });
}
["index.html", "404.html", "robots.txt", "manifest.json", "sw.js", "assets/css/style.css", "assets/js/app.js", "assets/js/cart.js", "assets/js/extras.js", "assets/js/layout.js", "assets/js/config.js", "assets/js/search.js"].forEach((f) => { if (!fs.existsSync(path.join(ROOT, f))) err("ملف ناقص: " + f); });

console.log(errors ? `\n✖ فشل الفحص: ${errors} خطأ، ${warns} تحذير` : `\n✔ الفحص تمام — ${n} منتج${warns ? "، " + warns + " تحذير" : ""}`);
process.exit(errors ? 1 : 0);
