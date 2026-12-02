// ============================================================
//  تحميل الإعدادات والبيانات — كلها من ملفات ثابتة (من غير حسابات):
//   data/config.json   → اسم المتجر، رقم واتساب، التواصل، ساعات العمل، التوصيل، الكوبونات...
//                        (بدون كاش عشان أي تعديل من برنامج الأدمن يوصل فورًا)
//   data/env.json      → مفاتيح اختيارية (Supabase anon + بوت تليجرام) بتتولّد وقت النشر
//   data/products.json → الكتالوج (بيتبني من فولدر products/)
// ============================================================
(function () {
  'use strict';
  function getJson(url, opts) {
    return fetch(url, opts || {}).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
      return r.json();
    });
  }
  window.ALJ_CONFIG_READY = getJson('/data/config.json', { cache: 'no-store' })
    .catch(function (e) { console.warn('تعذر تحميل data/config.json — هستخدم القيم الافتراضية', e); return {}; })
    .then(function (c) { window.ALJ_CONFIG = c || {}; return window.ALJ_CONFIG; });
  window.ALJ_ENV_READY = getJson('/data/env.json')
    .catch(function () { return {}; })
    .then(function (e) { window.ALJ_ENV = e || {}; return window.ALJ_ENV; });
  window.ALJ_DATA_READY = getJson('/data/products.json', { cache: 'no-cache' })
    .then(function (d) { window.ALJ_DATA = d; return d; });
  window.ALJ_DATA_READY.catch(function () { /* بيتعالج في app.js */ });
})();
