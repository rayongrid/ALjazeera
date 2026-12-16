#!/usr/bin/env node
/**
 * يقرأ فولدر products/ ويبني data/products.json
 *
 * products/
 *   <category-slug>/
 *     category.json    { name, order, icon, color, tint, keywords, whatsapp, hidden }
 *     <product-slug>/
 *       data.json      { name, brand, price, oldPrice, currency, badge, description,
 *                        specs:[{label,value}], priceMode:['price'|'text'|'whatsapp'],
 *                        priceText, whatsapp, inStock, stock, keywords, order, hidden }
 *       1.jpg 2.jpg …  (الأولى = الصورة الرئيسية، أي صيغة وأي عدد)
 */
const { fs, path, ROOT, IMG_EXT, readJson, listDirs, numPrice } = require("./lib/common");

const crypto = require("crypto");
const PRODUCTS_DIR = path.join(ROOT, "products");
const CONFIG = readJson(path.join(ROOT, "data", "config.json"), {});
// الصلاحيات: تُطبَّق هنا وقت البناء فعليًا (البيانات الممنوعة لا تُنشر أصلًا) وليس بإخفاء الأزرار فقط
const PERM = Object.assign({ browse: true, prices: true }, CONFIG.permissions || {});
const OUT_FILE = path.join(ROOT, "data", "products.json");

// ترتيب طبيعي: 1, 2, 3 … 10 (وليس 1, 10, 2). والملف main.* له الأولوية إن وُجد.
function findAllImages(dir) {
  const files = fs
    .readdirSync(dir)
    .filter((f) => IMG_EXT.includes(path.extname(f).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true, sensitivity: "base" }));
  const main = files.find((f) => /^main\.(svg|jpe?g|png|webp|avif)$/i.test(f));
  return main ? [main, ...files.filter((f) => f !== main)] : files;
}

// قراءة السعر بأشكاله الشائعة (من lib/common حتى يستخدمها الفحص أيضًا)
const num = numPrice;

function build() {
  if (!fs.existsSync(PRODUCTS_DIR)) {
    console.error("✖ مجلد products/ غير موجود");
    process.exit(1);
  }

  const categories = [];
  const skippedCats = [];
  let hiddenProducts = 0;

  for (const catSlug of listDirs(PRODUCTS_DIR)) {
    const catDir = path.join(PRODUCTS_DIR, catSlug);
    // تصنيف بلا category.json: لا نستخدم اسم المجلد الإنجليزي كاسم معروض — نتخطاه بصوت عالٍ (وcheck.js يوقفه كخطأ)
    if (!fs.existsSync(path.join(catDir, "category.json"))) {
      console.warn(`\u26a0 تصنيف متجاهَل: ${catSlug}/ بلا category.json — أضف category.json أو احذف المجلد (لن يظهر في المتجر)`);
      skippedCats.push(catSlug);
      continue;
    }
    const meta = {
      name: catSlug, order: 999, icon: "ti-category", color: "#2F6FDB", tint: "#E8F0FB",
      keywords: "", whatsapp: null, hidden: false,
      ...readJson(path.join(catDir, "category.json"), {}),
    };
    if (meta.hidden === true) continue; // تصنيف مخفي = يختفي هو ومنتجاته

    const products = [];
    for (const prodSlug of listDirs(catDir)) {
      const prodDir = path.join(catDir, prodSlug);
      const dataPath = path.join(prodDir, "data.json");
      if (!fs.existsSync(dataPath)) continue;
      let data;
      try {
        data = readJson(dataPath);
      } catch (e) {
        console.warn(`⚠ data.json غلط في ${catSlug}/${prodSlug}: ${e.message}`);
        continue;
      }
      if (data.hidden === true) { hiddenProducts++; continue; }

      const imgs = findAllImages(prodDir).map((f) => `products/${catSlug}/${prodSlug}/${f}`);
      const price = PERM.prices === false ? null : num(data.price);
      const oldPrice = PERM.prices === false ? null : num(data.oldPrice);
      const stock = data.stock === undefined || data.stock === null || data.stock === "" ? null : Math.max(0, Math.floor(Number(data.stock)) || 0);
      products.push({
        id: `${catSlug}/${prodSlug}`,
        slug: prodSlug,
        category: catSlug,
        categoryName: meta.name,
        name: String(data.name || prodSlug),
        brand: String(data.brand || "").trim(),
        price,
        oldPrice: oldPrice && price && oldPrice > price ? oldPrice : null,
        currency: data.currency || "EGP",
        badge: data.badge ? String(data.badge) : null,
        description: String(data.description || ""),
        specs: Array.isArray(data.specs)
          ? data.specs.filter((s) => s && s.label && s.value).map((s) => ({ label: String(s.label), value: String(s.value) }))
          : [],
        fulfillment: ["both", "pickup", "delivery"].includes(data.fulfillment) ? data.fulfillment : "both", // توصيل / استلام من المحل / كلاهما
        priceMode: PERM.prices === false ? ["whatsapp"] : Array.isArray(data.priceMode) && data.priceMode.length ? data.priceMode : ["price"],
        priceText: PERM.prices === false ? null : data.priceText || null,
        whatsapp: data.whatsapp || null,
        categoryWhatsapp: meta.whatsapp || null,
        // inStock: إن كانت stock رقمًا فالمتاح = stock > 0 (إلا إذا كانت inStock=false صراحةً)
        inStock: data.inStock === false ? false : stock !== null ? stock > 0 : true,
        stock,
        keywords: String(data.keywords || ""),
        legacyId: data.legacyId || null,
        image: imgs.length ? imgs[0] : null, // null = أيقونة التصنيف بدل صورة
        images: imgs,
        order: Number.isFinite(Number(data.order)) ? Number(data.order) : 0,
        theme: readJson(path.join(ROOT, "themes", "products", `${catSlug}__${prodSlug}.json`), null), // تخصيص شكل المنتج يُدمج هنا فلا يلزم طلب منفصل لكل منتج
        updatedAt: data.updatedAt || fs.statSync(dataPath).mtime.toISOString(), // لـ lastmod في sitemap
      });
    }

    // الأحدث أولًا (order الأكبر = الأحدث). نفس القيمة → الاسم.
    products.sort((a, b) => b.order - a.order || a.slug.localeCompare(b.slug));

    categories.push({
      slug: catSlug,
      name: meta.name,
      order: Number.isFinite(Number(meta.order)) ? Number(meta.order) : 999,
      icon: meta.icon || "ti-category",
      // أيقونة مخصصة بصورة (اسم ملف داخل مجلد التصنيف)؛ تبقى الأيقونة الافتراضية إن لم توجد
      iconImage: meta.iconImage && fs.existsSync(path.join(catDir, String(meta.iconImage))) ? `products/${catSlug}/${meta.iconImage}` : "",
      color: meta.color || "#2F6FDB",
      tint: meta.tint || "#E8F0FB",
      keywords: meta.keywords || "",
      whatsapp: meta.whatsapp || null,
      products,
    });
  }

  categories.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
  if (PERM.browse === false) categories.length = 0; // تصفح الكتالوج موقوف: لا تُنشر أي بيانات منتجات
  const all = categories.flatMap((c) => c.products);

  // نسخة البيانات: بصمة لكل ما يؤثر على ما يراه الزائر (تُقارَن في المتصفح لتحديث الصفحة فورًا دون إعادة تحميل)
  const read = (f) => { try { return fs.readFileSync(path.join(ROOT, "data", f), "utf8"); } catch (e) { return ""; } };
  const NOTES_FILE = path.join(ROOT, "data", "notifications.json");
  if (!fs.existsSync(NOTES_FILE)) fs.writeFileSync(NOTES_FILE, JSON.stringify({ enabled: true, items: [] }, null, 2) + "\n", "utf8");
  const rev = crypto.createHash("sha1").update(JSON.stringify(categories)).update(read("config.json")).update(read("notifications.json")).update(read("layout.json")).digest("hex").slice(0, 12);
  const mt = CONFIG.maintenance || {};
  const status = { rev, ts: new Date().toISOString(), down: mt.siteDown === true, message: mt.siteMessage || "" };
  fs.writeFileSync(path.join(ROOT, "data", "status.json.tmp"), JSON.stringify(status), "utf8");
  fs.renameSync(path.join(ROOT, "data", "status.json.tmp"), path.join(ROOT, "data", "status.json"));

  // كتابة ذرّية (ملف مؤقت ثم إعادة تسمية) حتى لا يقرأ أي قارئ (المعاينة/المتصفح) ملفًا نصف مكتوب
  const writeJson = (file, obj) => {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file + ".tmp", JSON.stringify(obj), "utf8");
    fs.renameSync(file + ".tmp", file);
  };
  const now = new Date().toISOString();

  // 1) الكتالوج الكامل (لسكربتات البناء/المزامنة فقط — المتصفح لا يحمّله)
  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  writeJson(OUT_FILE, { rev, generatedAt: now, categories, products: all });

  // 2) فهرس خفيف للبحث والبطاقات: كل ما تحتاجه أي صفحة لتعرض منتجًا بلا تفاصيله الثقيلة
  const lightProduct = (p) => ({
    id: p.id, slug: p.slug, category: p.category, categoryName: p.categoryName,
    name: p.name, brand: p.brand, price: p.price, oldPrice: p.oldPrice, currency: p.currency,
    badge: p.badge, priceMode: p.priceMode, priceText: p.priceText,
    whatsapp: p.whatsapp, categoryWhatsapp: p.categoryWhatsapp,
    inStock: p.inStock, stock: p.stock, fulfillment: p.fulfillment,
    keywords: p.keywords, legacyId: p.legacyId, image: p.image, order: p.order, updatedAt: p.updatedAt,
    // كلمات المواصفات تُضاف كنص بحث فقط (بدون تفاصيل) حتى لا تقل نتائج البحث عن السابق
    search: (p.specs || []).map((s) => s.label + " " + s.value).join(" "),
  });
  const index = {
    rev, generatedAt: now,
    categories: categories.map((c) => ({
      slug: c.slug, name: c.name, order: c.order, icon: c.icon, iconImage: c.iconImage,
      color: c.color, tint: c.tint, keywords: c.keywords, whatsapp: c.whatsapp, count: c.products.length,
    })),
    products: all.map(lightProduct),
  };
  writeJson(path.join(ROOT, "data", "index.json"), index);

  // 3) حمولة لكل تصنيف: التفاصيل الكاملة (وصف/مواصفات/صور/تنسيق) تُحمَّل عند فتح صفحة منتج فقط
  const CAT_DIR = path.join(ROOT, "data", "cat");
  fs.rmSync(CAT_DIR, { recursive: true, force: true });
  for (const c of categories) {
    writeJson(path.join(CAT_DIR, c.slug + ".json"), {
      rev, generatedAt: now,
      category: { slug: c.slug, name: c.name, order: c.order, icon: c.icon, iconImage: c.iconImage, color: c.color, tint: c.tint, keywords: c.keywords, whatsapp: c.whatsapp },
      products: c.products,
    });
  }

  const kb = (f) => (fs.statSync(f).size / 1024).toFixed(0) + "KB";
  console.log(`✔ data/products.json — ${all.length} منتج في ${categories.length} تصنيف` + (hiddenProducts ? ` (${hiddenProducts} مخفي)` : ""));
  console.log(`✔ data/index.json — ${kb(path.join(ROOT, "data", "index.json"))} (بدل ${kb(OUT_FILE)}) + ${categories.length} حمولة تصنيف في data/cat/` + (skippedCats.length ? ` — تجاهلنا: ${skippedCats.join(", ")}` : ""));
}

build();
