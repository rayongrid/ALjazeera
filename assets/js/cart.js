/* ============================================================
   السلة والمفضلة والدفع (واتساب) + طلباتي + الصيانة — بدون أي حسابات
   ============================================================ */
(function () {
var B = window.ALJ_BASE || "";
var ALJ = window.ALJ, $ = ALJ.$, esc = ALJ.esc, money = ALJ.money, ST = ALJ.ST, sv = ALJ.sv, pid = ALJ.pid, purl = ALJ.purl, toast = ALJ.toast, wa = ALJ.wa;
var mode = "cart";
var CC = [["+20", "مصر"], ["+966", "السعودية"], ["+971", "الإمارات"], ["+965", "الكويت"], ["+974", "قطر"], ["+973", "البحرين"], ["+968", "عُمان"], ["+962", "الأردن"], ["+964", "العراق"], ["+218", "ليبيا"], ["+249", "السودان"], ["+212", "المغرب"], ["+213", "الجزائر"], ["+216", "تونس"]];
var ACT1 = '<a class="btn b2" href="' + B + '/store/"><i class="ti ti-arrow-right"></i>متابعة التسوق</a>', ACT2 = '<button class="btn cb2" type="button" data-clear><i class="ti ti-trash"></i>تفريغ السلة</button>';
function cfg() { return ALJ.cfgNow() || {}; }
/* طرق الاستلام المتاحة للسلة الحالية: من إعدادات المتجر + الصلاحيات + نوع كل منتج (توصيل / استلام من المحل / كلاهما) */
function fulfil() {
  var d = cfg().delivery || {}, fd = d.enabled !== false && ALJ.can("delivery"), fp = d.pickup !== false && ALJ.can("pickup");
  ST.cart.forEach(function (c) { var p = pid(c.id); if (!p) return; if (p.fulfillment == "pickup") fd = false; else if (p.fulfillment == "delivery") fp = false; });
  return { delivery: fd, pickup: fp };
}
function dl() { var d = cfg().delivery || {}, f = fulfil(); return { price: Math.max(0, +d.price || 0), freeFrom: Math.max(0, +d.freeFrom || 0), pickup: f.pickup, delivery: f.delivery, note: d.note || "" }; }
function coupons() { return (cfg().coupons || []).filter(function (c) { return c && c.code && c.active !== false; }); }
function findCoupon(code) { code = String(code || "").trim().toUpperCase(); return coupons().filter(function (c) { return String(c.code).toUpperCase() == code; })[0] || null; }
function lsDm() { var f = fulfil(), pref = ALJ.lsG("alj_dm"); if (pref == "pickup" && f.pickup) return "pickup"; if (f.delivery) return "delivery"; return f.pickup ? "pickup" : "none"; }

/* حساب الإجماليات */
function totals() {
  var sub = 0, ask = 0, sav = 0, items = [];
  ST.cart.forEach(function (c) {
    var p = pid(c.id); if (!p) return;
    var priced = ALJ.hasPrice(p); if (priced) { sub += p.price * c.q; if (p.oldPrice > p.price) sav += (p.oldPrice - p.price) * c.q; } else ask++;
    items.push({ id: p.id, n: p.name, q: c.q, p: priced ? p.price : null });
  });
  var cp = findCoupon(ALJ.lsG("alj_coupon")), disc = 0, cpErr = "";
  if (cp) {
    if (+cp.min && sub < +cp.min) cpErr = "الكوبون يحتاج طلبًا لا يقل عن " + money(+cp.min);
    else disc = cp.type == "fixed" ? Math.min(sub, +cp.value || 0) : Math.round(sub * Math.min(100, +cp.value || 0) / 100);
  }
  var d = dl(), dm = lsDm(), ship = 0;
  if (dm == "delivery") ship = d.freeFrom && sub - disc >= d.freeFrom ? 0 : d.price;
  return { sub: sub, ask: ask, sav: sav, items: items, cp: cp && !cpErr ? cp : null, cpErr: cpErr, disc: disc, ship: ship, dm: dm, total: Math.max(0, sub - disc) + ship };
}

function thumb(p) { var t = ALJ.tcOf(p); return '<div class="lp' + (p.image ? " has" : "") + '" style="--a:' + t[0] + ";--b:" + t[1] + '">' + ALJ.picInner(p) + "</div>"; }

ALJ.renderCart = function (m) {
  mode = m; var b = $("#db"), f = $("#df"), g = $("#cg"), cart = ST.cart, fav = ST.fav;
  if (m == "cart") {
    $("#dt").textContent = "سلة المشتريات"; $("#cn").textContent = cart.reduce(function (s, c) { return s + c.q; }, 0) + " منتج";
    if (!cart.length) { $("#cacts").innerHTML = ""; g.classList.add("one"); f.hidden = true; b.innerHTML = '<div class="empty"><i class="ti ti-shopping-bag" style="font-size:38px"></i><p>السلة فارغة. أضف منتجات من المتجر.</p><a class="btn b1" href="' + B + '/store/">تصفح المتجر</a></div>'; return; }
    g.classList.remove("one"); f.hidden = false; $("#cacts").innerHTML = ACT1 + ACT2;
    b.innerHTML = cart.map(function (c) {
      var p = pid(c.id), pr = ALJ.hasPrice(p);
      return '<div class="li">' + thumb(p) + '<div><b><a href="' + purl(p) + '" style="color:inherit">' + esc(p.name) + '</a></b><div class="meta">' + (pr ? money(p.price) : "استفسر عن السعر") + (p.inStock ? "" : ' · <span style="color:#B63C34">غير متوفر</span>') + '</div></div><div class="qty"><button data-q="' + esc(c.id) + '" data-d="1" aria-label="زيادة">+</button><span>' + c.q + '</span><button data-q="' + esc(c.id) + '" data-d="-1" aria-label="إنقاص">-</button></div><div class="lt">' + (pr ? money(p.price * c.q) : "—") + '</div><button class="rm" data-r="' + esc(c.id) + '" aria-label="حذف"><i class="ti ti-trash"></i></button></div>';
    }).join("");
    drawSummary();
  } else {
    $("#dt").textContent = "المفضلة"; $("#cn").textContent = fav.length + " منتج"; f.hidden = true; g.classList.add("one"); $("#cacts").innerHTML = fav.length ? ACT1 : "";
    b.innerHTML = fav.length ? fav.map(function (id) {
      var p = pid(id);
      return '<div class="li">' + thumb(p) + '<div><b><a href="' + purl(p) + '" style="color:inherit">' + esc(p.name) + '</a></b><div class="meta">' + (ALJ.hasPrice(p) ? money(p.price) : "استفسر عن السعر") + "</div></div>" + (p.inStock ? '<button class="btn b2" data-m="' + esc(id) + '" style="padding:6px 14px"><i class="ti ti-shopping-bag"></i>للسلة</button>' : '<span class="bd bad">غير متوفر</span>') + '<button class="rm" data-u="' + esc(id) + '" aria-label="إزالة"><i class="ti ti-heart-off"></i></button></div>';
    }).join("") : '<div class="empty"><i class="ti ti-heart" style="font-size:38px"></i><p>لم تضف أي منتج إلى المفضلة بعد.</p><a class="btn b1" href="' + B + '/store/">تصفح المتجر</a></div>';
  }
};

function drawSummary() {
  var f = $("#df"), T = totals(), d = dl(), keep = {};
  ["nm", "ph", "ad", "nt", "cpn", "ccode"].forEach(function (k) { var e = $("#" + k); if (e) keep[k] = e.value; });
  var cc = keep.ccode || ALJ.lsG("alj_cc") || "+20", mt = (cfg().maintenance || {}), blocked = !!mt.disableCheckout || !ALJ.can("checkout") || T.dm == "none", fdl = fulfil();
  var left = d.freeFrom && T.dm == "delivery" && T.sub - T.disc < d.freeFrom && T.sub ? '<div class="note"><i class="ti ti-truck-delivery"></i>أضف ' + money(d.freeFrom - (T.sub - T.disc)) + " للحصول على شحن مجاني</div>" : "";
  f.innerHTML = '<h3>ملخص الطلب</h3>' + (T.sav ? '<div class="saved"><i class="ti ti-discount-2"></i>وفّرت ' + money(T.sav) + "</div>" : "") +
    '<div class="sr"><span>المنتجات</span><span>' + money(T.sub) + (T.ask ? " + " + T.ask + " بالاستفسار" : "") + "</span></div>" +
    (T.disc ? '<div class="sr dc"><span>خصم (' + esc(T.cp.code) + ")</span><span>- " + money(T.disc) + "</span></div>" : "") +
    (T.dm == "delivery" && (d.price || d.freeFrom) ? '<div class="sr"><span>التوصيل</span><span>' + (T.ship ? money(T.ship) : "مجاني") + "</span></div>" : "") +
    '<div class="tot"><span>الإجمالي</span><span>' + money(T.total) + "</span></div>" + left +
    (coupons().length ? '<div class="cprow"><input id="cpn" aria-label="كود الخصم" placeholder="كود الخصم" autocapitalize="characters" value="' + esc(keep.cpn != null ? keep.cpn : (ALJ.lsG("alj_coupon") || "")) + '"><button type="button" class="btn b2" id="cpa">تطبيق</button></div>' + (T.cpErr ? '<div class="err">' + esc(T.cpErr) + "</div>" : "") : "") +
    (fdl.delivery && fdl.pickup ? '<div class="dm" role="radiogroup" aria-label="طريقة الاستلام"><button type="button" data-dm="delivery" class="' + (T.dm == "delivery" ? "on" : "") + '" role="radio" aria-checked="' + (T.dm == "delivery") + '"><i class="ti ti-truck-delivery"></i>توصيل</button><button type="button" data-dm="pickup" class="' + (T.dm == "pickup" ? "on" : "") + '" role="radio" aria-checked="' + (T.dm == "pickup") + '"><i class="ti ti-building-store"></i>استلام من المحل</button></div>' : (T.dm == "pickup" ? '<div class="note"><i class="ti ti-building-store"></i>الاستلام من المحل فقط لهذه الطلبية</div>' : T.dm == "delivery" ? '<div class="note"><i class="ti ti-truck-delivery"></i>التوصيل فقط لهذه الطلبية</div>' : '<div class="note warn"><i class="ti ti-alert-triangle"></i>في السلة منتجات بعضها للتوصيل فقط وبعضها للاستلام من المحل فقط، فيرجى إرسال كل نوع في طلب مستقل.</div>')) +
    '<input id="nm" aria-label="الاسم" placeholder="الاسم" autocomplete="name" maxlength="60" value="' + esc(keep.nm != null ? keep.nm : ALJ.lsG("alj_nm")) + '">' +
    '<div class="phr"><input id="ph" class="ltr" type="tel" inputmode="tel" aria-label="رقم الهاتف" placeholder="رقم الهاتف" autocomplete="tel-national" maxlength="16" value="' + esc(keep.ph != null ? keep.ph : ALJ.lsG("alj_ph")) + '"><select id="ccode" aria-label="كود الدولة">' + CC.map(function (c) { return '<option value="' + c[0] + '"' + (c[0] == cc ? " selected" : "") + ">" + c[0] + " " + c[1] + "</option>"; }).join("") + "</select></div>" +
    (T.dm == "delivery" ? '<input id="ad" aria-label="العنوان" placeholder="العنوان بالتفصيل" autocomplete="street-address" maxlength="200" value="' + esc(keep.ad != null ? keep.ad : ALJ.lsG("alj_ad")) + '">' : "") +
    '<textarea id="nt" rows="2" aria-label="ملاحظات" placeholder="ملاحظات (اختياري)" maxlength="300">' + esc(keep.nt || "") + "</textarea>" +
    (d.note && T.dm == "delivery" ? '<p class="fine">' + esc(d.note) + "</p>" : "") +
    '<div class="err" id="cerr" role="alert" hidden></div>' +
    (blocked ? '<div class="note warn"><i class="ti ti-alert-triangle"></i>' + esc(mt.message || "الطلبات متوقفة مؤقتًا") + "</div>" : "") +
    '<button class="btn b1" id="snd" type="button" style="width:100%"' + (blocked ? " disabled" : "") + '><i class="ti ti-brand-whatsapp"></i>أرسل الطلب عبر واتساب</button>';
}

function showErr(t) { var e = $("#cerr"); if (e) { e.textContent = t; e.hidden = !t; } }
function validPhone(cc, v) {
  var n = String(v || "").replace(/\D/g, "").replace(/^0+/, "");
  if (cc == "+20") return /^1[0125]\d{8}$/.test(n) ? n : "";
  return n.length >= 6 && n.length <= 13 ? n : "";
}
function refId() { var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", r = "ALJ-", i, x = new Uint8Array(6); try { crypto.getRandomValues(x); } catch (e) { for (i = 0; i < 6; i++) x[i] = Math.floor(Math.random() * 256); } for (i = 0; i < 6; i++) r += a[x[i] % a.length]; return r; }

var NUMS = ["1️⃣", "2️⃣", "3️⃣", "4️⃣", "5️⃣", "6️⃣", "7️⃣", "8️⃣", "9️⃣", "🔟"], LINE = "━━━━━━━━━━━━━━━";
function specsOf(i) { var p = pid(i.id); return p && p.specs ? p.specs.filter(function (s) { return s.label != "الماركة"; }).slice(0, 4).map(function (s) { return s.label + ": " + s.value; }).join(" • ") : ""; }
/* رسالة الطلب المنسّقة: بيانات العميل، المنتجات (الكود والمواصفات والكمية والسعر)، الحساب، الملاحظات */
function orderMsg(T, name, phone, adr, note, ref) {
  var L = ["🛒 *طلب جديد — " + (cfg().siteName || "ALjazeera") + "*", LINE, "🔖 رقم الطلب: *" + ref + "*", "📅 " + new Date().toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }), "", "👤 *بيانات العميل*", "الاسم: " + name, "الهاتف: " + phone, T.dm == "delivery" ? "🚚 التوصيل إلى: " + adr : "🏬 الاستلام: من المحل", "", "🧾 *المنتجات (" + T.items.length + ")*"];
  T.items.forEach(function (i, k) {
    var sp = specsOf(i);
    L.push((NUMS[k] || (k + 1) + ".") + " *" + i.n + "*", "   الكود: " + i.id);
    if (sp) L.push("   المواصفات: " + sp);
    L.push("   الكمية: " + i.q + (i.p ? " × " + money(i.p) + " = *" + money(i.p * i.q) + "*" : " — السعر بالاستفسار"), "");
  });
  L.push(LINE, "المجموع: " + money(T.sub) + (T.ask ? " + " + T.ask + " بالاستفسار" : ""));
  if (T.disc) L.push("🎟️ الخصم (" + T.cp.code + "): -" + money(T.disc));
  if (T.dm == "delivery") L.push("🚚 التوصيل: " + (T.ship ? money(T.ship) : (dl().price || dl().freeFrom ? "مجاني" : "يُحدَّد لاحقًا")));
  L.push("💰 *الإجمالي: " + money(T.total) + "*" + (T.ask ? " + المنتجات بالاستفسار" : ""));
  if (note) L.push("", "📝 ملاحظات: " + note);
  L.push("", "شكرًا لثقتكم 🌟");
  return L.join("\n");
}
function send() {
  var mt = cfg().maintenance || {}; if (mt.disableCheckout || !ALJ.can("checkout")) { showErr(mt.message || "الطلبات متوقفة مؤقتًا"); return; }
  var T = totals(); if (!T.items.length) { showErr("السلة فارغة"); return; }
  if (T.dm == "none") { showErr("افصل المنتجات (توصيل / استلام من المحل) في طلبين مستقلين"); return; }
  var bad = T.items.filter(function (i) { return !pid(i.id).inStock; });
  if (bad.length) { showErr("منتج غير متوفر في السلة: " + bad[0].n + " — احذفه للمتابعة"); return; }
  var name = $("#nm").value.trim(), cc = $("#ccode").value, ph = validPhone(cc, $("#ph").value), adr = T.dm == "delivery" ? $("#ad").value.trim() : "", note = $("#nt").value.trim();
  if (name.length < 2) { showErr("اكتب اسمك من فضلك"); $("#nm").focus(); return; }
  if (!ph) { showErr(cc == "+20" ? "اكتب رقم موبايل مصري صحيح (مثال: 01012345678)" : "اكتب رقم هاتف صحيح"); $("#ph").focus(); return; }
  if (T.dm == "delivery" && adr.length < 5) { showErr("اكتب عنوان التوصيل بالتفصيل"); $("#ad").focus(); return; }
  showErr("");
  ALJ.lsS("alj_nm", name); ALJ.lsS("alj_ph", $("#ph").value.trim()); ALJ.lsS("alj_cc", cc); if (adr) ALJ.lsS("alj_ad", adr);
  var ref = refId(), phone = cc + ph;
  var msg = orderMsg(T, name, phone, adr, note, ref);
  var go = function () {
  var order = { ref: ref, t: Date.now(), name: name, phone: phone, cc: cc, address: adr, note: note, method: T.dm, coupon: T.cp ? T.cp.code : "", items: T.items, sub: T.sub, discount: T.disc, shipping: T.ship, total: T.total, ask: T.ask };
    try { ALJ.notifyTelegram && ALJ.notifyTelegram("🛒 *طلب جديد* " + ref + "\n" + T.items.map(function (i) { return "• " + i.n + " ×" + i.q; }).join("\n") + "\n💰 " + money(T.total) + (T.ask ? " + استفسار" : "") + "\n👤 " + name + " — " + phone + (adr ? "\n📍 " + adr : "\n🏬 استلام من المحل") + (note ? "\n📝 " + note : "")); } catch (e) { console.warn(e); }
  var list = ld("alj_orders"); list.unshift({ ref: ref, t: order.t, name: name, phone: phone, items: T.items.map(function (i) { return { id: i.id, n: i.n, q: i.q, p: i.p }; }), total: T.total, ask: T.ask, method: T.dm, full: order }); sv("alj_orders", list.slice(0, 30));
  try { ALJ.recordOrder && ALJ.recordOrder(order); } catch (e) { console.warn(e); }
  var u = wa(msg), w = window.open(u, "_blank", "noopener"); if (!w) location.href = u;
  ST.cart.length = 0; sv("alj_cart", ST.cart); ALJ.lsS("alj_coupon", ""); ALJ.cnt();
  ALJ.openModal('<div class="okm"><i class="ti ti-circle-check"></i><h2>تم تجهيز طلبك</h2><p>أكمل الإرسال من واتساب. رقم طلبك:</p><b class="ref ltr">' + ref + '</b><p class="fine">احتفظ بالرقم لمتابعة الطلب. ستجده أيضًا في صفحة «طلباتي».</p><div class="cacts" style="justify-content:center;margin-top:10px"><a class="btn b1" href="' + B + '/orders/">طلباتي</a><a class="btn b2" href="' + B + '/store/">متابعة التسوق</a></div></div>', "");
  ALJ.renderCart("cart");
  };
  ALJ.openModal('<div class="cfm"><h2>مراجعة الطلب وتأكيده</h2><p class="sub">هذه هي الرسالة التي ستُرسَل إلى واتساب. راجعها ثم اضغط «تأكيد وإرسال».</p><pre class="wam">' + esc(msg) + '</pre><div class="cacts" style="justify-content:center"><button class="btn b1" type="button" id="cfm"><i class="ti ti-brand-whatsapp"></i>تأكيد وإرسال عبر واتساب</button><button class="btn b2" type="button" data-mclose>رجوع للتعديل</button></div></div>', "");
  var cb = document.getElementById("cfm"); if (cb) cb.addEventListener("click", function () { cb.disabled = true; go(); });
}
function ld(k) { try { var v = JSON.parse(localStorage.getItem(k)); return Array.isArray(v) ? v : []; } catch (e) { return []; } }

/* ---------- طلباتي ---------- */
var ORD_ST = {}, OST = { pending: "قيد المراجعة", processing: "قيد التجهيز", confirmed: "تم التأكيد", shipped: "تم الشحن", delivered: "تم التسليم", completed: "مكتمل", cancelled: "ملغي", canceled: "ملغي" };
function fmtDate(t) { try { return new Date(t).toLocaleString("ar-EG", { dateStyle: "medium", timeStyle: "short" }); } catch (e) { return ""; } }
ALJ.renderOrders = function () {
  var L = ld("alj_orders"), el = $("#ol"), canSync = !!(ALJ.env && ALJ.env.SUPABASE_URL && ALJ.env.SUPABASE_ANON_KEY) && L.some(function (x) { return x.db; });
  $("#oc").textContent = L.length ? L.length + " طلب" : ""; $("#oacts").innerHTML = (canSync && L.length ? '<button class="btn b2" type="button" id="osync"><i class="ti ti-refresh"></i>تحديث الحالة</button>' : "") + (L.length ? '<button class="btn cb2" type="button" id="oclr"><i class="ti ti-trash"></i>مسح السجل</button>' : "");
  if (!L.length) { el.innerHTML = '<div class="empty"><i class="ti ti-receipt-2" style="font-size:38px"></i><p>لا توجد طلبات على هذا الجهاز بعد.</p><a class="btn b1" href="' + B + '/store/">تصفح المتجر</a></div>'; return; }
  el.innerHTML = L.map(function (o) {
    var s = o.db ? ORD_ST[o.ref] : null, badge = s ? '<span class="bd ' + (/cancel/.test(s.status) ? "bad" : /deliver|complet/.test(s.status) ? "ok" : "warn") + '">' + esc(OST[s.status] || s.status) + "</span>" : '<span class="bd neu">أُرسل عبر واتساب</span>';
    return '<div class="ord"><div class="oh"><b class="ltr">' + esc(o.ref) + "</b>" + badge + "<small>" + esc(fmtDate(o.t)) + '</small></div><ul>' + o.items.map(function (i) { return "<li>" + esc(i.n) + " × " + i.q + "</li>"; }).join("") + '</ul><div class="of"><b>' + money(o.total) + (o.ask ? " + استفسار" : "") + '</b><span class="cacts"><button class="btn b2" data-reo="' + esc(o.ref) + '"><i class="ti ti-repeat"></i>إعادة الطلب</button><a class="btn b2" target="_blank" rel="noopener" href="' + wa("بخصوص طلبي رقم " + o.ref) + '"><i class="ti ti-brand-whatsapp"></i>استفسار</a><button class="rm" data-od="' + esc(o.ref) + '" aria-label="حذف"><i class="ti ti-trash"></i></button></span></div></div>';
  }).join("");
};

/* ---------- الصيانة ---------- */
function svcMsg() {
  var a = [].map.call(document.querySelectorAll(".fault.on"), function (x) { return x.dataset.t; }), d = $("#sd").value.trim(), m = $("#sm").value.trim(), n = $("#snm").value.trim();
  return "السلام عليكم، أرغب في حجز موعد صيانة.\n" + (n ? "الاسم: " + n + "\n" : "") + (m ? "الجهاز: " + m + "\n" : "") + (a.length ? "المشكلة: " + a.join("، ") + "\n" : "") + (d ? "التفاصيل: " + d + "\n" : "") + (a.length || d ? "" : "سأشرح المشكلة هنا.\n");
}

ALJ.initViews = function () {
  var C = cfg(), FL = (C.services && C.services.length ? C.services : [{ label: "الجهاز بطيء", icon: "ti-gauge" }]);
  $("#fl2").innerHTML = FL.map(function (f) { return '<button type="button" class="fault" aria-pressed="false" data-t="' + esc(f.label) + '"><i class="ti ' + esc(f.icon || "ti-tool") + '"></i>' + esc(f.label) + "</button>"; }).join("");
  $("#fl2").onclick = function (e) { var b = e.target.closest(".fault"); if (b) b.setAttribute("aria-pressed", b.classList.toggle("on")); };
  $("#sgo").onclick = function () {
    var m = svcMsg(), u = wa(m), w = window.open(u, "_blank", "noopener"); if (!w) location.href = u;
    try { ALJ.notifyTelegram && ALJ.notifyTelegram("🔧 *طلب صيانة جديد*\n" + m.replace(/^السلام عليكم، أرغب في حجز موعد صيانة\.\n/, "")); } catch (e) { }
  };
  $("#cacts").onclick = function (e) { if (e.target.closest("[data-clear]")) { ST.cart.length = 0; sv("alj_cart", ST.cart); ALJ.cnt(); ALJ.renderCart("cart"); } };
  $("#db").onclick = function (e) {
    var q = e.target.closest("[data-q]"), r = e.target.closest("[data-r]"), u = e.target.closest("[data-u]"), m = e.target.closest("[data-m]");
    if (m) { if (ALJ.addCart(m.dataset.m, 1)) toast("تمت الإضافة إلى السلة"); return; }
    if (q) { var c = ST.cart.filter(function (x) { return x.id == q.dataset.q; })[0]; if (c) c.q = Math.min(99, Math.max(1, c.q + (+q.dataset.d))); }
    if (r) { var i = ST.cart.findIndex(function (x) { return x.id == r.dataset.r; }); if (i > -1) ST.cart.splice(i, 1); }
    if (u) { var j = ST.fav.indexOf(u.dataset.u); if (j > -1) ST.fav.splice(j, 1); }
    sv("alj_cart", ST.cart); sv("alj_fav", ST.fav); ALJ.cnt(); ALJ.syncHearts(); ALJ.renderCart(mode);
  };
  $("#df").addEventListener("click", function (e) {
    if (e.target.closest("#snd")) { send(); return; }
    var dm = e.target.closest("[data-dm]"); if (dm) { ALJ.lsS("alj_dm", dm.dataset.dm); drawSummary(); return; }
    if (e.target.closest("#cpa")) {
      var v = $("#cpn").value.trim(), c = findCoupon(v);
      if (!v) { ALJ.lsS("alj_coupon", ""); drawSummary(); return; }
      if (!c) { ALJ.lsS("alj_coupon", ""); drawSummary(); showErr("كود الخصم غير صحيح"); return; }
      ALJ.lsS("alj_coupon", c.code); drawSummary(); if (totals().cp) toast("تم تطبيق الكوبون ✓");
    }
  });
  $("#df").addEventListener("change", function (e) { if (e.target.id == "ccode") ALJ.lsS("alj_cc", e.target.value); });
  $("#ol").onclick = function (e) {
    var re = e.target.closest("[data-reo]"), d = e.target.closest("[data-od]"), L = ld("alj_orders");
    if (re) { var o = L.filter(function (x) { return x.ref == re.dataset.reo; })[0], n = 0; if (o) { o.items.forEach(function (i) { if (pid(i.id) && ALJ.addCart(i.id, i.q)) n++; }); toast(n ? "أُضيفت المنتجات المتاحة إلى السلة" : "المنتجات لم تعد متاحة"); if (n) ALJ.nav("/cart/"); } }
    if (d) { sv("alj_orders", L.filter(function (x) { return x.ref != d.dataset.od; })); ALJ.renderOrders(); }
  };
  $("#oacts").onclick = function (e) {
    if (e.target.closest("#oclr")) { if (confirm("مسح سجل الطلبات من هذا الجهاز؟")) { sv("alj_orders", []); ALJ.renderOrders(); } }
    if (e.target.closest("#osync") && ALJ.fetchOrderStatuses) { toast("جاري التحديث..."); ALJ.fetchOrderStatuses(ld("alj_orders").filter(function (o) { return o.db; }).map(function (o) { return o.ref; })).then(function (m) { ORD_ST = m || {}; ALJ.renderOrders(); toast("تم التحديث"); }).catch(function () { toast("تعذر التحديث الآن"); }); }
  };
  // روابط قديمة بصيغة #p-12 / #store ...
  var m = /^#p-(\d+)$/.exec(location.hash), L = { "#store": "/store/", "#service": "/service/", "#about": "/about/", "#terms": "/terms/", "#cart": "/cart/", "#favs": "/favorites/", "#top": "/" }, leg = null;
  if (m) { ALJ.P().forEach(function (p) { if (String(p.legacyId) == m[1]) leg = p; }); }
  var u = leg ? purl(leg) : (L[location.hash] ? B + L[location.hash] : null); if (u) { try { history.replaceState(null, "", u); } catch (e) { } }
};
})();
