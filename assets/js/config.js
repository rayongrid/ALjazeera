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
  window.ALJ_DATA_READY = getJson('/data/products.json')
    .then(function (d) { window.ALJ_DATA = d; window.ALJ_REV = d && d.rev || ''; return d; });
  window.ALJ_DATA_READY.catch(function () { /* يُعالَج في app.js */ });
})();
