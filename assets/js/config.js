// ============================================================
//  تحميل الإعدادات والبيانات — كلها من ملفات ثابتة (دون حسابات):
//   data/config.json        ← إعدادات المتجر (من لوحة الإدارة)
//   data/env.json           ← مفاتيح اختيارية (Supabase / تيليجرام) تُولَّد وقت النشر
//   data/products.json      ← الكتالوج المبني من مجلد products/
//   data/notifications.json ← إشعارات الزوار (تُدار من التطبيقين)
//  القاعدة: لا يُخزَّن أي ملف من هذه الملفات في المتصفح (no-store) حتى يصل كل تحديث فورًا.
// ============================================================
(function () {
  'use strict';
  var B = window.ALJ_BASE || '';
  // تحميل JSON بلا تخزين مؤقت، مع محاولات إعادة (3) للأخطاء المؤقتة: انقطاع الشبكة أو أخطاء الخادم 5xx
  function getJson(path, tries) {
    tries = tries || 3;
    return fetch(B + path + (path.indexOf('?') < 0 ? '?_=' : '&_=') + Date.now(), { cache: 'no-store' }).then(function (r) {
      if (r.status >= 500 && tries > 1) throw new Error('retry');
      if (!r.ok) { var e = new Error('HTTP ' + r.status + ' ' + path); e.final = true; throw e; }
      return r.json();
    }).catch(function (e) {
      if ((e && e.final) || tries <= 1) throw e;
      return new Promise(function (res) { setTimeout(res, 700 * (4 - tries)); }).then(function () { return getJson(path, tries - 1); });
    });
  }
  window.ALJ_getJson = getJson;
  window.ALJ_CONFIG_READY = getJson('/data/config.json')
    .catch(function (e) { console.warn('تعذّر تحميل data/config.json — ستُستخدم القيم الافتراضية', e); return {}; })
    .then(function (c) { window.ALJ_CONFIG = c || {}; return window.ALJ_CONFIG; });
  window.ALJ_ENV_READY = getJson('/data/env.json', 1)
    .catch(function () { return {}; })
    .then(function (e) { window.ALJ_ENV = e || {}; return window.ALJ_ENV; });
  window.ALJ_NOTES_READY = getJson('/data/notifications.json', 1)
    .catch(function () { return { enabled: false, items: [] }; })
    .then(function (n) { window.ALJ_NOTES = n || { enabled: false, items: [] }; return window.ALJ_NOTES; });
  // الفهرس الخفيف فقط (بحث + بطاقات). تفاصيل المنتج (وصف/مواصفات/صور) تُحمَّل من data/cat/<slug>.json عند فتح صفحته.
  // ملفات الكتالوج: بلا كسر كاش (?_=) حتى تعمل إعادة المراجعة الشرطية (ETag → 304) بدل تحميل الجسم كل مرة
  function getJsonCached(path) {
    return fetch(B + path, { cache: 'default' }).then(function (r) {
      if (!r.ok) { var e = new Error('HTTP ' + r.status + ' ' + path); e.final = true; throw e; }
      return r.json();
    });
  }
  window.ALJ_DATA_READY = getJsonCached('/data/index.json')
    .then(function (d) { window.ALJ_DATA = d; window.ALJ_REV = d && d.rev || ''; return d; });
  var catCache = {};
  window.ALJ_CAT_READY = function (slug) {
    if (!slug) return Promise.reject(new Error('no category'));
    if (!catCache[slug]) {
      catCache[slug] = getJsonCached('/data/cat/' + encodeURIComponent(slug) + '.json').then(function (j) { return j || { products: [] }; });
      catCache[slug].catch(function () { delete catCache[slug]; });
    }
    return catCache[slug];
  };
  window.ALJ_CAT_RESET = function () { catCache = {}; };
  window.ALJ_DATA_READY.catch(function () { /* يُعالَج في app.js */ });
})();
