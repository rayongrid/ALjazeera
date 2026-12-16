// Service Worker — ALjazeera
// القاعدة: لا يُخزَّن أي شيء قابل للتغيّر (المنتجات، الإعدادات، الإشعارات، الصفحات، الصور).
// ما يُخزَّن فقط: ملفات الواجهة الثابتة المُرقَّمة بنسخة (?v=…) لأنها لا تتغير أبدًا بالاسم نفسه.
// عند انقطاع الإنترنت تظهر صفحة offline.html بدل خطأ المتصفح.
const VER = "alj-0eb825ba9a2d";
const BASE = new URL(self.registration.scope).pathname.replace(/\/$/, "");
const OFFLINE = BASE + "/offline/";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VER).then((c) => c.add(new Request(OFFLINE, { cache: "reload" }))).catch(() => { }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VER).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener("fetch", (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== "GET" || url.origin !== location.origin) return;
  // الصفحات: الشبكة دائمًا، وعند الانقطاع صفحة «لا يوجد اتصال»
  if (req.mode === "navigate") {
    e.respondWith(fetch(req, { cache: "no-store" }).catch(() => caches.match(OFFLINE).then((r) => r || Response.error())));
    return;
  }
  // ملفات الواجهة المُرقَّمة فقط: كاش أولًا
  if (/\/assets\/(js|css)\//.test(url.pathname) && url.searchParams.has("v")) {
    e.respondWith(caches.open(VER).then((c) => c.match(req).then((hit) => hit || fetch(req).then((res) => { if (res && res.ok) c.put(req, res.clone()); return res; }))));
  }
  // غير ذلك (بيانات، صور، ثيمات): لا نتدخل إطلاقًا
});
