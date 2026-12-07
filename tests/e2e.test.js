// اختبار شامل للموقع (بيحاكي المتصفح بـ jsdom): npm i --no-save jsdom && npm test
const { JSDOM, VirtualConsole } = require("jsdom");
const cp = require("child_process"), path = require("path");
const BASE = "http://localhost:8099";
const srv = cp.spawn(process.execPath, [path.join(__dirname, "..", "scripts", "serve.js")], { env: { ...process.env, PORT: "8099" }, stdio: "ignore" });
process.on("exit", () => srv.kill());
const errs = [];
async function open(path, pre) {
  const vc = new VirtualConsole();
  vc.on("jsdomError", (e) => errs.push("JSDOM " + path + ": " + (e.detail && e.detail.stack || e.message).split("\n").slice(0,3).join(" | ")));
  vc.on("error", (e) => errs.push("console.error " + path + ": " + e));
  const dom = await JSDOM.fromURL(BASE + path, {
    runScripts: "dangerously", resources: "usable", pretendToBeVisual: true, virtualConsole: vc,
    beforeParse(w) {
      w.fetch = (u, o) => fetch(new URL(u, BASE).href, o);
      w.matchMedia = (q) => ({ matches: /max-width:(599|1024)px/.test(q) ? false : /min-width:1025/.test(q), addEventListener() {}, removeEventListener() {} });
      w.scrollTo = () => {}; w.Element.prototype.scrollTo = function(){}; w.HTMLElement.prototype.scrollIntoView = () => {};
      w.opened = []; w.open = (u) => { w.opened.push(u); return {}; };
      w.confirm = () => true;
      if (pre) pre(w);
    },
  });
  const w = dom.window;
  await new Promise((r) => { const t = setInterval(() => { if (w.ALJ && w.ALJ.ST && w.document.querySelector("#cats").children.length) { clearInterval(t); r(); } }, 50); setTimeout(() => { clearInterval(t); r(); }, 6000); });
  await new Promise((r) => setTimeout(r, 3400)); // intro + rails
  return w;
}
const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) errs.push("ASSERT " + m); };
(async () => {
  await new Promise((r) => setTimeout(r, 800));
  let w = await open("/");
  let d = w.document;
  ok(d.querySelectorAll("#cats .tl").length === 9, "تصنيفات الرئيسية: " + d.querySelectorAll("#cats .tl").length);
  ok(d.querySelectorAll("#r-best .card").length > 0, "شريط الأكثر مبيعاً: " + d.querySelectorAll("#r-best .card").length);
  ok(d.querySelectorAll("#r-off .card").length > 0, "شريط العروض");
  ok(!d.querySelector("#intro"), "الانترو اتشال");
  // البحث
  w.ALJ.nav("/store/?q=" + encodeURIComponent("لوجتك ماوس")); await new Promise(r=>setTimeout(r,300));
  const n1 = d.querySelectorAll("#gd .card").length; ok(n1 > 0, "بحث بخطأ إملائي 'لوجتك ماوس' => " + n1);
  w.ALJ.nav("/store/mouse/"); await new Promise(r=>setTimeout(r,300));
  ok(d.querySelectorAll("#gd .card").length > 0 && d.querySelector("#stt").textContent === "ماوس", "صفحة تصنيف ماوس");
  // منتج
  const first = d.querySelector("#gd .card a[href^='/product/']").getAttribute("href");
  w.ALJ.nav(first); await new Promise(r=>setTimeout(r,300));
  ok(!d.querySelector("#v-product").hidden && d.querySelector("#pdi h1").textContent.length > 2, "صفحة المنتج " + first);
  ok(d.querySelectorAll("#spt tr").length >= 4, "جدول المواصفات " + d.querySelectorAll("#spt tr").length);
  ok(d.querySelectorAll('script[type="application/ld+json"]').length === 1, "LD واحد فقط");
  // سلة
  d.querySelector("#pdi .add").click(); d.querySelector("#pdi .add").click();
  ok(w.ALJ.ST.cart.length === 1 && w.ALJ.ST.cart[0].q === 2, "إضافة للسلة x2");
  w.ALJ.nav("/cart/"); await new Promise(r=>setTimeout(r,300));
  ok(d.querySelectorAll("#db .li").length === 1 && !d.querySelector("#df").hidden, "عرض السلة");
  d.querySelector("#snd").click();
  ok(/اكتب اسمك/.test(d.querySelector("#cerr").textContent), "تحقق الاسم");
  d.querySelector("#nm").value = "أحمد محمد"; d.querySelector("#ph").value = "0101234"; d.querySelector("#snd").click();
  ok(/موبايل/.test(d.querySelector("#cerr").textContent), "تحقق الموبايل");
  d.querySelector("#ph").value = "01012345678"; d.querySelector("#snd").click();
  ok(/عنوان/.test(d.querySelector("#cerr").textContent), "تحقق العنوان");
  d.querySelector("#ad").value = "القاهرة مدينة نصر شارع 1"; d.querySelector("#snd").click();
  ok(w.opened.length === 1 && /wa\.me\/201060200718/.test(w.opened[0]), "فتح واتساب: " + (w.opened[0]||"").slice(0,60));
  ok(decodeURIComponent(w.opened[0]).includes("ALJ-") && decodeURIComponent(w.opened[0]).includes("+201012345678"), "رسالة فيها رقم الطلب والهاتف");
  ok(w.ALJ.ST.cart.length === 0, "السلة اتفرغت");
  ok(!d.querySelector("#mdl").hidden && /ALJ-/.test(d.querySelector("#mdb").textContent), "نافذة تأكيد الطلب");
  w.ALJ.nav("/orders/"); await new Promise(r=>setTimeout(r,300));
  ok(d.querySelectorAll("#ol .ord").length === 1, "صفحة طلباتي");
  // مقارنة
  w.ALJ.nav("/store/mouse/"); await new Promise(r=>setTimeout(r,300));
  const cs = d.querySelectorAll("#gd .cmp"); cs[0].click(); cs[1].click();
  ok(!d.querySelector("#cmpbar").hidden && w.ALJ.ST.cmp.length === 2, "شريط المقارنة");
  d.querySelector("#cmpgo").click(); ok(d.querySelectorAll(".cmpt tr").length >= 4, "جدول المقارنة");
  w.ALJ.closeModal();
  // مفضلة
  d.querySelector("#gd .heart").click(); w.ALJ.nav("/favorites/"); await new Promise(r=>setTimeout(r,300));
  ok(d.querySelectorAll("#db .li").length === 1, "المفضلة");
  // خدمة
  w.ALJ.nav("/service/"); await new Promise(r=>setTimeout(r,300));
  ok(d.querySelectorAll("#fl2 .fault").length === 9, "أعطال الصيانة");
  d.querySelector("#fl2 .fault").click(); d.querySelector("#sgo").click(); ok(w.opened.length === 2 && /%D8%A7%D9%84%D8%AC%D9%87%D8%A7%D8%B2/.test(w.opened[1]), "إرسال صيانة");
  ok(/مفتوح|مغلق/.test(d.querySelector("#wbt").textContent), "حالة العمل: " + d.querySelector("#wbt").textContent + " / " + d.querySelector("#wbs").textContent);
  // 404 + legacy
  w.ALJ.nav("/product/mouse/nope/"); await new Promise(r=>setTimeout(r,200)); ok(!d.querySelector("#v-nf").hidden, "منتج غير موجود => صفحة 404");
  w.ALJ.nav("/product/5-logitech-mouse/"); await new Promise(r=>setTimeout(r,200)); ok(w.location.pathname.startsWith("/product/") && w.location.pathname.split("/").length === 5, "رابط قديم اتحوّل: " + w.location.pathname);
  // صفحة منتج ثابتة مباشرة
  w = await open("/product/mouse/logitech-mouse-1/"); d = w.document;
  ok(!d.querySelector("#v-product").hidden && /M171|لاسلكي/.test(d.querySelector("#pdi h1").textContent), "فتح منتج مباشرة: " + d.querySelector("#pdi h1").textContent);
  const real = errs.filter((e) => !/Could not load link/.test(e)); // الخطوط والأيقونات من CDN غير متاحة في jsdom
  console.log("\nERRORS:", real.length); real.forEach((e) => console.log(" -", e));
  process.exit(real.length ? 1 : 0);
})();
