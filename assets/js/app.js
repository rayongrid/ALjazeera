/* قاعدة ثابتة للمشروع (ما تتشالش): كل الأنيميشن والحركات في الموقع إجبارية.
 - ممنوع تعطيلها أو تقصيرها لأي سبب: لا prefers-reduced-motion، ولا إعدادات المستخدم، ولا زر تخطّي للانترو، ولا animation:none على أي عنصر متحرّك.
 - الاستثناء الوحيد المسموح: إيقاف حركة العنصر وهو خارج الشاشة تمامًا (غير ظاهر للمستخدم) لتوفير الأداء، وتعود تلقائيًا عند ظهوره.
 - أي ميزة جديدة فيها حركة يجب أن تتبع القاعدة نفسها. */
/* ============================================================
   ALjazeera storefront — النواة: البيانات، الحالة المحلية، البطاقات، المتجر، الرئيسية
   (من غير حسابات: السلة/المفضلة/المشاهدات كلها في localStorage على جهاز الزائر)
   ============================================================ */
(function () {
document.documentElement.classList.add("js");
var ALJ = window.ALJ = window.ALJ || {};
var B = window.ALJ_BASE || ""; // مسار فرعي عند النشر على GitHub Pages (مثال: /ALjazeera)
ALJ.B = B;
var cfg = {}, P = [], CATS = [{ slug: "all", name: "الكل", icon: "ti-layout-grid" }], TC = {}, BY = {}, LEG = {}, brs = [], TOP = {}, cnts = {}, FEAT = null;
var ST = { cart: [], fav: [], rec: [], RS: [], cmp: [] };
var $ = function (s) { return document.querySelector(s); };
var CUR = "ج.م";
var money = function (n) { return Number(n).toLocaleString("en-US") + " " + CUR; };
function esc(x) { return String(x == null ? "" : x).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
function ld(k) { try { var v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
function sv(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
function lsG(k) { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } }
function lsS(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
function dec(s) { try { return decodeURIComponent(s); } catch (e) { return s; } }
var norm = function (v) { return window.ALJSearch.norm(v); };
var cat = function (id) { return CATS.filter(function (c) { return c.slug == id; })[0]; };
var pid = function (id) { return BY[id]; };
var purl = function (p) { return B + "/product/" + p.id.split("/").map(encodeURIComponent).join("/") + "/"; };
var digits = function (s) { return String(s || "").replace(/\D/g, ""); };
// رقم واتساب المنتج/التصنيف إن وُجد، وإلا الرقم العام للمتجر
function waNum(p) {
  var n = p && p.whatsapp ? digits(p.whatsapp) : "";
  if (!n && p && p.categoryWhatsapp) n = digits(p.categoryWhatsapp);
  return n || digits(cfg.whatsapp);
}
/* رسالة واتساب للمنتج: الاسم + الكود + السعر + أهم المواصفات + الرابط */
function prodMsg(p, ask) {
  var L = [ask ? "أرغب في معرفة سعر المنتج التالي:" : p.inStock ? "أرغب في طلب المنتج التالي:" : "أرغب في معرفة موعد توفر المنتج التالي:", "", "🛍️ *" + p.name + "*", "🔖 الكود: " + p.id];
  if (p.brand) L.push("🏷️ الماركة: " + p.brand);
  if (hasPrice(p)) L.push("💰 السعر: " + money(p.price));
  var sp = (p.specs || []).filter(function (s) { return s.label != "الماركة"; }).slice(0, 5).map(function (s) { return "   • " + s.label + ": " + s.value; });
  if (sp.length) { L.push("📋 المواصفات:"); L = L.concat(sp); }
  L.push("", "🔗 " + location.origin + purl(p));
  return L.join("\n");
}
var wa = function (m, num) { return "https://wa.me/" + (num || digits(cfg.whatsapp)) + "?text=" + encodeURIComponent(m); };
var toastT;
function toast(m) { var t = $("#toast"); t.textContent = m; t.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { t.classList.remove("show"); }, 3800); }
function can(k) { var p = cfg.permissions; return !p || p[k] !== false; }
function hasPrice(p) { return can("prices") && !!(p.price && (!p.priceMode || p.priceMode.indexOf("price") > -1)); }
function badgeKind(b) { if (!b) return ""; if (/جديد|new/i.test(b)) return "new"; if (/الأكثر|الاكثر|مبيع|best/i.test(b)) return "best"; return "custom"; }
function skuOf(p) { return "ALJ-" + (p.legacyId ? String(p.legacyId).padStart(4, "0") : String(p.slug).toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-|-$/g, "")); }
function descHTML(t) {
  return esc(t || "").replace(/\[([^\[\]]+)\]\((https?:\/\/[^\s()]+)\)/g, '<a class="dl" href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\n/g, "<br>");
}

/* ---------- تجهيز البيانات ---------- */
function prep(d) {
  var cs = (d.categories || []);
  CATS = [{ slug: "all", name: "الكل", icon: "ti-layout-grid" }].concat(cs.map(function (c) { return { slug: c.slug, name: c.name, icon: c.icon || "ti-category", iconImage: c.iconImage || "", color: c.color || "#2F6FDB", tint: c.tint || "#E8F0FB", keywords: c.keywords || "", whatsapp: c.whatsapp || null }; }));
  TC = {}; CATS.slice(1).forEach(function (c) { TC[c.slug] = [c.color, c.tint]; });
  P = (d.products || []).slice(); BY = {}; LEG = {}; cnts = {}; TOP = {}; brs = [];
  P.forEach(function (p) {
    p.badgeKind = badgeKind(p.badge); p.n = +p.order || 0; p.brand = p.brand || "";
    p.specs = p.specs || []; p.images = p.images || []; p.priceMode = p.priceMode && p.priceMode.length ? p.priceMode : ["price"];
    BY[p.id] = p; if (p.legacyId) LEG[p.legacyId] = p.id;
    cnts[p.category] = (cnts[p.category] || 0) + 1;
    if (p.brand && brs.indexOf(p.brand) < 0) brs.push(p.brand);
  });
  brs.sort(function (a, b) { return a.localeCompare(b, "en"); });
  P.forEach(function (p) { if (p.inStock && hasPrice(p) && (!TOP[p.category] || p.price > TOP[p.category].price)) TOP[p.category] = p; });
  var f = (cfg.featuredProducts || []).filter(function (id) { return BY[id]; });
  FEAT = f.length ? f : null;
  window.ALJSearch.index(P, cs, cfg.brandAliases);
}
function mapId(x) { if (x == null) return null; if (typeof x == "number" || /^\d+$/.test(String(x))) return LEG[x] || null; return BY[x] ? x : null; }
function loadState() {
  var seen = {};
  ST.cart = ld("alj_cart").map(function (c) { return c && { id: mapId(c.id), q: Math.min(99, Math.max(1, Math.floor(+c.q) || 1)) }; }).filter(function (c) { if (!c || !c.id) return false; if (seen[c.id]) return false; seen[c.id] = 1; return true; });
  var sf = {}; ST.fav = ld("alj_fav").map(mapId).filter(function (id) { if (!id || sf[id]) return false; sf[id] = 1; return true; });
  var sr = {}; ST.rec = ld("alj_rec").map(mapId).filter(function (id) { if (!id || sr[id]) return false; sr[id] = 1; return true; }).slice(0, 12);
  ST.RS = ld("alj_rs").filter(function (x) { return typeof x == "string"; }).slice(0, 5);
  var sc = {}; ST.cmp = ld("alj_cmp").map(mapId).filter(function (id) { if (!id || sc[id]) return false; sc[id] = 1; return true; }).slice(0, 3);
  sv("alj_cart", ST.cart); sv("alj_fav", ST.fav);
}
function inK(p, k) {
  if (!p.inStock) return false;
  if (k.indexOf("b:") == 0) return !!p.badge && String(p.badge).trim() == k.slice(2);
  return k == "best" ? p.badgeKind == "best" : k == "new" ? p.badgeKind == "new" : k == "feat" ? (FEAT ? FEAT.indexOf(p.id) > -1 : TOP[p.category] === p) : k == "off" ? !!p.oldPrice : true;
}
var KN = { best: "الأكثر مبيعاً", "new": "وصل حديثاً", feat: "منتجات مميزة", off: "العروض" };
function kok(k) { return !!KN[k] || /^b:.+/.test(k || ""); }
function kname(k) { return KN[k] || (k || "").replace(/^b:/, ""); }

/* ---------- عناصر العرض ---------- */
function tcOf(p) { return TC[p.category] || ["#2F6FDB", "#E8F0FB"]; }
function iconOf(p) { var c = cat(p.category); return c ? c.icon : "ti-package"; }
function picInner(p) {
  var i = '<i class="ti ' + iconOf(p) + '"></i>';
  if (!p.image) return i;
  return i + '<img src="' + B + '/' + p.image.split("/").map(encodeURIComponent).join("/") + '" alt="' + esc(p.name) + '" loading="lazy" decoding="async">';
}
function stockTag(p) { return p.inStock && p.stock != null && p.stock > 0 && p.stock <= 5 ? '<span class="bd bad">باقي ' + p.stock + ' فقط</span>' : ""; }
function priceHTML(p, big) {
  var modes = p.priceMode, parts = [];
  if (can("prices") && modes.indexOf("price") > -1 && p.price) parts.push('<div class="price">' + money(p.price) + (p.oldPrice ? "<s>" + money(p.oldPrice) + "</s>" : "") + "</div>");
  if (modes.indexOf("text") > -1 && p.priceText) parts.push('<div class="ptx">' + esc(p.priceText) + "</div>");
  if (!parts.length) parts.push('<a class="ask" href="' + wa(prodMsg(p, true), waNum(p)) + '" target="_blank" rel="noopener">استفسر عن السعر</a>');
  return parts.join("");
}
function card(p) {
  var bs = "";
  if (!p.inStock) bs += '<span class="bd bad">غير متوفر</span>';
  else {
    if (p.badgeKind == "new") bs += '<span class="bd ok">' + esc(p.badge) + "</span>";
    else if (p.badgeKind == "best") bs += '<span class="bd warn">' + esc(p.badge) + "</span>";
    else if (p.badge) bs += '<span class="bd neu">' + esc(p.badge) + "</span>";
    if (p.oldPrice && p.price) bs += '<span class="bd neu">خصم ' + Math.round(100 - p.price / p.oldPrice * 100) + "%</span>";
    bs += stockTag(p);
  }
  var isf = ST.fav.indexOf(p.id) > -1, isc = ST.cmp.indexOf(p.id) > -1, t = tcOf(p), id = esc(p.id);
  if (ALJ.applyTheme) ALJ.applyTheme(p.id);
  var q = card.q ? window.ALJSearch.highlight(p.name, card.q) : esc(p.name);
  return '<article class="card" data-id="' + id + '"><div class="badges">' + bs + '</div>' +
    '<button class="heart' + (isf ? " on" : "") + '" data-f="' + id + '" aria-label="إضافة إلى المفضلة" aria-pressed="' + isf + '"><i class="ti ti-heart"></i></button>' +
    '<button class="shr" type="button" data-sh="' + id + '" aria-label="مشاركة عبر واتساب"><i class="ti ti-share-3"></i></button>' +
    '<button class="cmp' + (isc ? " on" : "") + '" type="button" data-c="' + id + '" aria-label="إضافة للمقارنة" aria-pressed="' + isc + '"><i class="ti ti-arrows-diff"></i></button>' +
    '<a class="pic' + (p.image ? " has" : "") + '" href="' + purl(p) + '" tabindex="-1" aria-hidden="true" style="--a:' + t[0] + ";--b:" + t[1] + '">' + picInner(p) + "</a>" +
    '<div class="meta">' + esc(p.brand) + '</div><h3><a href="' + purl(p) + '">' + q + "</a></h3>" + priceHTML(p) +
    '<div class="acts"><button class="btn add" data-a="' + id + '"' + (p.inStock ? "" : " disabled") + '><span class="n"><i class="ti ti-shopping-bag"></i>أضف للسلة</span><span class="y"><i class="ti ti-check"></i>تمت الإضافة</span></button>' +
    '<a class="btn now" href="' + wa(prodMsg(p), waNum(p)) + '" target="_blank" rel="noopener" aria-label="اطلب عبر واتساب"><i class="ti ti-brand-whatsapp"></i></a></div></article>';
}
// صور المنتج: إن فشل تحميل الصورة نعود إلى الأيقونة بهدوء
document.addEventListener("error", function (e) {
  var t = e.target;
  if (t && t.tagName == "IMG" && t.closest && t.closest(".pic,.lp,.sgp,.cmi,.gt")) { var b = t.closest(".pic,.lp,.sgp,.cmi,.gt"); t.remove(); b.classList.remove("has"); b.classList.add("noimg"); }
}, true);

/* ---------- المفضلة والسلة والمقارنة ---------- */
function view(id) { ST.rec = [id].concat(ST.rec.filter(function (x) { return x != id; })).slice(0, 12); sv("alj_rec", ST.rec); }
function toggleFav(id) { if (!can("favorites")) { toast("المفضلة متوقفة مؤقتًا"); return; } var i = ST.fav.indexOf(id); i > -1 ? ST.fav.splice(i, 1) : ST.fav.push(id); sv("alj_fav", ST.fav); syncHearts(); cnt(); }
function syncHearts() { document.querySelectorAll(".heart").forEach(function (h) { var o = ST.fav.indexOf(h.dataset.f) > -1; h.classList.toggle("on", o); h.setAttribute("aria-pressed", o); }); }
function addCart(id, q) {
  var p = pid(id); if (!p) return false;
  if (!can("cart")) { toast("إضافة المنتجات إلى السلة متوقفة مؤقتًا"); return false; }
  if (!p.inStock) { toast("هذا المنتج غير متوفر حاليًا"); return false; }
  var it = ST.cart.filter(function (c) { return c.id == id; })[0];
  it ? it.q = Math.min(99, it.q + (q || 1)) : ST.cart.push({ id: id, q: Math.min(99, q || 1) });
  sv("alj_cart", ST.cart); cnt(1); return true;
}
function cnt(pop) {
  var n = ST.cart.reduce(function (s, c) { return s + c.q; }, 0);
  ["#cc", "#cc2"].forEach(function (x) { $(x).textContent = n; $(x).classList.toggle("z", !n); });
  $("#fc").textContent = ST.fav.length; $("#fc").classList.toggle("z", !ST.fav.length);
  if (pop) ["#cc", "#cc2"].forEach(function (x) { $(x).classList.remove("pop"); void $(x).offsetWidth; $(x).classList.add("pop"); });
}
function toggleCmp(id) {
  if (!can("compare")) { toast("المقارنة متوقفة مؤقتًا"); return; }
  var i = ST.cmp.indexOf(id);
  if (i > -1) ST.cmp.splice(i, 1);
  else { if (ST.cmp.length >= 3) { toast("تقدر تقارن حتى 3 منتجات فقط"); return; } ST.cmp.push(id); }
  sv("alj_cmp", ST.cmp); cmpUI();
}
function cmpUI() {
  var n = ST.cmp.length;
  $("#cmpbar").hidden = !n; $("#cmpn").textContent = n;
  document.body.classList.toggle("hascmp", !!n);
  document.querySelectorAll(".cmp").forEach(function (b) { var o = ST.cmp.indexOf(b.dataset.c) > -1; b.classList.toggle("on", o); b.setAttribute("aria-pressed", o); });
}
function share(id) {
  var p = pid(id), l = location.origin + purl(p), t = "شاهد هذا المنتج من " + (cfg.siteName || "ALjazeera") + ":\n" + p.name + (hasPrice(p) ? " - " + money(p.price) : "") + "\n" + l, u = "https://wa.me/?text=" + encodeURIComponent(t);
  view(id);
  if (navigator.share && matchMedia("(pointer:coarse)").matches) { navigator.share({ title: p.name, text: p.name + (hasPrice(p) ? " - " + money(p.price) : ""), url: l }).catch(function () { }); return; }
  var w = window.open(u, "_blank", "noopener"); if (!w) location.href = u;
}
function copyLink(id) {
  var l = location.origin + purl(pid(id));
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(l).then(function () { toast("تم نسخ رابط المنتج ✓"); }, function () { toast("تعذر النسخ، انسخ الرابط من شريط العنوان"); });
  else toast("تعذر النسخ، انسخ الرابط من شريط العنوان");
}
function gclick(e) {
  var c0 = e.target.closest(".card");
  if (c0 && c0.dataset.id && !e.target.closest("button,a,input,select,textarea,.heart,.shr,.cmp,.add")) { var pp = pid(c0.dataset.id); if (pp) { view(pp.id); nav(purl(pp)); return; } }
  var h = e.target.closest(".heart"), a = e.target.closest(".add"), sh = e.target.closest(".shr[data-sh]"), cm = e.target.closest(".cmp"), o = e.target.closest(".now,.ask"), cd = e.target.closest(".card");
  if (sh) { share(sh.dataset.sh); return; }
  if (cm) { toggleCmp(cm.dataset.c); return; }
  if ((h || a || o) && cd) view(cd.dataset.id);
  if (h) toggleFav(h.dataset.f);
  if (a && !a.disabled) { if (addCart(a.dataset.a, 1)) { a.classList.add("done"); setTimeout(function () { a.classList.remove("done"); }, 1500); } }
}

/* ---------- المتجر: الفلاتر والبحث ---------- */
var D = { c: "all", k: "", q: "", b: "", pf: "", pt: "", st: false, so: "new", cs: "", bs: "" }, A = JSON.parse(JSON.stringify(D)), N = 12;
function resetA() { A = JSON.parse(JSON.stringify(D)); N = 12; }
function openCat(id) { resetA(); A.c = id; go(); }
function go() { nav(urlFromA()); }
function buildCats() {
  $("#cats").innerHTML = '<a class="tl all" href="' + B + '/store/" data-c="all" style="--i:0"><i class="ti ti-layout-grid"></i><span class="tn"><b>كل المنتجات</b><small>' + P.length + ' منتج</small></span></a>' +
    CATS.slice(1).map(function (c, k) { var t = TC[c.slug]; return '<a class="tl" href="' + B + '/store/' + encodeURIComponent(c.slug) + '/" data-c="' + esc(c.slug) + '" style="--i:' + (k + 1) + ";--a:" + t[0] + ";--b:" + t[1] + '">' + (c.iconImage ? '<img class="ci" src="' + B + '/' + esc(c.iconImage) + '" alt="" loading="lazy" decoding="async">' : '<i class="ti ' + esc(c.icon) + '"></i>') + '<span class="tn"><b>' + esc(c.name) + "</b><small>" + (cnts[c.slug] || 0) + " منتج</small></span></a>"; }).join("");
  $("#br").innerHTML = '<option value="">كل الماركات</option>' + brs.map(function (b) { return "<option>" + esc(b) + "</option>"; }).join("");
}
/* تصنيفات/شارات متعددة (اتحاد): تستخدمها أقسام الرئيسية عند «عرض المزيد» */
function inSets(p) {
  if (!A.cs && !A.bs) return true;
  var cs = A.cs ? A.cs.split(",") : [], bs = A.bs ? A.bs.split(",") : [];
  return cs.indexOf(p.category) > -1 || (!!p.badge && bs.indexOf(String(p.badge).trim()) > -1);
}
function list() {
  var QQ = A.q ? window.ALJSearch.qw(A.q) : null, S = {}; if (QQ && !QQ.length) QQ = null;
  var r = P.filter(function (p) {
    return (A.c == "all" || p.category == A.c) && inSets(p) && (!A.b || p.brand == A.b) && (!A.st || p.inStock) && (!A.pf || (p.price && p.price >= +A.pf)) && (!A.pt || (p.price && p.price <= +A.pt)) && (!A.k || inK(p, A.k)) && (!QQ || (S[p.id] = window.ALJSearch.score(p, QQ)) > 0);
  });
  if (A.so == "lo") r.sort(function (a, b) { return (a.price || 9e9) - (b.price || 9e9); });
  else if (A.so == "hi") r.sort(function (a, b) { return (b.price || 0) - (a.price || 0); });
  else if (QQ) r.sort(function (a, b) { return S[b.id] - S[a.id] || b.n - a.n; });
  else r.sort(function (a, b) { return b.n - a.n || a.name.localeCompare(b.name, "ar"); });
  return r;
}
function syncUI() { $("#br").value = A.b; $("#pf").value = A.pf; $("#pt").value = A.pt; $("#kk").value = A.k; $("#so").value = A.so; $("#st").checked = A.st; $("#q").value = A.q; }
function nFil() { return (A.cs || A.bs ? 1 : 0) + (A.c != "all" ? 1 : 0) + (A.b ? 1 : 0) + ((A.pf || A.pt) ? 1 : 0) + (A.k ? 1 : 0) + (A.st ? 1 : 0) + (A.so != "new" ? 1 : 0); }
function setsLabel() {
  var n = (A.cs ? A.cs.split(",").map(function (s) { var c = cat(s); return c ? c.name : s; }) : []).concat(A.bs ? A.bs.split(",") : []);
  return n.join(" • ");
}
function chips() {
  var h = "", x = function (k, t) { h += '<button type="button" data-x="' + k + '">' + t + '<i class="ti ti-x"></i></button>'; };
  if (A.q) x("q", "بحث: " + esc(A.q)); if (A.c != "all") x("c", "التصنيف: " + esc(cat(A.c).name)); if (A.cs || A.bs) x("sets", esc(setsLabel())); if (A.b) x("b", esc(A.b));
  if (A.pf || A.pt) x("p", "السعر: " + esc(A.pf || 0) + " - " + esc(A.pt || "∞")); if (A.k) x("k", kname(A.k)); if (A.st) x("st", "المتوفر فقط");
  if (A.so != "new") x("so", A.so == "lo" ? "الأقل سعراً" : "الأعلى سعراً");
  $("#act").innerHTML = h; var n = nFil(); $("#fn").textContent = n; $("#fn").classList.toggle("z", !n);
}
$("#act").onclick = function (e) { var b = e.target.closest("[data-x]"); if (!b) return; var k = b.dataset.x; if (k == "p") { A.pf = ""; A.pt = ""; } else if (k == "sets") { A.cs = ""; A.bs = ""; } else A[k] = D[k]; N = 12; draw(); };
// مطابقة مرنة (OR) بنفس الفلاتر غير النصية: تُعرض تحت عنوان «نتائج قريبة» بدل صفحة فاضية
function nearList(q) {
  if (!q || !can("search")) return [];
  var pool = P.filter(function (p) {
    return (A.c == "all" || p.category == A.c) && inSets(p) && (!A.b || p.brand == A.b) && (!A.st || p.inStock) &&
      (!A.pf || (p.price && p.price >= +A.pf)) && (!A.pt || (p.price && p.price <= +A.pt)) && (!A.k || inK(p, A.k));
  });
  return window.ALJSearch.relaxed ? window.ALJSearch.relaxed(pool, q) : [];
}
function draw() {
  var r = list(); syncUI(); card.q = A.q && A.q.charAt(0) != "#" ? A.q : "";
  var rel = !r.length && A.q ? nearList(A.q) : [], html;
  if (r.length) html = r.slice(0, N).map(card).join("");
  else if (rel.length) {
    card.q = A.q;
    html = '<div class="nearh"><i class="ti ti-zoom-question"></i><b>نتائج قريبة</b><span>مفيش نتائج مطابقة لكل كلمات البحث، دي أقرب المنتجات لـ «' + esc(A.q) + '»</span></div>' +
      rel.slice(0, N).map(card).join("") +
      '<div class="empty" style="grid-column:1/-1"><p>لو مش لاقي اللي بتدور عليه، كلّمنا على واتساب ونوفّره لك.</p>' + dymHtml(r) + '<button class="btn b2" type="button" id="clr">مسح البحث والفلاتر</button></div>';
    card.q = "";
  } else html = '<div class="empty"><i class="ti ti-search" style="font-size:32px"></i><p>لا توجد نتائج مطابقة. جرّب كلمة أخرى أو استفسر عبر واتساب.</p>' + dymHtml(r) + '<button class="btn b2" type="button" id="clr">مسح البحث والفلاتر</button></div>';
  $("#gd").innerHTML = html;
  card.q = "";
  $("#mo").style.display = r.length > N ? "inline-flex" : "none"; $("#rc").textContent = r.length + " منتج";
  $("#stt").textContent = A.c != "all" ? cat(A.c).name : "كل المنتجات";
  $("#catl").innerHTML = CATS.map(function (c) { var t = TC[c.slug] || ["#2F6FDB", "#E8F0FB"], on = A.c == c.slug; return '<button type="button" class="ci' + (on ? " on" : "") + '" data-c="' + esc(c.slug) + '" role="radio" aria-checked="' + on + '" style="--a:' + t[0] + ";--b:" + t[1] + '"><i class="ti ' + esc(c.icon) + '"></i><span>' + esc(c.name) + "</span><em>" + (c.slug == "all" ? P.length : (cnts[c.slug] || 0)) + "</em></button>"; }).join("");
  htags(r); chips(); try { history.replaceState(null, "", urlFromA()); } catch (e) { }
}
$("#catl").onclick = function (e) { var b = e.target.closest("[data-c]"); if (b) applyForm(false, b.dataset.c); };
$("#gd").onclick = function (e) {
  var dy = e.target.closest("[data-dy]"); if (dy) { doSearch(dy.dataset.dy, 1); return; }
  if (e.target.closest("#clr")) { var c = A.c; resetA(); A.c = c; draw(); return; }
  gclick(e);
};
$("#mo").onclick = function () { var r = list(), f = N; N += 12; card.q = A.q && A.q.charAt(0) != "#" ? A.q : ""; $("#gd").insertAdjacentHTML("beforeend", r.slice(f, N).map(card).join("")); card.q = ""; $("#mo").style.display = r.length > N ? "inline-flex" : "none"; };
function doSearch(v, fresh) {
  if (!can("search")) { toast("البحث متوقف مؤقتًا"); return; }
  if (fresh) resetA(); A.q = v.trim(); N = 12; $("#q").value = A.q; sgHide();
  if (A.q) { ST.RS = [A.q].concat(ST.RS.filter(function (x) { return x != A.q; })).slice(0, 5); sv("alj_rs", ST.RS); }
  nav(urlFromA());
}
$("#hs").onsubmit = function (e) { e.preventDefault(); doSearch($("#q").value); document.activeElement.blur(); };
function dymHtml(r) { if (r.length || !A.q) return ""; var d = window.ALJSearch.dym(A.q);
  if (d) return '<p>هل تقصد: <button class="dyb" type="button" data-dy="' + esc(d) + '">' + esc(d) + "</button> ؟</p>";
  // اقتراحات من أسماء الماركات وكلمات المنتجات فقط — أسماء التصنيفات لا تظهر هنا
  var sg = brs.slice(0, 5).concat(POP).filter(function (x, i, l) { return x && l.indexOf(x) == i; }).slice(0, 8);
  return "<p>جرّب البحث عن:</p><p>" + sg.map(function (x) { return '<button class="dyb" type="button" data-dy="' + esc(x) + '">' + esc(x) + "</button> "; }).join("") + "</p>"; }
function htFilter(list) {
  var h = cfg.hashtags || {}, hid = (h.hidden || []).map(String), ord = (h.order || []).map(String);
  return list.filter(function (t) { return hid.indexOf(t) < 0; }).sort(function (x, y) { var i = ord.indexOf(x), j = ord.indexOf(y); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j); });
}
// شارة هاشتاج: عزل ثنائي الاتجاه حتى لا تظهر «HP#» مقلوبة داخل صفحة عربية
function tagHTML(t, withSpan) {
  var s = String(t == null ? "" : t);
  // وسوم لاتينية: عزل LTR حتى لا تنقلب إلى «HP#» داخل صفحة عربية. العربية تبقى كما كانت بالضبط.
  if (/[A-Za-z]/.test(s) && !/[\u0600-\u06FF]/.test(s)) return '<bdi class="tg ltr" dir="ltr"><span>#</span>' + esc(s) + "</bdi>";
  return (withSpan ? "<span>#</span>" : "#") + esc(s);
}
function htags(r) {
  var el = $("#htg"), c = {}; if (r.length < 2) { el.innerHTML = ""; return; }
  r.forEach(function (p) { p.ht.forEach(function (t) { c[t] = (c[t] || 0) + 1; }); });
  var cur = norm((A.q || "").replace(/^#/, "")).replace(/_/g, " "), o = Object.keys(c).filter(function (t) { return c[t] < r.length || r.length < 4; }).sort(function (a, b) { return c[b] - c[a]; }); o = htFilter(o).slice(0, 10);
  el.innerHTML = o.map(function (t) { return '<button type="button"' + (norm(t.replace(/_/g, " ")) == cur ? ' class="on"' : "") + ' data-ht="' + esc(t) + '">' + tagHTML(t, 1) + "</button>"; }).join("");
}
$("#htg").onclick = function (e) { var b = e.target.closest("[data-ht]"); if (!b) return; A.q = b.classList.contains("on") ? "" : "#" + b.dataset.ht; N = 12; $("#q").value = A.q; draw(); };

/* اقتراحات البحث */
var POP = ["ماوس", "شاحن", "SSD", "كيبورد", "سماعة", "رام", "فلاشة", "حقيبة"], sgI = -1, sgT, sgY = 0, sgT0 = 0;
function sgPos() { var s = $("#sg"); if (matchMedia("(min-width:1025px)").matches) { var r = $("#q").getBoundingClientRect(), h = $(".hrow").getBoundingClientRect(); s.style.left = (r.left - h.left) + "px"; s.style.right = "auto"; s.style.width = r.width + "px"; } else { s.style.left = s.style.right = s.style.width = ""; } }
function sgHide() { var s = $("#sg"); s.hidden = true; s.innerHTML = ""; sgI = -1; }
function sgShow() {
  var s = $("#sg"), v = $("#q").value.trim(), h = "";
  if (!v) {
    if (ST.RS.length) h += '<h5>بحثت عنه مؤخراً</h5><div class="chp">' + ST.RS.map(function (x) { return '<span class="cp" data-w="' + esc(x) + '"><i class="ti ti-history"></i>' + esc(x) + "</span>"; }).join("") + '<span class="cp x" data-rsc="1">مسح</span></div>';
    h += "<h5>الأكثر بحثاً</h5><div class=\"chp\">" + POP.map(function (x) { return '<span class="cp" data-w="' + x + '">' + x + "</span>"; }).join("") + "</div>";
  } else {
    var QQ = window.ALJSearch.qw(v), L = [];
    if (QQ.length) L = P.map(function (p) { return [p, window.ALJSearch.score(p, QQ)]; }).filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1] || b[0].n - a[0].n; }).slice(0, 6);
    if (L.length) h = L.map(function (x) { var p = x[0], t = tcOf(p); return '<div class="sgi" role="option" data-s="' + esc(p.id) + '" style="--a:' + t[0] + ";--b:" + t[1] + '"><span class="sgp' + (p.image ? " has" : "") + '">' + picInner(p) + '</span><span class="sgn"><b>' + esc(p.name) + "</b><small>" + esc(p.brand) + " · " + (hasPrice(p) ? money(p.price) : "استفسر عن السعر") + "</small></span></div>"; }).join("") + '<div class="sgi" role="option" data-all="1"><i class="ti ti-search"></i><span>عرض كل النتائج لـ «' + esc(v) + "»</span></div>";
    else { var d = window.ALJSearch.dym(v); h = d ? '<h5>هل تقصد؟</h5><div class="chp"><span class="cp" data-w="' + esc(d) + '">' + esc(d) + "</span></div>" : "<h5>لا توجد اقتراحات. اضغط بحث للمتابعة.</h5>"; }
  }
  s.innerHTML = h; s.hidden = !h; sgI = -1; if (h) { sgPos(); sgY = scrollY; sgT0 = Date.now(); }
}
$("#q").addEventListener("input", function () { clearTimeout(sgT); sgT = setTimeout(sgShow, 120); });
$("#q").addEventListener("focus", sgShow);
$("#q").addEventListener("blur", function () { setTimeout(sgHide, 200); });
$("#q").addEventListener("keydown", function (e) {
  var it = $("#sg").querySelectorAll(".sgi"); if (!it.length) return;
  if (e.key == "ArrowDown" || e.key == "ArrowUp") { e.preventDefault(); if (it[sgI]) it[sgI].classList.remove("on"); sgI = e.key == "ArrowDown" ? (sgI + 1) % it.length : (sgI <= 0 ? it.length - 1 : sgI - 1); it[sgI].classList.add("on"); }
  else if (e.key == "Enter" && sgI > -1) { e.preventDefault(); it[sgI].click(); }
});
$("#sg").addEventListener("pointerdown", function (e) { e.preventDefault(); });
addEventListener("scroll", function () { if ($("#sg").hidden) return; if (Date.now() - sgT0 < 250) { sgY = scrollY; return; } if (Math.abs(scrollY - sgY) > 12) { sgHide(); if (document.activeElement === $("#q")) $("#q").blur(); } }, { passive: true });
addEventListener("resize", function () { if (!$("#sg").hidden) sgPos(); });
document.addEventListener("pointerdown", function (e) { if (!e.target.closest("#hs,#sg")) sgHide(); });
$("#sg").addEventListener("click", function (e) {
  var t = e.target.closest("[data-s],[data-w],[data-all],[data-rsc]"); if (!t) return;
  if (t.dataset.rsc) { ST.RS = []; sv("alj_rs", ST.RS); sgShow(); return; }
  if (t.dataset.s) { sgHide(); nav(purl(pid(t.dataset.s))); } else if (t.dataset.all) doSearch($("#q").value); else doSearch(t.dataset.w, 1);
  document.activeElement.blur();
});
function applyForm(close, cid) {
  A.b = $("#br").value; A.pf = $("#pf").value; A.pt = $("#pt").value; A.k = $("#kk").value; A.so = $("#so").value; A.st = $("#st").checked;
  if (A.pf && A.pt && +A.pf > +A.pt) { var s_ = A.pf; A.pf = A.pt; A.pt = s_; }
  if (cid) A.c = cid; N = 12; draw();
  if (close) { document.body.classList.remove("fo"); if (matchMedia("(max-width:1024px)").matches) scrollTo({ top: 0 }); }
}
$("#ff").onsubmit = function (e) { e.preventDefault(); applyForm(true); };
$("#rs").onclick = function () { A.b = A.pf = A.pt = A.k = ""; A.c = "all"; A.st = false; A.so = "new"; N = 12; draw(); document.body.classList.remove("fo"); };
$("#fb").onclick = function () { document.body.classList.add("fo"); };
$("#sx").onclick = $("#ov2").onclick = function () { document.body.classList.remove("fo"); syncUI(); };

/* ---------- الرئيسية: الأشرطة ---------- */
/* ---------- أقسام الصفحة الرئيسية (تتحكم فيها لوحة الإدارة: data/config.json ← home.sections) ---------- */
var DEF_SECS = [{ id: "rec", type: "rec", title: "شاهدته مؤخراً" }, { id: "best", type: "best", title: "الأكثر مبيعاً" }, { id: "new", type: "new", title: "وصل حديثاً" }, { id: "feat", type: "feat", title: "منتجات مميزة" }, { id: "off", type: "off", title: "العروض" }];
var HS = [], hsSig = "";
function homeSecs() {
  var h = cfg.home || {}, l = Array.isArray(h.sections) && h.sections.length ? h.sections : DEF_SECS, seen = {};
  return l.filter(function (s) { return s && s.id && s.enabled !== false; }).map(function (s) {
    var id = String(s.id).replace(/[^\w-]/g, "") || "s"; if (seen[id]) id += "-" + (Object.keys(seen).length + 1); seen[id] = 1;
    return { id: id, type: s.type || "all", title: String(s.title || KN[s.type] || "قسم"), value: s.value, cats: Array.isArray(s.categories) ? s.categories.map(String) : [], bds: Array.isArray(s.badges) ? s.badges.map(String) : [], limit: Math.max(2, Math.min(10, +s.limit || 10)) };
  });
}
/* صف عشوائي: منتجات من تصنيفات و/أو شارات مختارة (أو كل المنتجات) يتبدّل ترتيبها كل يوم */
function seedRand(str) { var h = 1779033703 ^ str.length; for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; } return function () { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function dayKey() { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); }
function randomPool(s) { return P.filter(function (p) { return p.inStock && (!s.cats.length && !s.bds.length ? true : s.cats.indexOf(p.category) > -1 || (!!p.badge && s.bds.indexOf(String(p.badge).trim()) > -1)); }); }
function secLink(s) {
  if (s.type == "random") { var q = []; if (s.cats.length) q.push("cats=" + encodeURIComponent(s.cats.join(","))); if (s.bds.length) q.push("badges=" + encodeURIComponent(s.bds.join(","))); return B + "/store/" + (q.length ? "?" + q.join("&") : ""); }
  if (s.type == "category" && cat(s.value)) return B + "/store/" + encodeURIComponent(s.value) + "/";
  if (s.type == "badge" && s.value) return B + "/store/?k=" + encodeURIComponent("b:" + s.value);
  if (KN[s.type]) return B + "/store/?k=" + s.type;
  return B + "/store/";
}
function secList(s) {
  var L, v = s.value;
  if (s.type == "random") { var pool = randomPool(s), rnd = seedRand(dayKey() + "|" + s.id); L = pool.map(function (p) { return [rnd(), p]; }).sort(function (x, y) { return x[0] - y[0]; }).map(function (x) { return x[1]; }); }
  else if (s.type == "badge") L = P.filter(function (p) { return p.inStock && !!p.badge && String(p.badge).trim() == String(v).trim(); });
  else if (s.type == "category") L = P.filter(function (p) { return p.inStock && p.category == v; });
  else if (s.type == "ids") L = (Array.isArray(v) ? v : []).map(pid).filter(Boolean);
  else if (s.type == "latest" || s.type == "all") L = P.filter(function (p) { return p.inStock; });
  else { L = P.filter(function (p) { return inK(p, s.type); }); if (s.type == "feat" && FEAT) L.sort(function (a, b) { return FEAT.indexOf(a.id) - FEAT.indexOf(b.id); }); }
  return L.slice(0, s.limit);
}
function secBy(id) { return HS.filter(function (s) { return s.id == id; })[0]; }
var RVIO = null;
function reveal(root) {
  var els = root.querySelectorAll("section");
  if (!window.IntersectionObserver) { [].forEach.call(els, function (x) { x.classList.add("rv", "in"); }); return; }
  RVIO = RVIO || new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); RVIO.unobserve(e.target); } }); }, { threshold: .06 });
  [].forEach.call(els, function (x) { x.classList.add("rv"); RVIO.observe(x); });
}
function buildHome() {
  var host = $("#hsec"); if (!host) return;
  var secs = homeSecs(), sig = JSON.stringify(secs.map(function (s) { return [s.id, s.type, s.title, s.value, s.limit, s.cats, s.bds]; }));
  if (sig == hsSig) return; hsSig = sig; HS = secs;
  host.innerHTML = secs.map(function (s) {
    var more = s.type == "rec" ? '<button class="vm" type="button" data-clr="1"><i class="ti ti-trash"></i>مسح</button>' : '<a class="vm" href="' + esc(secLink(s)) + '">عرض المزيد<i class="ti ti-arrow-left"></i></a>';
    return '<section id="s-' + s.id + '"' + (s.type == "rec" ? " hidden" : "") + '><div class="wrap"><div class="sh"><h2 class="t">' + esc(s.title) + '</h2><div class="ra">' + more + '<button class="rb" data-d="1" aria-label="السابق"><i class="ti ti-chevron-right"></i></button><button class="rb" data-d="-1" aria-label="التالي"><i class="ti ti-chevron-left"></i></button></div></div><div class="rs" id="r-' + s.id + '"></div></div></section>';
  }).join("");
  bindRails(host); reveal(host);
}
function railS(s) { var r = $("#r-" + s.id); if (!r) return; var L = secList(s); r.innerHTML = L.map(card).join(""); [].forEach.call(r.children, function (c, i) { c.style.animationDelay = i * 50 + "ms"; }); r.closest("section").hidden = !L.length; arr(r); }
function railK(k) { var x = secBy(k); if (x) railS(x); }
var ro = window.IntersectionObserver && new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { ro.unobserve(e.target); railK(e.target.id.slice(2)); } }); }, { rootMargin: "500px 0px" });
function rails() { HS.forEach(function (s) { if (s.type == "rec") return; var r = $("#r-" + s.id); if (!r) return; if (ro) ro.observe(r); else railS(s); }); }
function recRail() { var r = $("#r-rec"); if (!r) return; var L = ST.rec.map(pid).filter(Boolean).slice(0, 12); r.innerHTML = L.map(card).join(""); r.closest("section").hidden = !L.length; r.scrollLeft = 0; arr(r); }
function arr(r) { var b = r.parentNode.querySelectorAll(".rb"), sl = Math.abs(r.scrollLeft), m = r.scrollWidth - r.clientWidth; if (b.length > 1) { b[0].disabled = sl < 4; b[1].disabled = sl > m - 4; } }
function stop(r){if(r._a){cancelAnimationFrame(r._a);r._a=0}}
function glide(r,d){stop(r);var f=r.scrollLeft,t=f+d,T=performance.now(),Z=700;(function st(n){var k=Math.min(1,(n-T)/Z),e=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;r.scrollLeft=f+(t-f)*e;r._a=k<1?requestAnimationFrame(st):0})(T)}
function bindRails(root) {
root.querySelectorAll(".rs").forEach(function (r) { if (r._b) return; r._b = 1; r.onclick = gclick; r.onscroll = function () { arr(r); }; });
root.querySelectorAll(".ra").forEach(function(a){a.onclick=function(e){var v=e.target.closest(".vm");if(v){if(v.dataset.clr){ST.rec=[];sv("alj_rec",ST.rec);recRail();return}return}var b=e.target.closest(".rb");if(!b)return;var r=a.closest(".wrap").querySelector(".rs");glide(r,+b.dataset.d*r.clientWidth*.8)}});
/* سحب بالماوس: لا يعطّل الأزرار إلا بعد تحرك فعلي (إصلاح زر السلة على الكمبيوتر) */
root.querySelectorAll(".rs").forEach(function(r){if(r._d)return;r._d=1;var dn=0,sx,sl,mv=0,lx,lt,vx=0;
r.addEventListener("pointerdown",function(e){if(e.pointerType!="mouse"||e.button)return;stop(r);dn=1;mv=0;sx=lx=e.clientX;sl=r.scrollLeft;lt=performance.now();vx=0});
addEventListener("pointermove",function(e){if(!dn)return;var dx=e.clientX-sx,t=performance.now();mv=Math.max(mv,Math.abs(dx));if(mv<=5)return;r.classList.add("dg");r.scrollLeft=sl-dx;vx=.8*vx+.2*((lx-e.clientX)/(t-lt||1));lx=e.clientX;lt=t});
addEventListener("pointerup",function(){if(!dn)return;dn=0;r.classList.remove("dg");(function m(){if(Math.abs(vx)<.03)return;r.scrollLeft+=vx*16;vx*=.94;r._a=requestAnimationFrame(m)})()});
r.addEventListener("click",function(e){if(mv>5){e.preventDefault();e.stopPropagation();mv=0}},true)});

}
bindRails(document);
addEventListener("resize",function(){document.querySelectorAll(".rs").forEach(arr)});

/* ---------- نافذة عامة + المقارنة + التكبير ---------- */
var mdlLast = null; // العنصر الذي فُتحت منه النافذة (لإعادة التركيز إليه عند الإغلاق)
function focusables(root) {
  return [].filter.call(root.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'), function (e) { return e.offsetWidth || e.offsetHeight || e.getClientRects().length; });
}
function openModal(html, cls) {
  var m = $("#mdl");
  if (m.hidden) mdlLast = document.activeElement; // نتذكر المشغّل قبل الفتح فقط
  $("#mdb").innerHTML = html; $("#mdb").className = "mdb " + (cls || ""); m.hidden = false; document.body.classList.add("mo");
  var f = focusables($("#mdb"))[0] || $("#mdb");
  try { f.focus({ preventScroll: true }); } catch (e) { }
}
var cmpOpen = false;
function closeModal() {
  var m = $("#mdl"); if (m.hidden) return;
  m.hidden = true; $("#mdb").innerHTML = ""; document.body.classList.remove("mo");
  if (cmpOpen) { cmpOpen = false; ST.cmp = []; sv("alj_cmp", ST.cmp); cmpUI(); }
  // إعادة التركيز إلى المشغّل (أو المحتوى) حتى لا يضيع مكان المستخدم بلوحة المفاتيح
  var back = mdlLast && document.contains(mdlLast) ? mdlLast : $("#top");
  mdlLast = null;
  try { if (back) back.focus({ preventScroll: true }); } catch (e) { }
}
$("#mdl").addEventListener("click", function (e) { if (e.target.id == "mdl" || e.target.closest("[data-mclose]")) closeModal(); });
// حصر التركيز داخل النافذة (Tab / Shift+Tab) — مع بقاء Escape للإغلاق
$("#mdl").addEventListener("keydown", function (e) {
  if (e.key !== "Tab" || $("#mdl").hidden) return;
  var f = focusables($("#mdb")); if (!f.length) { e.preventDefault(); $("#mdb").focus(); return; }
  var first = f[0], last = f[f.length - 1], cur = document.activeElement;
  if (e.shiftKey) { if (cur === first || !$("#mdb").contains(cur)) { e.preventDefault(); last.focus(); } }
  else if (cur === last || !$("#mdb").contains(cur)) { e.preventDefault(); first.focus(); }
});
function openCompare() {
  var L = ST.cmp.map(pid).filter(Boolean);
  if (L.length < 2) { toast("اختر منتجين على الأقل للمقارنة"); return; }
  var labels = [], nl = function (x) { return String(x || "").replace(/[\u064B-\u0652\u0640]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\s+/g, " ").trim().toLowerCase(); }, shown = {};
  L.forEach(function (p) { p.specs.forEach(function (s) { var k = nl(s.label); if (!shown[k]) { shown[k] = s.label; labels.push(s.label); } }); });
  var h = '<div class="mdh"><h2>مقارنة المنتجات</h2><button type="button" data-mclose aria-label="إغلاق"><i class="ti ti-x"></i></button></div><div class="cmpw"><table class="cmpt"><tbody>';
  h += "<tr><th></th>" + L.map(function (p) { var t = tcOf(p); return '<td><div class="cmi' + (p.image ? " has" : "") + '" style="--a:' + t[0] + ";--b:" + t[1] + '">' + picInner(p) + '</div><a href="' + purl(p) + '" data-mclose><b>' + esc(p.name) + '</b></a><button type="button" class="cmrm" data-cr="' + esc(p.id) + '">إزالة</button></td>'; }).join("") + "</tr>";
  h += "<tr><th>السعر</th>" + L.map(function (p) { return "<td>" + (hasPrice(p) ? "<b>" + money(p.price) + "</b>" : "استفسر") + "</td>"; }).join("") + "</tr>";
  h += "<tr><th>الماركة</th>" + L.map(function (p) { return "<td>" + (esc(p.brand) || "—") + "</td>"; }).join("") + "</tr>";
  h += "<tr><th>التوفر</th>" + L.map(function (p) { return "<td>" + (p.inStock ? "متوفر" : "غير متوفر") + "</td>"; }).join("") + "</tr>";
  labels.forEach(function (lb) { if (lb == "الماركة") return; h += "<tr><th>" + esc(lb) + "</th>" + L.map(function (p) { var s = p.specs.filter(function (x) { return nl(x.label) == nl(lb); })[0]; return "<td>" + (s ? esc(s.value) : "—") + "</td>"; }).join("") + "</tr>"; });
  h += "</tbody></table></div>";
  openModal(h, "wide"); cmpOpen = true;
}
$("#cmpgo").onclick = openCompare;
$("#cmpx").onclick = function () { ST.cmp = []; sv("alj_cmp", ST.cmp); cmpUI(); };
$("#mdb").addEventListener("click", function (e) { var r = e.target.closest("[data-cr]"); if (r) { toggleCmp(r.dataset.cr); if (ST.cmp.length > 1) openCompare(); else closeModal(); } });

/* ---------- صفحة المنتج ---------- */
// تفاصيل المنتج (وصف/مواصفات/صور/تنسيق) تُحمَّل من حمولة تصنيفه مرة واحدة لكل تصنيف في الجلسة
function ensureFull(id, cb) {
  var p = pid(id); if (!p) return cb(null);
  if (p.full) return cb(p);
  var fn = window.ALJ_CAT_READY;
  if (!fn) return cb(p);
  fn(p.category).then(function (j) {
    (j && j.products || []).forEach(function (f) {
      var t = BY[f.id]; if (!t) return;
      Object.keys(f).forEach(function (k) { t[k] = f[k]; });
      t.full = 1;
    });
    cb(BY[id] || p);
  }).catch(function () { cb(p); }); // فشل التحميل: نعرض ما في الفهرس الخفيف بدل صفحة فارغة
}
var prodReq = 0;
function renderProduct(id) {
  var n = ++prodReq;
  ensureFull(id, function (p) { if (n === prodReq && p) prod(p); });
}
var pg = { id: null, i: 0 };
function bdgs(p) {
  if (!p.inStock) return '<span class="bd bad">غير متوفر</span>';
  var b = '<span class="bd ok live">متوفر</span>';
  if (p.badge) b += '<span class="bd warn">' + esc(p.badge) + "</span>";
  if (p.oldPrice && p.price) b += '<span class="bd neu">خصم ' + Math.round(100 - p.price / p.oldPrice * 100) + "%</span>";
  return b + stockTag(p);
}
function imgSrc(s) { return B + "/" + s.split("/").map(encodeURIComponent).join("/"); }
function galIdx() { var g = $("#gt"); if (!g || !g.clientWidth) return 0; return Math.round(Math.abs(g.scrollLeft) / g.clientWidth); }
function galTo(i) { var g = $("#gt"); if (!g) return; var n = g.children.length; i = (i + n) % n; g.scrollTo({ left: -i * g.clientWidth, behavior: "smooth" }); pg.i = i; galDots(i); }
function galDots(i) { document.querySelectorAll("#gdots button").forEach(function (d, k) { d.classList.toggle("on", k == i); }); }
function zoom(i) {
  var p = pid(pg.id); if (!p || !p.images.length) return; pg.i = i;
  var h = '<div class="mdh"><h2>' + esc(p.name) + '</h2><button type="button" data-mclose aria-label="إغلاق"><i class="ti ti-x"></i></button></div><div class="zm"><img id="zmi" src="' + imgSrc(p.images[i]) + '" alt="' + esc(p.name) + '">' + (p.images.length > 1 ? '<button class="gb gp" data-z="1" aria-label="السابق"><i class="ti ti-chevron-right"></i></button><button class="gb gn" data-z="-1" aria-label="التالي"><i class="ti ti-chevron-left"></i></button>' : "") + "</div>";
  openModal(h, "wide zmd");
}
$("#mdb").addEventListener("click", function (e) {
  var z = e.target.closest("[data-z]"); if (!z) return; var p = pid(pg.id), n = p.images.length; pg.i = (pg.i + (+z.dataset.z) + n) % n; $("#zmi").src = imgSrc(p.images[pg.i]); galTo(pg.i);
});
// سقف معقول لعنوان الصفحة (اسم منتج طويل كان يصنع عنوانًا بالعشرات من الكلمات)
function tcap(s) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length <= 60 ? s : s.slice(0, 59).trimEnd() + "…"; }
// وصف الصفحة الذي كتبه البناء: نحتفظ به كما هو على الصفحة المخدومة نفسها،
// ونستخدم وصفًا حقيقيًا لكل نوع صفحة عند التنقل داخل الموقع (لا نضع العنوان مكان الوصف).
var SERVED_PATH = null, SERVED_DESC = "";
function captureServed() {
  var m = document.querySelector('meta[name="description"]');
  SERVED_DESC = m ? (m.getAttribute("content") || "") : "";
  SERVED_PATH = (stripB(location.pathname).replace(/index\.html$/, "").replace(/\/+$/, "")) || "/";
}
function servedDesc(fallback) { return (SERVED_PATH !== null && stripB(location.pathname) === SERVED_PATH) ? SERVED_DESC : fallback; }
// عنوان الصفحة الواحد: نرقّي عنوان العرض النشط إلى h1 ونُنزل الباقي (نفس ما فعله البناء في HTML)
function syncHeadings(view) {
  document.querySelectorAll("[data-vh]").forEach(function (el) {
    var want = el.getAttribute("data-vh") === view ? "h1" : "div";
    if (el.tagName.toLowerCase() === want) return;
    var n = document.createElement(want), i;
    for (i = 0; i < el.attributes.length; i++) n.setAttribute(el.attributes[i].name, el.attributes[i].value);
    while (el.firstChild) n.appendChild(el.firstChild);
    el.parentNode.replaceChild(n, el);
  });
}
function setMeta(title, desc, img, url) {
  document.title = title;
  var set = function (sel, attr, val) { var m = document.querySelector(sel); if (m) m.setAttribute(attr, val); };
  set("meta[name=description]", "content", desc); set('meta[property="og:title"]', "content", title); set('meta[property="og:description"]', "content", desc);
  set('meta[property="og:url"]', "content", url); set('meta[name="twitter:title"]', "content", title); set('meta[name="twitter:description"]', "content", desc);
  if (img) { set('meta[property="og:image"]', "content", img); set('meta[name="twitter:image"]', "content", img); }
}
function clearLd() { document.querySelectorAll('script[type="application/ld+json"]').forEach(function (s) { s.remove(); }); }
function setLd(arr) { clearLd(); arr.forEach(function (o) { var s = document.createElement("script"); s.type = "application/ld+json"; s.textContent = JSON.stringify(o).replace(/</g, "\\u003c"); document.head.appendChild(s); }); }
function prod(p) {
  var t = tcOf(p), c = cat(p.category) || { name: "", icon: "ti-package", slug: p.category }, u = purl(p), ch = '<i class="ti ti-chevron-left"></i>';
  pg.id = p.id; pg.i = 0; view(p.id); if (ALJ.applyTheme) ALJ.applyTheme(p.id);
  $("#pcr").innerHTML = '<a href="' + B + '/">الرئيسية</a>' + ch + '<a href="' + B + '/store/">المتجر</a>' + ch + '<a href="' + B + '/store/' + encodeURIComponent(c.slug) + '/">' + esc(c.name) + "</a>" + ch + "<span>" + esc(p.name) + "</span>";
  var pv = $("#pdv"); pv.style.cssText = "--a:" + t[0] + ";--b:" + t[1]; pv.setAttribute("data-pid", p.id);
  var gal = "";
  if (p.images.length) {
    gal = '<div class="gal"><div class="gt" id="gt">' + p.images.map(function (s, i) { return '<div class="gs"><img src="' + imgSrc(s) + '" alt="' + esc(p.name) + (i ? " - " + (i + 1) : "") + '" data-zi="' + i + '"' + (i ? ' loading="lazy"' : "") + "></div>"; }).join("") + "</div>" +
      (p.images.length > 1 ? '<button class="gb gp" data-g="1" aria-label="السابق"><i class="ti ti-chevron-right"></i></button><button class="gb gn" data-g="-1" aria-label="التالي"><i class="ti ti-chevron-left"></i></button><div class="gdots" id="gdots">' + p.images.map(function (s, i) { return '<button type="button" data-gd="' + i + '" class="' + (i ? "" : "on") + '" aria-label="صورة ' + (i + 1) + '"></button>'; }).join("") + "</div>" : "") + "</div>";
  } else gal = '<i class="ti ' + esc(c.icon) + '"></i>';
  pv.innerHTML = '<div class="badges">' + bdgs(p) + "</div>" + gal;
  pv.classList.toggle("has", !!p.images.length);
  var isf = ST.fav.indexOf(p.id) > -1, isc = ST.cmp.indexOf(p.id) > -1, id = esc(p.id);
  var msg = (p.inStock ? "أرغب في طلب: " : "أرغب في معرفة موعد توفر: ") + p.name + (hasPrice(p) ? " (" + money(p.price) + ")" : "") + "\n" + location.origin + u;
  $("#pdi").innerHTML = (p.brand ? '<a class="pdb" href="' + B + '/store/?brand=' + encodeURIComponent(p.brand) + '">' + esc(p.brand) + "</a>" : "") + "<h1>" + esc(p.name) + '</h1><div class="pdp">' + priceHTML(p, 1) + "</div>" +
    '<div class="pht">' + htFilter(p.ht).map(function (h) { return '<a href="' + B + '/store/?q=' + encodeURIComponent("#" + h) + '">' + tagHTML(h, 0) + "</a>"; }).join("") + "</div>" +
    '<div class="pact"><button class="btn add" data-a="' + id + '"' + (p.inStock ? "" : " disabled") + '><span class="n"><i class="ti ti-shopping-bag"></i>أضف للسلة</span><span class="y"><i class="ti ti-check"></i>تمت الإضافة</span></button>' +
    '<a class="btn now" href="' + wa(msg, waNum(p)) + '" target="_blank" rel="noopener"><i class="ti ti-brand-whatsapp"></i>اطلب عبر واتساب</a>' +
    '<button class="heart' + (isf ? " on" : "") + '" data-f="' + id + '" aria-label="إضافة إلى المفضلة" aria-pressed="' + isf + '"><i class="ti ti-heart"></i></button>' +
    '<button class="shr" type="button" data-sh="' + id + '" aria-label="مشاركة"><i class="ti ti-share-3"></i></button>' +
    '<button class="shr cpy" type="button" data-cp="' + id + '" aria-label="نسخ الرابط"><i class="ti ti-link"></i></button>' +
    '<button class="shr cmp' + (isc ? " on" : "") + '" type="button" data-c="' + id + '" aria-label="مقارنة"><i class="ti ti-arrows-diff"></i></button></div>' +
    '<ul class="trust"><li><i class="ti ti-certificate"></i>منتج أصلي</li><li><i class="ti ti-brand-whatsapp"></i>اطلب بدون تسجيل</li><li><i class="ti ti-shield-check"></i>ضمان حسب المنتج</li></ul>';
  var d = p.description || (p.name + (p.brand ? " من " + p.brand : "") + ". التوفر والسعر النهائي يُؤكَّدان عبر واتساب قبل إتمام الطلب.");
  $("#pdd").innerHTML = descHTML(d); $("#pdd").parentNode.setAttribute("data-pid", p.id);
  var rows = p.specs.map(function (s) { return [s.label, s.value]; }), has = function (l) { return rows.some(function (r) { return r[0] == l; }); };
  if (p.brand && !has("الماركة")) rows.unshift(["الماركة", p.brand]); if (!has("القسم")) rows.splice(1, 0, ["القسم", c.name]);
  rows.push(["التوفر", p.inStock ? "متوفر" + (p.stock != null && p.stock > 0 && p.stock <= 5 ? " (باقي " + p.stock + ")" : "") : "غير متوفر حاليًا"]);
  if (!has("الضمان")) rows.push(["الضمان", "حسب نوع المنتج ويُوضَّح عند الشراء"]);
  rows.push(["رقم المنتج", skuOf(p)]);
  $("#spt").innerHTML = "<tbody>" + rows.map(function (x) { return '<tr><th scope="row">' + esc(x[0]) + "</th><td>" + esc(x[1]) + "</td></tr>"; }).join("") + "</tbody>";
  $("#spt").closest(".pcard").setAttribute("data-pid", p.id);
  var L = P.filter(function (x) { return x.category == p.category && x.id != p.id; }).sort(function (a, b) { return (b.inStock - a.inStock) || b.n - a.n; }).slice(0, 8), r = $("#r-rel");
  r.innerHTML = L.map(card).join(""); r.closest(".prel").hidden = !L.length; r.scrollLeft = 0; arr(r);
  var desc = (p.name + (p.brand ? " من " + p.brand : "") + (hasPrice(p) ? " بسعر " + money(p.price) : "") + ". اطلب الآن عبر واتساب من " + (cfg.siteName || "ALjazeera") + ".").slice(0, 160);
  var img = p.image && /\.(jpe?g|png)$/i.test(p.image) ? location.origin + imgSrc(p.image) : null;
  setMeta(tcap(p.name + " | " + (cfg.siteName || "ALjazeera")), servedDesc(desc), img, location.origin + u);
  var ldp = { "@context": "https://schema.org", "@type": "Product", name: p.name, category: c.name, description: d.slice(0, 300), sku: skuOf(p), url: location.origin + u };
  if (p.brand) ldp.brand = { "@type": "Brand", name: p.brand };
  var im = p.images.filter(function (s) { return !/\.svg$/i.test(s); }).map(function (s) { return location.origin + imgSrc(s); }); if (im.length) ldp.image = im;
  if (hasPrice(p)) ldp.offers = { "@type": "Offer", priceCurrency: p.currency || "EGP", price: p.price, availability: "https://schema.org/" + (p.inStock ? "InStock" : "OutOfStock"), url: location.origin + u };
  setLd([ldp]);
}
$("#v-product").addEventListener("click", function (e) {
  var g = e.target.closest("[data-g]"), gd = e.target.closest("[data-gd]"), zi = e.target.closest("[data-zi]"), cp = e.target.closest("[data-cp]");
  if (g) { galTo(pg.i - (+g.dataset.g)); return; }
  if (gd) { galTo(+gd.dataset.gd); return; }
  if (zi) { zoom(+zi.dataset.zi); return; }
  if (cp) { copyLink(cp.dataset.cp); return; }
  gclick(e);
});
document.addEventListener("scroll", function (e) { if (e.target && e.target.id == "gt") { var i = galIdx(); if (i != pg.i) { pg.i = i; galDots(i); } } }, true);

/* ---------- التنقل ---------- */
function bar() { var b = $("#bar"); b.classList.remove("go"); void b.offsetWidth; b.classList.add("go"); }
var TT = {};
function urlFromA() {
  var u = "/store/" + (A.c != "all" ? encodeURIComponent(A.c) + "/" : ""), p = [];
  if (A.q) p.push("q=" + encodeURIComponent(A.q)); if (A.k) p.push("k=" + A.k); if (A.cs) p.push("cats=" + encodeURIComponent(A.cs)); if (A.bs) p.push("badges=" + encodeURIComponent(A.bs)); if (A.b) p.push("brand=" + encodeURIComponent(A.b)); if (A.pf) p.push("min=" + A.pf); if (A.pt) p.push("max=" + A.pt); if (A.so != "new") p.push("sort=" + A.so); if (A.st) p.push("stock=1");
  return u + (p.length ? "?" + p.join("&") : "");
}
function stripB(u) { return B && (u === B || u.indexOf(B + "/") === 0 || u.indexOf(B + "?") === 0) ? (u.slice(B.length) || "/") : u; }
function nav(u) { u = stripB(u); var full = B + u; try { if (full == location.pathname + location.search) history.replaceState(null, "", full); else history.pushState(null, "", full); } catch (e) { location.href = full; return; } route(); }
var ROUTE_RE = /^\/(?:$|index\.html$|store(?:\/|$)|product\/|service(?:\/|$)|about(?:\/|$)|terms(?:\/|$)|cart(?:\/|$)|favorites(?:\/|$)|orders(?:\/|$))/;
document.addEventListener("click", function (e) {
  var a = e.target.closest && e.target.closest("a[href]"); if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || a.target || a.hasAttribute("download")) return;
  var h = stripB(a.getAttribute("href") || ""); if (h.charAt(0) != "/" || h.charAt(1) == "/" || !ROUTE_RE.test(h.split("?")[0].split("#")[0])) return;
  e.preventDefault(); nav(h);
});
addEventListener("popstate", route);
function parsePath() {
  var m, p = stripB(location.pathname).replace(/index\.html$/, "").replace(/\/+$/, "") || "/", q = new URLSearchParams(location.search);
  if (p == "/") return { v: "home" };
  if (/^\/404(\.html)?$/.test(p)) return { v: "nf" };
  if (m = /^\/product\/(\d+)-[^/]*$/.exec(p)) { var lid = LEG[m[1]]; return lid ? { v: "product", id: lid, legacy: 1 } : { v: "nf" }; }
  if (m = /^\/product\/([^/]+)\/([^/]+)$/.exec(p)) { var id = dec(m[1]) + "/" + dec(m[2]); return BY[id] ? { v: "product", id: id } : { v: "nf" }; }
  if (m = /^\/store(?:\/([^/]+))?$/.exec(p)) {
    var c = m[1] ? dec(m[1]) : "all"; if (c != "all" && !cat(c)) return { v: "nf" };
    return { v: "store", c: c, q: q.get("q") || "", k: q.get("k") || "", cs: q.get("cats") || "", bs: q.get("badges") || "", b: q.get("brand") || "", pf: q.get("min") || "", pt: q.get("max") || "", so: q.get("sort") || "new", st: q.get("stock") == "1" };
  }
  if (/^\/(service|about|terms|cart|orders)$/.test(p)) return { v: p.slice(1) };
  if (p == "/favorites") return { v: "favs" };
  return { v: "nf" };
}
var VIEWS = ["home", "store", "service", "about", "terms", "cart", "product", "orders", "nf"];
function route() {
  if (!route.cap) { route.cap = 1; captureServed(); } // وصف الصفحة كما كتبه البناء، قبل أي تعديل
  var r = parsePath(); if ((r.v == "service" && !can("service")) || (r.v == "orders" && !can("orders")) || ((r.v == "store" || r.v == "product") && !can("browse"))) r = { v: "nf" };
  var v = r.v, vv = v == "favs" ? "cart" : v, nv = v == "product" ? "store" : v == "orders" ? "cart" : v;
  var NM = cfg.siteName || "ALjazeera";
  TT = { home: NM + " | " + (cfg.tagline || "إكسسوارات كمبيوتر ولابتوب أصلية وصيانة"), service: "صيانة الأجهزة | " + NM, about: "من نحن | " + NM, terms: "الشروط والأحكام | " + NM, cart: "سلة المشتريات | " + NM, favs: "المفضلة | " + NM, store: "المتجر | " + NM, orders: "طلباتي | " + NM, nf: "الصفحة غير موجودة | " + NM };
  if (r.legacy) { try { history.replaceState(null, "", purl(pid(r.id))); } catch (e) { } }
  closeModal();
  document.querySelectorAll(".dock [data-h]").forEach(function (n) { n.classList.toggle("on", n.dataset.h == (nv == "home" ? "top" : nv)); });
  document.querySelectorAll("#nav a").forEach(function (n) { var on = stripB(n.getAttribute("href")) == (nv == "home" ? "/" : "/" + nv + "/"); n.classList.toggle("on", on); on ? n.setAttribute("aria-current", "page") : n.removeAttribute("aria-current"); });
  var rest = function () {
    var t = TT[v] || TT.home;
    if (v == "store") { resetA(); A.c = r.c; A.q = r.q; A.k = kok(r.k) ? r.k : ""; A.cs = (r.cs || "").split(",").filter(function (s) { return cat(s); }).join(","); A.bs = r.bs || ""; A.b = brs.indexOf(r.b) > -1 ? r.b : ""; A.pf = r.pf; A.pt = r.pt; A.so = r.so == "lo" || r.so == "hi" ? r.so : "new"; A.st = r.st; if (r.c != "all") t = cat(r.c).name + " | " + NM; }
    VIEWS.forEach(function (n) { $("#v-" + n).hidden = n != vv; });
    document.body.classList.remove("fo"); $("#hd").classList.remove("hid"); bar(); sgHide();
    var u = location.origin + location.pathname;
    var DSC = {
      home: "متجر " + NM + ": " + (cfg.tagline || "") + ". اطلب عبر واتساب بدون تسجيل.",
      store: "تصفح كل منتجات " + NM + ": ماوس، كيبورد، شواحن، سماعات، تخزين وقطع غيار أصلية. اطلب عبر واتساب.",
      service: "صيانة كمبيوتر ولابتوب: صف المشكلة وأرسلها عبر واتساب ونرد عليك بالتشخيص والتقدير قبل أي إصلاح.",
      about: NM + " متجر إكسسوارات كمبيوتر ولابتوب أصلية في مصر، مع خدمة صيانة وطلب سهل عبر واتساب بدون تسجيل.",
      terms: "الشروط والأحكام وسياسة الضمان والاستبدال والاسترجاع والخصوصية عند الطلب من " + NM + ".",
      cart: "راجع المنتجات في سلتك، واختر التوصيل أو الاستلام من المحل، وأرسل طلبك عبر واتساب في خطوة واحدة.",
      favs: "المنتجات التي أضفتها إلى المفضلة على هذا الجهاز، جاهزة للإضافة إلى السلة أو الطلب عبر واتساب.",
      orders: "تابع الطلبات التي أرسلت من هذا الجهاز: المنتجات والإجمالي وحالة الطلب.",
      nf: "الصفحة المطلوبة غير موجودة. تصفح المتجر أو ابحث عن المنتج الذي تريده."
    };
    if (v != "product") {
      clearLd();
      var dsc = (v == "store" && r.c != "all" && cat(r.c))
        ? "تسوّق " + cat(r.c).name + " من " + NM + " — " + (cnts[r.c] || 0) + " منتجًا بأسعار معلنة، مع توصيل أو استلام من المحل والطلب عبر واتساب."
        : (DSC[v] || DSC.home);
      setMeta(tcap(t), servedDesc(dsc), null, u);
      if (v == "home" && ALJ.homeLd) setLd(ALJ.homeLd());
    }
    if (v == "store") draw(); if (v == "home") recRail();
    if (vv == "cart" && ALJ.renderCart) ALJ.renderCart(v == "favs" ? "fav" : "cart");
    if (v == "orders" && ALJ.renderOrders) ALJ.renderOrders();
    if (v == "service" && ALJ.hoursTick) ALJ.hoursTick();
    if (v == "product") renderProduct(r.id);
    var cn = $("#cano"); if (cn && /^https?:/.test(location.origin)) cn.href = u;
    cmpUI(); syncHeadings(v == "favs" ? "cart" : v); scrollTo(0, 0); hh(); if (route.n) $("#top").focus({ preventScroll: true }); route.n = 1;
    window.dispatchEvent(new Event("alj:route"));
  };
  if (route.f && window.requestAnimationFrame) requestAnimationFrame(rest); else { route.f = 1; rest(); }
}
function hh() { document.documentElement.style.setProperty("--hh", $("#hd").offsetHeight + $("#ann").offsetHeight + "px"); }
addEventListener("resize", hh); addEventListener("load", hh);
var ly = 0; addEventListener("scroll", function () { var y = scrollY, hd = $("#hd"); if (matchMedia("(max-width:1024px)").matches) { if (y > 140 && y > ly + 6) hd.classList.add("hid"); else if (y < ly - 6 || y < 140) hd.classList.remove("hid"); } else hd.classList.remove("hid"); ly = y; }, { passive: true });

/* ---------- ساعات العمل (من config.hours) ---------- */
var DAYS = ["الأحد", "الإثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
function hm(s) { var m = /^(\d{1,2}):(\d{2})$/.exec(String(s || "")); return m ? (+m[1]) * 60 + (+m[2]) : null; }
function f12(min) { min = ((min % 1440) + 1440) % 1440; var h = Math.floor(min / 60), m = min % 60, s = h >= 12 ? "م" : "ص", hh12 = h % 12 || 12; return hh12 + (m ? ":" + String(m).padStart(2, "0") : "") + " " + s; }
function du(x) { var H = Math.floor(x / 60), M = x % 60; return H ? H + " س" + (M ? " و" + M + " د" : "") : M + " د"; }
function hoursState() {
  var h = cfg.hours || {}, o = hm(h.open), c = hm(h.close); if (o == null || c == null) return null;
  var days = Array.isArray(h.days) && h.days.length ? h.days : [0, 1, 2, 3, 4, 5, 6], wd = 0, hr = 0, mn = 0, tz = h.timezone || "Africa/Cairo";
  try { new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "numeric", hour12: false, weekday: "short", timeZone: tz }).formatToParts(new Date()).forEach(function (p) { if (p.type == "hour") hr = +p.value % 24; if (p.type == "minute") mn = +p.value; if (p.type == "weekday") wd = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.value); }); } catch (e) { var d = new Date(); hr = d.getHours(); mn = d.getMinutes(); wd = d.getDay(); }
  var m = hr * 60 + mn, ok = function (d) { return days.indexOf(((d % 7) + 7) % 7) > -1; }, over = c <= o, open = false, left = 0;
  if (over) { if (m >= o && ok(wd)) { open = true; left = 1440 - m + c; } else if (m < c && ok(wd - 1)) { open = true; left = c - m; } }
  else if (m >= o && m < c && ok(wd)) { open = true; left = c - m; }
  var wait = 0; if (!open) { for (var k = 0; k < 8; k++) { if (ok(wd + k) && (k > 0 || o > m)) { wait = k * 1440 + o - m; break; } } }
  return { open: open, sub: open ? (left <= 60 ? "نغلق بعد " + du(left) : "نستقبل استفساراتك الآن") : "نفتح " + f12(o) + " · بعد " + du(wait) };
}
function hoursText() {
  var h = cfg.hours || {}, o = hm(h.open), c = hm(h.close); if (o == null || c == null) return "";
  var days = Array.isArray(h.days) && h.days.length && h.days.length < 7 ? h.days : null;
  return (days ? days.map(function (d) { return DAYS[d]; }).join("، ") : "يومياً") + " من " + f12(o).replace(" ص", " صباحاً").replace(" م", " مساءً") + " حتى " + f12(c).replace(" ص", " صباحاً").replace(" م", " مساءً");
}
function openNow() {
  var s = hoursState(), w = $("#wb"); if (!s) { $("#wbt").textContent = "واتساب"; $("#wbs").textContent = "تواصل معنا"; $("#op2").hidden = true; return; }
  var op = $("#op2"); op.hidden = false; op.textContent = s.open ? "مفتوح الآن" : "مغلق الآن"; op.className = "bd " + (s.open ? "ok live" : "neu");
  $("#wbt").textContent = s.open ? "مفتوح الآن" : "مغلق الآن"; $("#wbs").textContent = s.sub; w.classList.toggle("off", !s.open); document.body.classList.toggle("closed", !s.open); w.title = "واتساب: " + (s.open ? "مفتوح الآن" : "مغلق الآن") + " - " + s.sub;
}
ALJ.hoursTick = openNow;

/* ---------- تطبيق الإعدادات على الصفحة ---------- */
function applyConfig() {
  var nm = cfg.siteName || "ALjazeera", num = digits(cfg.whatsapp), tel = cfg.phone || "";
  document.querySelectorAll("[data-name]").forEach(function (e) { e.textContent = nm; });
  document.querySelectorAll("[data-wa]").forEach(function (a) { a.href = num ? wa(cfg.whatsappMessage || "السلام عليكم", num).replace(/\?text=.*$/, a.closest("#wb,.dock,.fab,footer,.cc,.mnb,noscript") ? "?text=" + encodeURIComponent(cfg.whatsappMessage || "") : "") : "#"; });
  document.querySelectorAll("[data-tel]").forEach(function (a) { if (tel) a.href = "tel:" + digits(tel); else a.hidden = true; });
  document.querySelectorAll("[data-phone]").forEach(function (e) { e.textContent = tel; });
  var ht = hoursText(); document.querySelectorAll("[data-hours]").forEach(function (e) { if (ht) e.textContent = ht; });
  if (cfg.tagline) $("#ftg").textContent = cfg.tagline;
  if (cfg.address) $("#fad").textContent = cfg.address;
  if (cfg.mapLink && /^https?:/.test(cfg.mapLink)) { var m = $("#mpl"); m.hidden = false; m.href = cfg.mapLink; }
  if (cfg.logo) { var f = $("#fav"); f.href = B + "/" + String(cfg.logo).replace(/^\//, ""); var li = $("#lgi"); li.outerHTML = '<img class="lgimg" src="' + esc(B + "/" + String(cfg.logo).replace(/^\//, "")) + '" alt="" width="26" height="26">'; }
  var an = cfg.announcement || {}, ab = $("#ann");
  if (an.enabled && an.text && lsG("alj_ann") != String(an.id || "")) {
    ab.innerHTML = (an.link ? '<a href="' + esc(an.link) + '"' + (/^https?:/.test(an.link) ? ' target="_blank" rel="noopener"' : "") + ">" : "<span>") + '<i class="ti ti-speakerphone"></i>' + esc(an.text) + (an.link ? "</a>" : "</span>") + '<button type="button" id="annx" aria-label="إغلاق"><i class="ti ti-x"></i></button>';
    ab.hidden = false; $("#annx").onclick = function () { lsS("alj_ann", String(an.id || "")); ab.hidden = true; hh(); };
  } else ab.hidden = true;
  var mt = cfg.maintenance || {};
  $("#mnt").hidden = !mt.siteDown; document.body.classList.toggle("down", !!mt.siteDown); if (mt.siteDown && mt.siteMessage) $("#mntm").textContent = mt.siteMessage;
  ["browse", "prices", "cart", "checkout", "search", "compare", "favorites", "service", "orders", "share", "delivery", "pickup"].forEach(function (k) { document.body.classList.toggle("no-" + k, !can(k)); });
  openNow(); hh();
  if (ALJ.afterConfig) ALJ.afterConfig(cfg);
}

/* ---------- الإقلاع ---------- */
var introDone = false, dataDone = false;
function tryRails() { if (introDone && dataDone && !tryRails.d) { tryRails.d = 1; rails(); } }
function endIntro() { var i = $("#intro"); i && i.remove(); document.documentElement.classList.add("seen"); introDone = true; tryRails(); }
var introEnd = false; setTimeout(function () { introDone = true; tryRails(); }, 2200); setTimeout(function () { introEnd = true; if (dataDone) endIntro(); }, 3300); setTimeout(endIntro, 9000);
var errShown = 0;
function gerr(e) { console.error(e); if (errShown++ < 2) toast("حدث خطأ غير متوقع. حدّث الصفحة إذا استمرت المشكلة."); }
window.addEventListener("error", function (e) { if (e.target && e.target !== window) return; gerr(e.error || e.message); });
window.addEventListener("unhandledrejection", function (e) { gerr(e.reason); });
function fail(e) {
  console.error("تعذر تحميل المنتجات", e);
  var off = navigator.onLine === false; addEventListener("online", function () { location.reload(); });
  var num = digits((window.ALJ_CONFIG || {}).whatsapp);
  $("#top").innerHTML = '<div class="wrap doc nf"><i class="ti ti-wifi-off"></i><h1 class="t">' + (off ? "لا يوجد اتصال بالإنترنت" : "تعذر تحميل المنتجات") + '</h1><p class="sub">' + (off ? "سيُحمَّل الموقع تلقائيًا عند عودة الاتصال، أو اضغط «إعادة المحاولة»." : "حاولنا أكثر من مرة. تأكد من الاتصال وحاول مجددًا. وإذا شغّلت الموقع من ملف مباشرة فافتحه عبر خادم محلي (npm run serve).") + '</p><div class="cacts" style="justify-content:center;margin:14px 0 0"><button class="btn b1" type="button" onclick="location.reload()">إعادة المحاولة</button>' + (num ? '<a class="btn b2" href="https://wa.me/' + num + '" target="_blank" rel="noopener">واتساب</a>' : "") + "</div></div>";
  endIntro();
}
ALJ.start = function () {
  Promise.all([window.ALJ_CONFIG_READY, window.ALJ_ENV_READY]).then(function (r) {
    cfg = r[0] || {}; ALJ.cfg = cfg; ALJ.env = r[1] || {};
    return window.ALJ_DATA_READY;
  }).then(function (d) {
    prep(d); loadState(); buildCats(); buildHome(); applyConfig();
    if (matchMedia("(max-width:599px)").matches) $("#q").placeholder = "ابحث عن منتج...";
    cnt(); syncUI(); cmpUI(); $("#yr").textContent = new Date().getFullYear();
    if (ALJ.initViews) ALJ.initViews();
    route(); dataDone = true; tryRails(); if (introEnd) endIntro();
    setInterval(openNow, 60000);
    var io = window.IntersectionObserver && new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { threshold: .06 });
    document.querySelectorAll("footer .fg,footer .fx,.feat,.cl section").forEach(function (x) { x.classList.add("rv"); io ? io.observe(x) : x.classList.add("in"); });
    window.dispatchEvent(new Event("alj:ready"));
  }).catch(fail);
};
if (window.IntersectionObserver) { var eo = new IntersectionObserver(function (es) { es.forEach(function (e) { e.target.classList.toggle("ps", !e.isIntersecting); }); }); document.querySelectorAll(".edge").forEach(function (x) { eo.observe(x); }); }
(function(){var S=[[.28,1,.60,-1,.92],[.18,-1,.50,1,.82],[.34,1,.68,1,.97],[.22,1,.54,-1,.78],[.40,-1,.66,1,.88]],E=document.querySelectorAll(".edge");
function build(el){var w=el.offsetWidth,h=el.offsetHeight;if(!w||!h||(el._w==w&&Math.abs((el._h||0)-h)<4))return;el._w=w;el._h=h;var j=Math.min(18,w*.12),o="";
S.forEach(function(s,i){var y=h*(i+1)/6,x1=s[0]*w,x2=Math.max(s[2]*w,x1+j+6),xe=Math.min(Math.max(s[4]*w,x2+j+6),w-6),ye=y+(s[1]+s[3])*j,
d="M0 "+y.toFixed(1)+"H"+x1.toFixed(1)+"l"+j.toFixed(1)+" "+(s[1]*j).toFixed(1)+"H"+x2.toFixed(1)+"l"+j.toFixed(1)+" "+(s[3]*j).toFixed(1)+"H"+xe.toFixed(1);
o+='<path class="l" pathLength="100" d="'+d+'"/><path class="p" pathLength="100" d="'+d+'" style="animation-delay:'+(-i*4.3).toFixed(1)+'s"/><circle class="e" cx="'+xe.toFixed(1)+'" cy="'+ye.toFixed(1)+'" r="4"/><circle class="d" cx="'+xe.toFixed(1)+'" cy="'+ye.toFixed(1)+'" r="1.6" style="animation-delay:'+(i*1.3).toFixed(1)+'s"/>'});
el.innerHTML='<svg viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+o+'</svg>'}
if(window.ResizeObserver){var rz=new ResizeObserver(function(es){es.forEach(function(e){build(e.target)})});[].forEach.call(E,function(x){rz.observe(x)})}
else{var bd=function(){[].forEach.call(E,build)};addEventListener("resize",bd);addEventListener("load",bd);bd()}})();

addEventListener("scroll", function () { var m = document.documentElement.scrollHeight - innerHeight; $("#prog").style.transform = "scaleX(" + (m > 0 ? Math.min(1, scrollY / m) : 0) + ")"; $("#up").classList.toggle("show", scrollY > 700); }, { passive: true });
$("#up").onclick = function () { scrollTo({ top: 0, behavior: "smooth" }); };
addEventListener("keydown", function (e) { var t = document.activeElement.tagName; if (e.key == "/" && !/INPUT|TEXTAREA|SELECT/.test(t)) { e.preventDefault(); $("#q").focus(); } if (e.key == "Escape") { if (!$("#mdl").hidden) closeModal(); document.body.classList.remove("fo"); sgHide(); } });
document.addEventListener("visibilitychange", function () { if (!document.hidden) openNow(); });
(function(){
var SEL=".card,.tl,.btn,#nav a,.ci,.fault,.wst,.fx a",V=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],R=function(a,b){return a+Math.random()*(b-a)};
function trace(w,h){var e=(Math.random()*4)|0,x,y,S;
if(e==0){x=R(.05,.95)*w;y=0;S=[2,1,3]}else if(e==1){x=w;y=R(.05,.95)*h;S=[4,3,5]}else if(e==2){x=R(.05,.95)*w;y=h;S=[6,5,7]}else{x=0;y=R(.05,.95)*h;S=[0,1,7]}
var d=S[(Math.random()*3)|0],P=[[x,y]],n=3+((Math.random()*4)|0);
for(var i=0;i<n;i++){var v=V[d],k=v[0]&&v[1]?.7071:1,l=R(.12,.42)*Math.max(w,h)*k,nx=x+v[0]*l,ny=y+v[1]*l,t=1;
if(nx>w)t=Math.min(t,(w-x)/(nx-x));if(nx<0)t=Math.min(t,-x/(nx-x));if(ny>h)t=Math.min(t,(h-y)/(ny-y));if(ny<0)t=Math.min(t,-y/(ny-y));
if(t<.12){d=(d+(Math.random()<.5?2:6))%8;continue}
x+=(nx-x)*t;y+=(ny-y)*t;P.push([x,y]);
d=t<1?(d+(Math.random()<.5?2:6))%8:(d+[1,7,1,7,2,6][(Math.random()*6)|0])%8}
return P}
function make(el,lite){var w=el.offsetWidth,h=el.offsetHeight,n=Math.max(2,Math.min(lite?3:7,Math.round(w*h/7000)+2)),o="";
for(var i=0;i<n;i++){var P=trace(w,h);if(P.length<3)continue;var D=P.map(function(p){return p[0].toFixed(1)+" "+p[1].toFixed(1)}).join("L"),st="--t:"+R(.7,1.5).toFixed(2)+"s;--d:"+R(0,.4).toFixed(2)+"s;stroke-width:"+R(.9,2).toFixed(1)+";stroke-opacity:"+R(.14,.38).toFixed(2),q=P[P.length-1];
o+='<path pathLength="1" d="M'+D+'" style="'+st+'"/>';
if(!lite&&Math.random()<.45)o+='<path class="pl" pathLength="1" d="M'+D+'" style="--t:'+R(2.2,4).toFixed(1)+'s;--d:'+R(0,.4).toFixed(2)+'s;stroke-width:2.6;stroke-opacity:.6"/>';
o+='<circle cx="'+q[0].toFixed(1)+'" cy="'+q[1].toFixed(1)+'" r="'+R(2,3.4).toFixed(1)+'" style="--d:'+(R(.7,1.5)+.2).toFixed(2)+'s;stroke-width:1.4"/>'}
var sv=document.createElementNS("http://www.w3.org/2000/svg","svg");sv.setAttribute("class","hv");sv.setAttribute("viewBox","0 0 "+w+" "+h);sv.setAttribute("aria-hidden","true");sv.innerHTML=o;
if(el._hv)el._hv.remove();el._hv=sv;el.insertBefore(sv,el.firstChild)}
function off(el){var s=el._hv;if(!s)return;el._hv=null;s.classList.add("out");setTimeout(function(){s.remove()},380)}
document.addEventListener("pointerover",function(e){var t=e.target.closest&&e.target.closest(SEL);if(!t||t.disabled||e.pointerType=="touch"||(e.relatedTarget&&t.contains(e.relatedTarget)))return;make(t)});
document.addEventListener("pointerout",function(e){var t=e.target.closest&&e.target.closest(SEL);if(t&&!(e.relatedTarget&&t.contains(e.relatedTarget)))off(t)});
document.addEventListener("pointerdown",function(e){if(e.pointerType!="touch")return;var t=e.target.closest(SEL);if(!t||t.disabled)return;make(t,1);setTimeout(function(){off(t)},1100)})})();


/* واجهة للملفات الأخرى */
ALJ.$ = $; ALJ.esc = esc; ALJ.money = money; ALJ.wa = wa; ALJ.waNum = waNum; ALJ.toast = toast; ALJ.nav = nav; ALJ.digits = digits;
ALJ.pid = pid; ALJ.cat = cat; ALJ.purl = purl; ALJ.card = card; ALJ.hasPrice = hasPrice; ALJ.skuOf = skuOf; ALJ.picInner = picInner; ALJ.tcOf = tcOf; ALJ.gclick = gclick;
ALJ.ST = ST; ALJ.sv = sv; ALJ.lsG = lsG; ALJ.lsS = lsS; ALJ.cnt = cnt; ALJ.syncHearts = syncHearts; ALJ.toggleFav = toggleFav; ALJ.addCart = addCart; ALJ.arr = arr;
ALJ.openModal = openModal; ALJ.closeModal = closeModal; ALJ.hoursState = hoursState; ALJ.view = view; ALJ.CATS = function () { return CATS; }; ALJ.P = function () { return P; };
ALJ.cfgNow = function () { return cfg; };
ALJ.can = can;
/* تحديث فوري بلا إعادة تحميل: يُستدعى من live.js عند تغيّر نسخة البيانات على الخادم */
ALJ.refresh = function (c, d) {
  var r0 = parsePath(), old = r0.v == "product" && BY[r0.id] ? JSON.stringify(BY[r0.id]) : "";
  if (c) { cfg = c; ALJ.cfg = c; window.ALJ_CONFIG = c; }
  if (d) { window.ALJ_DATA = d; prep(d); loadState(); }
  buildCats(); buildHome(); applyConfig(); cnt(); syncUI();
  tryRails.d = 0; introDone = true; dataDone = true; tryRails(); recRail();
  var r = parsePath();
  if ((r.v == "service" && !can("service")) || (r.v == "orders" && !can("orders")) || ((r.v == "store" || r.v == "product") && !can("browse"))) { route(); return; }
  if (r.v == "store") draw();
  else if (r.v == "product") { if (!BY[r.id]) route(); else if (JSON.stringify(BY[r.id]) != old) renderProduct(r.id); }
  else if (r.v == "cart" || r.v == "favs") { if (ALJ.renderCart) ALJ.renderCart(r.v == "favs" ? "fav" : "cart"); }
  else if (r.v == "orders" && ALJ.renderOrders) ALJ.renderOrders();
  cmpUI();
  window.dispatchEvent(new Event("alj:refresh"));
};
})();
