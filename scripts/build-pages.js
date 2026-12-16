#!/usr/bin/env node
/**
 * يبني صفحات ثابتة حقيقية لكل رابط في الموقع (نسخ من index.html بـ meta خاصة بكل صفحة):
 *   /store/  /store/<cat>/  /product/<cat>/<slug>/  /service/ /about/ /terms/ /cart/ /favorites/ /orders/
 *   + 404.html + offline.html + sitemap.xml + robots.txt
 * الفايدة: معاينة صحيحة على واتساب/فيسبوك (صورة + اسم + سعر)، وSEO أحسن، ويشتغل أي رابط مباشر
 * على أي استضافة ملفات حتى من غير إعادة توجيه (SPA fallback).
 * تعمل الصفحة نفسها بـ JavaScript كما كانت — الذي يتغير هو وسوم meta فقط.
 */
const { fs, path, ROOT, readJson, esc, encodePath, truncate, siteUrl } = require("./lib/common");

const config = readJson(path.join(ROOT, "data", "config.json"), {});
const data = readJson(path.join(ROOT, "data", "products.json"));
const SHELL_FILE = path.join(ROOT, "index.html");
// SITE_URL (متغير بيئة، مثلًا من GitHub Actions أو Cloudflare) له الأولوية على config.siteUrl
const BASE = String(process.env.SITE_URL || siteUrl(config) || "").trim().replace(/\/+$/, "");
const BASE_OK = /^https?:\/\/[^\s/]+\.[^\s/]+/.test(BASE) && !/example/i.test(BASE);
const NAME = config.siteName || "ALjazeera";
const TAGLINE = config.tagline || "إكسسوارات كمبيوتر ولابتوب أصلية وصيانة";
const abs = (p) => (BASE_OK ? BASE + p : p); // إن لم يكن الرابط الأساسي حقيقيًا نجعل الروابط نسبية بدل كتابة نطاق خاطئ
const WA = String(config.whatsapp || "").replace(/\D/g, "");
const money = (n, cur) => Number(n).toLocaleString("en-US") + " " + (cur === "EGP" || !cur ? "ج.م" : cur);

// قالب الشل = index.html الحالي، لكن بنرجّع الجزء المتغير لشكله الافتراضي أولًا
let shell = fs.readFileSync(SHELL_FILE, "utf8");
if (!/<!--META:START-->/.test(shell) || !/<!--LD:START-->/.test(shell)) {
  console.error("✖ index.html ناقصه علامات <!--META:START--> / <!--LD:START-->");
  process.exit(1);
}

const SAFE_OG = [".jpg", ".jpeg", ".png"];
function ogImage(p) {
  if (p && p.image && SAFE_OG.includes(path.extname(p.image).toLowerCase())) return abs("/" + encodePath(p.image));
  return abs("/assets/img/og-image.jpg");
}

function openingHours() {
  const h = config.hours || {};
  if (!h.open || !h.close) return undefined;
  const days = Array.isArray(h.days) && h.days.length ? h.days : [0, 1, 2, 3, 4, 5, 6];
  const names = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  return [{ "@type": "OpeningHoursSpecification", dayOfWeek: days.map((d) => names[d]).filter(Boolean), opens: h.open, closes: h.close }];
}

function homeLd() {
  const store = { "@context": "https://schema.org", "@type": "ComputerStore", name: NAME, description: TAGLINE, areaServed: "EG" };
  if (config.phone) store.telephone = "+2" + String(config.phone).replace(/\D/g, "").replace(/^2/, "");
  if (BASE_OK) { store.url = BASE + "/"; store.image = abs("/assets/img/og-image.jpg"); }
  const oh = openingHours(); if (oh) store.openingHoursSpecification = oh;
  const same = Object.values(config.socials || {}).filter((v) => /^https?:/.test(v || ""));
  if (same.length) store.sameAs = same;
  const site = { "@context": "https://schema.org", "@type": "WebSite", name: NAME, url: abs("/") };
  if (BASE_OK) site.potentialAction = { "@type": "SearchAction", target: BASE + "/store/?q={search_term_string}", "query-input": "required name=search_term_string" };
  return [store, site];
}

const sku = (p) => "ALJ-" + String(p.legacyId || p.slug).toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "");

function productLd(p, cat) {
  const url = abs("/product/" + encodePath(p.id) + "/");
  const ld = {
    "@context": "https://schema.org", "@type": "Product", name: p.name,
    description: truncate(p.description, 300), sku: sku(p), category: cat.name, url,
  };
  if (p.brand) ld.brand = { "@type": "Brand", name: p.brand };
  if (p.images.length) ld.image = p.images.filter((i) => !/\.svg$/i.test(i)).map((i) => abs("/" + encodePath(i)));
  if (p.price) {
    ld.offers = {
      "@type": "Offer", priceCurrency: p.currency || "EGP", price: p.price, url,
      availability: "https://schema.org/" + (p.inStock ? "InStock" : "OutOfStock"),
    };
  }
  const crumbs = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "الرئيسية", item: abs("/") },
      { "@type": "ListItem", position: 2, name: "المتجر", item: abs("/store/") },
      { "@type": "ListItem", position: 3, name: cat.name, item: abs("/store/" + cat.slug + "/") },
      { "@type": "ListItem", position: 4, name: p.name, item: url },
    ],
  };
  return [ld, crumbs];
}

function categoryLd(cat) {
  return [{
    "@context": "https://schema.org", "@type": "CollectionPage", name: cat.name, url: abs("/store/" + cat.slug + "/"),
    mainEntity: {
      "@type": "ItemList",
      itemListElement: cat.products.slice(0, 20).map((p, i) => ({ "@type": "ListItem", position: i + 1, url: abs("/product/" + encodePath(p.id) + "/"), name: p.name })),
    },
  }];
}

function metaBlock({ title, desc, url, image, type }) {
  const t = esc(title), d = esc(desc), u = esc(url), im = esc(image);
  return [
    `<title>${t}</title>`,
    `<meta name="description" content="${d}">`,
    `<link rel="canonical" id="cano" href="${u}">`,
    `<meta property="og:type" content="${type || "website"}">`,
    `<meta property="og:site_name" content="${esc(NAME)}">`,
    `<meta property="og:locale" content="ar_EG">`,
    `<meta property="og:title" content="${t}">`,
    `<meta property="og:description" content="${d}">`,
    `<meta property="og:url" content="${u}">`,
    `<meta property="og:image" content="${im}">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${t}">`,
    `<meta name="twitter:description" content="${d}">`,
    `<meta name="twitter:image" content="${im}">`,
  ].join("\n");
}

// سقف معقول لعنوان الصفحة (اسم منتج طويل كان يصنع عنوانًا بـ354 حرفًا)
const TITLE_MAX = 60;
function titleCap(s) { return truncate(String(s || ""), TITLE_MAX); }

// عنوان الصفحة الواحد (h1): عنصر العنوان الخاص بالعرض النشط فقط يصبح h1، والبقية عناصر غير عنوانية.
// عناصر العناوين في الشل مكتوبة <div data-vh="…"> ونرقّي واحدًا منها فقط في كل صفحة مخدومة.
function applyHeadings(html, view) {
  // idempotent: يرقّي/يُنزل أي عنصر موسوم data-vh (سواء كان div أو h1 من بناء سابق)
  return html.replace(/<(h1|div)([^>]*\sdata-vh="([a-z]+)"[^>]*)>([^<>]*)<\/\1>/g, (m, tag, attrs, v, text) =>
    v === view ? `<h1${attrs}>${text}</h1>` : `<div${attrs}>${text}</div>`);
}

function render(route) {
  const meta = metaBlock(route);
  const ld = (route.ld || []).map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`).join("\n");
  let html = shell
    .replace(/<!--META:START-->[\s\S]*?<!--META:END-->/, () => `<!--META:START-->\n${meta}\n<!--META:END-->`)
    .replace(/<!--LD:START-->[\s\S]*?<!--LD:END-->/, () => `<!--LD:START-->\n${ld}\n<!--LD:END-->`);
  if (route.noscript) {
    html = html.replace(/<!--SEO:START-->[\s\S]*?<!--SEO:END-->/, () => `<!--SEO:START--><noscript>${route.noscript}</noscript><!--SEO:END-->`);
  }
  // عنوان واحد لكل صفحة + عنوان منتج ثابت داخل الحاوية (يستبدله المتصفح بنسخته عند التشغيل)
  html = applyHeadings(html, route.view || "home");
  if (route.productH1) {
    html = html.replace('<div class="pdi" id="pdi"></div>', `<div class="pdi" id="pdi"><h1 class="pdn">${esc(route.productH1)}</h1></div>`);
  }
  return html;
}

function write(rel, html) {
  const file = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file + ".tmp", html, "utf8");
  fs.renameSync(file + ".tmp", file);
}

// تنظيف الصفحات المولَّدة القديمة (لمنتجات حُذفت)
for (const d of ["product", "store"]) fs.rmSync(path.join(ROOT, d), { recursive: true, force: true });

const sitemapUrls = [];
const day = (iso) => { const d = new Date(iso); return isNaN(d) ? new Date().toISOString().slice(0, 10) : d.toISOString().slice(0, 10); };
const newest = (arr) => day(arr.reduce((m, x) => (x && x > m ? x : m), "1970-01-01"));
const CATALOG_DATE = newest(data.products.map((p) => p.updatedAt || ""));
const cfgDate = day(fs.statSync(path.join(ROOT, "data", "config.json")).mtime);
const add = (loc, pri, extra, freq, last) => sitemapUrls.push({ loc, pri, extra: extra || "", freq: freq || "weekly", last: last || CATALOG_DATE });

// الرئيسية = index.html نفسه، مع تحديث وسوم meta فيه
const homeRoute = { view: "home", title: titleCap(`${NAME} | ${TAGLINE}`), desc: `متجر ${NAME}: ${TAGLINE}. اطلب عبر واتساب بدون تسجيل.`, url: abs("/"), image: abs("/assets/img/og-image.jpg"), ld: homeLd() };
fs.writeFileSync(SHELL_FILE + ".tmp", render(homeRoute), "utf8");
fs.renameSync(SHELL_FILE + ".tmp", SHELL_FILE);
// لا نعيد قراءة الشل من القرص بعد كتابة الرئيسية: نبقى على النسخة الأصلية (بعلاماتها) حتى لا تتسرّب ترقية h1 من صفحة لأخرى
add(abs("/"), "1.0", "", "daily");

const pages = [
  { path: "store", view: "store", title: `المتجر | ${NAME}`, desc: `تصفح كل منتجات ${NAME}: ماوس، كيبورد، شواحن، سماعات، حقائب، تخزين وقطع غيار أصلية. اطلب عبر واتساب بدون تسجيل.`, pri: "0.9" },
  { path: "service", view: "service", title: `صيانة الأجهزة | ${NAME}`, desc: `صيانة كمبيوتر ولابتوب: صف المشكلة وأرسلها عبر واتساب ونرد عليك بالتشخيص والتقدير قبل أي إصلاح.`, pri: "0.8" },
  { path: "about", view: "about", title: `من نحن | ${NAME}`, desc: `${NAME} متجر إكسسوارات كمبيوتر ولابتوب أصلية في مصر، مع خدمة صيانة وطلب سهل عبر واتساب بدون تسجيل.`, pri: "0.5" },
  { path: "terms", view: "terms", title: `الشروط والأحكام | ${NAME}`, desc: `الشروط والأحكام وسياسة الضمان والاستبدال والاسترجاع والخصوصية عند الطلب من ${NAME}.`, pri: "0.3" },
  { path: "cart", view: "cart", title: `سلة المشتريات | ${NAME}`, desc: `راجع المنتجات في سلتك، واختر التوصيل أو الاستلام من المحل، وأرسل طلبك عبر واتساب في خطوة واحدة.`, pri: null },
  { path: "favorites", view: "cart", title: `المفضلة | ${NAME}`, desc: `المنتجات التي أضفتها إلى المفضلة على هذا الجهاز، جاهزة للإضافة إلى السلة أو الطلب عبر واتساب.`, pri: null },
  { path: "orders", view: "orders", title: `طلباتي | ${NAME}`, desc: `تابع الطلبات التي أرسلتها من هذا الجهاز: المنتجات والإجمالي وحالة الطلب.`, pri: null },
];
for (const pg of pages) {
  const url = abs("/" + pg.path + "/");
  write(pg.path + "/index.html", render({ view: pg.view, title: titleCap(pg.title), desc: pg.desc, url, image: abs("/assets/img/og-image.jpg") }));
  if (pg.pri) add(url, pg.pri, "", pg.path === "store" ? "daily" : "monthly", pg.path === "store" ? CATALOG_DATE : cfgDate);
}

let productCount = 0;
for (const cat of data.categories) {
  const url = abs("/store/" + cat.slug + "/");
  write(`store/${cat.slug}/index.html`, render({
    view: "store", title: titleCap(`${cat.name} | ${NAME}`),
    desc: truncate(`تسوّق ${cat.name} من ${NAME} — ${cat.products.length} منتجًا بأسعار معلنة، مع توصيل أو استلام من المحل والطلب عبر واتساب.`, 200),
    url, image: abs("/assets/img/og-image.jpg"), ld: categoryLd(cat),
  }));
  add(url, "0.8", "", "weekly", newest(cat.products.map((x) => x.updatedAt || "")));

  for (const p of cat.products) {
    const purl = abs("/product/" + encodePath(p.id) + "/");
    const priceTxt = p.price ? ` بسعر ${money(p.price, p.currency)}` : "";
    const desc = truncate(`${p.name}${p.brand ? " من " + p.brand : ""}${priceTxt}. ${p.inStock ? "متوفر" : "غير متوفر حاليًا"} — اطلب الآن عبر واتساب من ${NAME}.`, 200);
    const specsHtml = p.specs.length
      ? "<ul>" + p.specs.map((s) => `<li>${esc(s.label)}: ${esc(s.value)}</li>`).join("") + "</ul>" : "";
    const noscript = `<div class="nsj"><p class="nsjt"><b>${esc(p.name)}</b></p>${p.brand ? `<p>الماركة: ${esc(p.brand)}</p>` : ""}${p.price ? `<p>السعر: ${esc(money(p.price, p.currency))}</p>` : ""}<p>${esc(truncate(p.description, 300))}</p>${specsHtml}${(p.whatsapp || cat.whatsapp || WA) ? `<p><a href="https://wa.me/${String(p.whatsapp || cat.whatsapp || WA).replace(/\D/g, "")}?text=${encodeURIComponent("أرغب في طلب: " + p.name + "\n" + purl)}">اطلب عبر واتساب</a></p>` : ""}</div>`;
    write(`product/${p.id}/index.html`, render({
      view: "product", productH1: p.name, title: titleCap(`${p.name} | ${NAME}`), desc, url: purl, image: ogImage(p), type: "product", ld: productLd(p, cat), noscript,
    }));
    // روابط قديمة بصيغة /product/<legacyId>-<slug>/ — صفحة صغيرة تحوّل للرابط الحالي بدل 404
    if (p.legacyId) {
      const legacyPath = `product/${p.legacyId}-${p.slug}`;
      if (legacyPath !== `product/${p.id}`) {
        write(`${legacyPath}/index.html`, `<!DOCTYPE html>
<html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><link rel="canonical" href="${esc(purl)}"><meta http-equiv="refresh" content="0;url=${esc(purl)}">
<title>${esc(truncate(p.name, 50))}</title></head>
<body><p>هذا المنتج انتقل إلى رابط جديد: <a href="${esc(purl)}">${esc(p.name)}</a></p>
<script>location.replace(${JSON.stringify(purl).replace(/</g, "\\u003c")})</script></body></html>`);
      }
    }
    add(purl, "0.7", p.images.filter((i) => !/\.svg$/i.test(i)).slice(0, 5).map((i) => `<image:image><image:loc>${esc(abs("/" + encodePath(i)))}</image:loc><image:title>${esc(p.name)}</image:title></image:image>`).join(""), "weekly", day(p.updatedAt));
    productCount++;
  }
}

// 404: نفس القالب (يعرض JavaScript صفحة «غير موجود» ويعيد للرئيسية)
write("404.html", render({ view: "nf", title: `الصفحة غير موجودة | ${NAME}`, desc: "الصفحة المطلوبة غير موجودة. تصفح المتجر أو ابحث عن المنتج الذي تريده.", url: abs("/"), image: abs("/assets/img/og-image.jpg") }).replace("<head>", '<head>\n<meta name="robots" content="noindex">'));

// صفحة «لا يوجد اتصال»: الاستضافة تحوّل /offline.html إلى /offline، فنولّد /offline/index.html
// ليكون المسار الذي يخزّنه الـ Service Worker موجودًا فعلًا بدل أن يعيد توجيه.
const OFFLINE_SRC = path.join(ROOT, "offline.html");
if (fs.existsSync(OFFLINE_SRC)) write("offline/index.html", fs.readFileSync(OFFLINE_SRC, "utf8"));

// خريطة الموقع يجب أن تحوي روابط مطلقة (https://…): إن لم يُحدَّد الرابط الأساسي نتخطاها بدل توليد ملف خاطئ
if (BASE_OK) {
  write("sitemap.xml",
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' +
    sitemapUrls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${u.last}</lastmod><changefreq>${u.freq}</changefreq><priority>${u.pri}</priority>${u.extra}</url>`).join("\n") + "\n</urlset>\n");
} else {
  fs.rmSync(path.join(ROOT, "sitemap.xml"), { force: true });
  console.warn("⚠ تم تخطي sitemap.xml: حدّد siteUrl حقيقيًا (https://موقعك) في data/config.json أو متغير SITE_URL");
}
write("robots.txt",
  `User-agent: *\nAllow: /\nDisallow: /cart/\nDisallow: /orders/\nDisallow: /favorites/\n${BASE_OK ? `\nSitemap: ${BASE}/sitemap.xml\n` : ""}`);

console.log(`✔ صفحات: ${pages.length} + ${data.categories.length} تصنيف + ${productCount} منتج + 404 + ${BASE_OK ? "sitemap.xml (" + sitemapUrls.length + " رابط)" : "(بدون sitemap)"} + robots.txt`);
