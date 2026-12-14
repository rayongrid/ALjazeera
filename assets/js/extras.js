/* ============================================================
   إضافات: تخصيص شكل المنتج، إشعارات تليجرام، تسجيل الطلبات (Supabase اختياري)،
   تحليلات Cloudflare، PWA (تثبيت + عمل بدون إنترنت)، روابط التواصل
   كل ذلك اختياري — يعمل الموقع كاملًا عبر واتساب حتى دون أي إعداد.
   ============================================================ */
(function () {
var ALJ = window.ALJ, $ = ALJ.$, esc = ALJ.esc;

/* ---------- تخصيص شكل منتج (themes/products/<cat>__<slug>.json) ---------- */
var thSeen = {}, thEl = null, thCss = {};
function hex(h) { var m = String(h || "").trim().replace("#", ""); if (m.length == 3) m = m.split("").map(function (c) { return c + c; }).join(""); return /^[0-9a-fA-F]{6}$/.test(m) ? { r: parseInt(m.slice(0, 2), 16), g: parseInt(m.slice(2, 4), 16), b: parseInt(m.slice(4, 6), 16) } : null; }
function contrast(h) { var c = hex(h); if (!c) return "#fff"; return (c.r * 299 + c.g * 587 + c.b * 114) / 1000 > 150 ? "#0F2A4A" : "#fff"; }
function q(id) { return String(id).replace(/\\/g, "\\\\").replace(/"/g, '\\"'); }
function safeCss(v) { return String(v).replace(/[^\w#(),.%\s-]/g, ""); }
/* خطوط جاهزة للتخصيص (تُحمَّل من Google Fonts عند استخدامها فقط) */
var FONTS = { tajawal: ["Tajawal", "Tajawal:wght@400;700;800"], cairo: ["Cairo", "Cairo:wght@400;700;800"], almarai: ["Almarai", "Almarai:wght@400;700;800"], amiri: ["Amiri", "Amiri:wght@400;700"], elmessiri: ["El Messiri", "El+Messiri:wght@400;700"], changa: ["Changa", "Changa:wght@400;700;800"], lemonada: ["Lemonada", "Lemonada:wght@400;700"], reemkufi: ["Reem Kufi", "Reem+Kufi:wght@400;700"] };
var fontLoaded = {};
function loadFont(k) { var f = FONTS[k]; if (!f || fontLoaded[k]) return; fontLoaded[k] = 1; try { var l = document.createElement("link"); l.rel = "stylesheet"; l.href = "https://fonts.googleapis.com/css2?family=" + f[1] + "&display=swap"; document.head.appendChild(l); } catch (x) { } }
function themeCss(id, th) {
  var m = th && th.light; if (!m) return "";
  var Q = q(id), c = ".card[data-id=\"" + Q + "\"]", p = "[data-pid=\"" + Q + "\"]", box = [], txt = [], soft = [], bt = [];
  if (m.background && hex(m.background)) box.push("background:" + m.background);
  if (m.border && hex(m.border)) box.push("border:1px " + (/^[a-z]+$/.test(m.borderStyle || "") ? m.borderStyle : "solid") + " " + m.border);
  if (m.borderRadius != null && isFinite(m.borderRadius)) box.push("border-radius:" + Math.max(0, Math.min(40, +m.borderRadius)) + "px");
  var sh = m.shadow; if (sh && sh.enabled !== false) { var rg = hex(sh.color) || { r: 15, g: 42, b: 74 }; box.push("box-shadow:0 " + (+sh.y || 0) + "px " + (+sh.blur || 0) + "px rgba(" + rg.r + "," + rg.g + "," + rg.b + "," + (sh.opacity != null ? +sh.opacity : .12) + ")"); }
  var css = "";
  if (box.length) css += c + "," + ".pcard" + p + "{" + box.join(";") + "}";
  if (m.text && hex(m.text)) css += c + " h3 a," + c + " .price," + ".pcard" + p + " h2," + ".pcard" + p + " p," + ".pcard" + p + " td," + ".pcard" + p + " th{color:" + m.text + "}";
  if (m.textSoft && hex(m.textSoft)) css += c + " .meta," + c + " .price s," + c + " .ask{color:" + m.textSoft + "}";
  if (m.nameColor && hex(m.nameColor)) css += c + " h3 a," + ".pcard" + p + " h2{color:" + m.nameColor + "}";
  if (m.priceColor && hex(m.priceColor)) css += c + " .price," + c + " .price b," + ".pcard" + p + " .pdp{color:" + m.priceColor + "}";
  if (m.fontKey && FONTS[m.fontKey]) { loadFont(m.fontKey); css += c + " h3," + c + " .meta," + c + " .price," + ".pcard" + p + " h2," + ".pcard" + p + " p{font-family:'" + FONTS[m.fontKey][0] + "',Tajawal,sans-serif}"; }
  var sc = +m.scale; if (sc && isFinite(sc) && sc >= .8 && sc <= 1.4) css += c + " h3 a{font-size:" + sc + "em}" + c + " .price{font-size:" + sc + "em}";
  if (m.button && hex(m.button)) css += c + " .add," + "#pdv" + p + "~#pdi .add{background:" + m.button + ";color:" + contrast(m.button) + "}";
  return css;
}
ALJ.applyTheme = function (id) {
  var p = ALJ.pid(id), t = p && p.theme; if (!t) return;
  thCss[id] = themeCss(id, t);
  if (!thEl) { thEl = document.createElement("style"); thEl.id = "pthm"; document.head.appendChild(thEl); }
  thEl.textContent = Object.keys(thCss).map(function (k) { return thCss[k]; }).join("\n");
};

/* ---------- تليجرام (بوت الموقع) ---------- */
ALJ.notifyTelegram = function (text) {
  var e = ALJ.env || {}, tok = (e.TELEGRAM_SITE_BOT_TOKEN || "").trim(), ids = String(e.TELEGRAM_ADMIN_CHAT_IDS || "").split(/[,\s]+/).filter(Boolean);
  if (!tok || !ids.length) return;
  text = String(text).replace(/\*/g, "").slice(0, 3500);
  ids.forEach(function (id) { try { fetch("https://api.telegram.org/bot" + tok + "/sendMessage", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ chat_id: id, text: text, disable_web_page_preview: true }), keepalive: true }).catch(function () { }); } catch (x) { } });
};

/* ---------- Supabase (اختياري): تسجيل الطلب للمتابعة من برنامج الأدمن — بدون حسابات ---------- */
function sb() { var e = ALJ.env || {}, u = String(e.SUPABASE_URL || "").trim().replace(/\/+$/, ""), k = String(e.SUPABASE_ANON_KEY || "").trim(); return u && k ? { u: u, k: k } : null; }
function rpc(name, body, keep) {
  var s = sb(); if (!s) return Promise.reject(new Error("no supabase"));
  return fetch(s.u + "/rest/v1/rpc/" + name, { method: "POST", headers: { "Content-Type": "application/json", apikey: s.k, Authorization: "Bearer " + s.k }, body: JSON.stringify(body), keepalive: !!keep }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.status == 204 ? null : r.json(); });
}
// تسجيل الطلب في Supabase اختياري: إن لم يكن مربوطًا أو تعذّر الاتصال يبقى الطلب محفوظًا في المتصفح (بلا حالة) ويعمل واتساب كالمعتاد.
// عند نجاح التسجيل يُوسَم الطلب المحلي (db:1) فتظهر حالته في «طلباتي»، وعند الفشل يُعاد التسجيل تلقائيًا في الزيارة التالية.
function markOrder(ref, ok) { try { var L = JSON.parse(localStorage.getItem("alj_orders")) || []; L.forEach(function (x) { if (x.ref == ref) { if (ok) x.db = 1; else delete x.db; x.o = x.o || 0; } }); localStorage.setItem("alj_orders", JSON.stringify(L)); } catch (e) { } }
function payload(o) { return { p_ref: o.ref, p_name: o.name, p_phone: o.phone, p_address: o.address || "", p_note: o.note || "", p_method: o.method, p_coupon: o.coupon || "", p_discount: o.discount || 0, p_shipping: o.shipping || 0, p_total: o.total, p_items: (o.items || []).map(function (i) { return { product_id: i.id, name: i.n, qty: i.q, price: i.p }; }) }; }
ALJ.recordOrder = function (o) {
  if (!sb()) return Promise.resolve(false);
  return rpc("place_order", payload(o), true).then(function () { markOrder(o.ref, true); return true; }).catch(function (e) { console.warn("تعذّر تسجيل الطلب في قاعدة البيانات (واتساب ما زال يعمل):", e.message); return false; });
};
// إعادة محاولة الطلبات التي لم تُسجَّل (مرة عند فتح الموقع) — لا تتجاوز 3 طلبات حفاظًا على الحصة
ALJ.retryOrders = function () {
  if (!sb() || !navigator.onLine) return;
  try {
    var L = JSON.parse(localStorage.getItem("alj_orders")) || [], todo = L.filter(function (x) { return !x.db && x.full && Date.now() - x.t < 864e5; }).slice(0, 3);
    todo.forEach(function (x) { ALJ.recordOrder(x.full); });
  } catch (e) { }
};
ALJ.fetchOrderStatuses = function (refs) {
  if (!refs.length) return Promise.resolve({});
  return rpc("get_orders_status", { p_refs: refs.slice(0, 30) }).then(function (rows) { var m = {}; (rows || []).forEach(function (r) { m[r.ref] = r; }); return m; });
};

/* ---------- بيانات منظمة للصفحة الرئيسية + روابط التواصل + التحليلات ---------- */
ALJ.homeLd = function () {
  var c = ALJ.cfgNow() || {}, st = { "@context": "https://schema.org", "@type": "ComputerStore", name: c.siteName || "ALjazeera", description: c.tagline || "", url: location.origin + "/", areaServed: "EG" };
  if (c.phone) st.telephone = c.phone; return [st];
};
var SOC = { whatsapp: ["ti-brand-whatsapp", "واتساب"], telegram: ["ti-brand-telegram", "تليجرام"], facebook: ["ti-brand-facebook", "فيسبوك"], instagram: ["ti-brand-instagram", "إنستجرام"], tiktok: ["ti-brand-tiktok", "تيك توك"], email: ["ti-mail", "البريد"] };
ALJ.afterConfig = function (c) {
  var h = "", s = c.socials || {};
  Object.keys(SOC).forEach(function (k) {
    if (k == "whatsapp") return; // واتساب له رابط مستقل ظاهر في «تواصل معنا»
    var v = String(s[k] || "").trim(); if (!v) return; if (k == "email" && !/^mailto:/.test(v)) v = "mailto:" + v; if (!/^(https?:|mailto:)/.test(v)) return;
    h += '<a href="' + esc(v) + '" target="_blank" rel="noopener" aria-label="' + SOC[k][1] + '"><i class="ti ' + SOC[k][0] + '"></i></a>';
  });
  $("#fsoc").innerHTML = h; $("#fsoc").hidden = !h;
  var t = ((c.analytics || {}).cloudflareToken || "").trim();
  if (t && ALJ.consent && ALJ.consent() == "all" && !document.getElementById("cfbeacon") && location.protocol != "file:") { var sc = document.createElement("script"); sc.id = "cfbeacon"; sc.defer = true; sc.src = "https://static.cloudflareinsights.com/beacon.min.js"; sc.setAttribute("data-cf-beacon", JSON.stringify({ token: t })); document.head.appendChild(sc); }
};

/* ---------- PWA ---------- */
var dp = null;
addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); dp = e; var b = $("#inst"); if (b) b.hidden = false; });
$("#inst").onclick = function () { if (!dp) return; dp.prompt(); dp.userChoice.finally(function () { dp = null; $("#inst").hidden = true; }); };
addEventListener("appinstalled", function () { $("#inst").hidden = true; });
if ("serviceWorker" in navigator && (location.protocol == "https:" || location.hostname == "localhost" || location.hostname == "127.0.0.1")) addEventListener("load", function () { navigator.serviceWorker.register((window.ALJ_BASE || "") + "/sw.js").catch(function () { }); });
addEventListener("offline", function () { ALJ.toast("أنت غير متصل بالإنترنت — بعض الوظائف قد لا تعمل"); });
addEventListener("online", function () { ALJ.toast("عاد الاتصال ✓"); });

ALJ.start();
})();
