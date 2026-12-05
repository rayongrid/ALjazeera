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
const { fs, path, ROOT, IMG_EXT, readJson, listDirs } = require("./lib/common");

const PRODUCTS_DIR = path.join(ROOT, "products");
const OUT_FILE = path.join(ROOT, "data", "products.json");

// ترتيب طبيعي: 1, 2, 3 … 10 (مش 1, 10, 2). main.* له أولوية لو موجود.
function findAllImages(dir) {
  const files = fs
    .readdirSync(dir)
    .filter((f) => IMG_EXT.includes(path.extname(f).toLowerCase()))
    .sort((a, b) => a.localeCompare(b, "en", { numeric: true, sensitivity: "base" }));
  const main = files.find((f) => /^main\.(svg|jpe?g|png|webp|avif)$/i.test(f));
  return main ? [main, ...files.filter((f) => f !== main)] : files;
}

const num = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

function build() {
  if (!fs.existsSync(PRODUCTS_DIR)) {
    console.error("✖ مفيش فولدر products/");
    process.exit(1);
  }

  const categories = [];
  let hiddenProducts = 0;

  for (const catSlug of listDirs(PRODUCTS_DIR)) {
    const catDir = path.join(PRODUCTS_DIR, catSlug);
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
      const price = num(data.price);
      const oldPrice = num(data.oldPrice);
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
        priceMode: Array.isArray(data.priceMode) && data.priceMode.length ? data.priceMode : ["price"],
        priceText: data.priceText || null,
        whatsapp: data.whatsapp || null,
        categoryWhatsapp: meta.whatsapp || null,
        // inStock: لو stock رقم، يبقى المتاح = stock > 0 (إلا لو inStock=false صراحةً)
        inStock: data.inStock === false ? false : stock !== null ? stock > 0 : true,
        stock,
        keywords: String(data.keywords || ""),
        legacyId: data.legacyId || null,
        image: imgs.length ? imgs[0] : null, // null = أيقونة التصنيف بدل صورة
        images: imgs,
        order: Number.isFinite(Number(data.order)) ? Number(data.order) : 0,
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
      color: meta.color || "#2F6FDB",
      tint: meta.tint || "#E8F0FB",
      keywords: meta.keywords || "",
      whatsapp: meta.whatsapp || null,
      products,
    });
  }

  categories.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));
  const all = categories.flatMap((c) => c.products);

  fs.mkdirSync(path.dirname(OUT_FILE), { recursive: true });
  // كتابة ذرّية (ملف مؤقت ثم rename) عشان أي قارئ (المعاينة/المتصفح) ما يشوفش ملف نصف مكتوب
  fs.writeFileSync(OUT_FILE + ".tmp", JSON.stringify({ generatedAt: new Date().toISOString(), categories, products: all }, null, 2), "utf8");
  fs.renameSync(OUT_FILE + ".tmp", OUT_FILE);
  console.log(`✔ data/products.json — ${all.length} منتج في ${categories.length} تصنيف` + (hiddenProducts ? ` (${hiddenProducts} مخفي)` : ""));
}

build();
