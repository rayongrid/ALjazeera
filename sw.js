// Service Worker — ALjazeera
// - ملفات الموقع الثابتة (CSS/JS/أيقونات): كاش أولًا + تحديث في الخلفية
// - data/*.json: الشبكة أولًا (عشان تعديلات الأدمن توصل فورًا) وبعدين الكاش لو مفيش نت
// - صفحات HTML: الشبكة أولًا، ولو مفيش نت نرجع لآخر نسخة أو للرئيسية
// - مفيش تدخل في طلبات واتساب/تليجرام/Supabase (دومين تاني)
const VER = "alj-v1.2.0";
const SHELL = ["/", "/assets/css/style.css?v=1.2.0", "/assets/js/config.js?v=1.2.0", "/assets/js/search.js?v=1.2.0", "/assets/js/app.js?v=1.2.0", "/assets/js/cart.js?v=1.2.0", "/assets/js/layout.js?v=1.2.0", "/assets/js/extras.js?v=1.2.0", "/manifest.json"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VER).then((c) => Promise.allSettled(SHELL.map((u) => c.add(u)))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

async function networkFirst(req) {
  try {
    const res = await fetch(req);
    if (res && res.ok) { const c = await caches.open(VER); c.put(req, res.clone()); }
    return res;
  } catch (err) {
    const hit = await caches.match(req, { ignoreSearch: false });
    if (hit) return hit;
    if (req.mode === "navigate") return (await caches.match("/")) || Response.error();
    return Response.error();
  }
}
async function staleWhileRevalidate(req) {
  const c = await caches.open(VER), hit = await c.match(req);
  const net = fetch(req).then((res) => { if (res && res.ok) c.put(req, res.clone()); return res; }).catch(() => hit);
  return hit || net;
}

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  if (req.mode === "navigate" || url.pathname.startsWith("/data/")) { e.respondWith(networkFirst(req)); return; }
  if (/^\/(assets|products|themes)\//.test(url.pathname)) { e.respondWith(staleWhileRevalidate(req)); return; }
});
