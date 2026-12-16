/* ============================================================
   التحديث الفوري + الإشعارات + موافقة الكوكيز
   - التحديث الفوري: يفحص ملفًا صغيرًا (data/status.json) كل بضع ثوانٍ وعند العودة للصفحة؛
     وإذا تغيّرت نسخة البيانات يُعاد تحميل الإعدادات والمنتجات والإشعارات وتُحدَّث الصفحة دون إعادة تحميلها.
   - لا يُخزَّن شيء من هذه البيانات في المتصفح (no-store).
   - الإشعارات: زر جرس لكل زائر يعرض ما تنشره لوحة الإدارة (data/notifications.json).
   ============================================================ */
(function () {
  'use strict';
  var B = window.ALJ_BASE || '';
  var ALJ = window.ALJ, $ = function (s) { return document.querySelector(s); };
  var esc = function (x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var LS = {
    g: function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
    s: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  };
  var cfg = function () { return window.ALJ_CONFIG || {}; };

  /* ---------- موافقة الكوكيز ---------- */
  function consent() { return LS.g('alj_ck') || (document.cookie.indexOf('alj_ck=') > -1 ? decodeURIComponent((document.cookie.match(/alj_ck=([^;]+)/) || [])[1] || '') : ''); }
  ALJ.consent = consent;
  function setConsent(v) {
    LS.s('alj_ck', v);
    try { document.cookie = 'alj_ck=' + v + ';max-age=31536000;path=/;SameSite=Lax' + (location.protocol === 'https:' ? ';Secure' : ''); } catch (e) { }
    if (ALJ.afterConfig) ALJ.afterConfig(cfg());
  }
  function cookieBanner() {
    var c = (cfg().cookies || {}); if (c.enabled === false || consent()) return;
    try { if (window.top !== window) return; } catch (e) { return; } // لا تظهر داخل المعاينة في برنامج الإدارة
    if ($('#ckb')) return;
    var d = document.createElement('div'); d.id = 'ckb'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'موافقة ملفات تعريف الارتباط');
    d.innerHTML = '<div class="ckt"><i class="ti ti-cookie"></i><div><b>نحترم خصوصيتك</b><p>' + esc(c.text || 'يستخدم هذا الموقع ملفات تعريف الارتباط (الكوكيز) والتخزين المحلي في متصفحك لحفظ سلة مشترياتك ومفضلتك وتحسين تجربتك وقياس عدد الزيارات. هل توافق على ذلك؟') + '</p></div></div><div class="cka"><button type="button" class="btn b1" data-ck="all">أوافق</button><button type="button" class="btn b2" data-ck="essential">الضرورية فقط</button></div>';
    d.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ck]'); if (!b) return;
      setConsent(b.dataset.ck); d.classList.add('out'); setTimeout(function () { d.remove(); }, 450);
      ALJ.toast(b.dataset.ck === 'all' ? 'شكرًا لك، تم حفظ اختيارك' : 'سنستخدم الملفات الضرورية فقط');
    });
    document.body.appendChild(d);
    requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add('in'); }); });
  }

  /* ---------- الإشعارات ---------- */
  var known = null; // معرّفات الإشعارات المعروفة (لاكتشاف الجديد أثناء التصفح)
  function notes() {
    var n = window.ALJ_NOTES || {}; if (n.enabled === false) return [];
    var now = Date.now();
    return (n.items || []).filter(function (x) {
      if (!x || !x.id || x.active === false) return false;
      if (x.startsAt && Date.parse(x.startsAt) > now) return false;
      if (x.expiresAt && Date.parse(x.expiresAt) < now) return false;
      return true;
    }).sort(function (a, b) { return (Date.parse(b.createdAt) || 0) - (Date.parse(a.createdAt) || 0); });
  }
  function seen() { try { var v = JSON.parse(LS.g('alj_nseen') || '[]'); return Array.isArray(v) ? v : []; } catch (e) { return []; } }
  function unread() { var s = seen(); return notes().filter(function (x) { return s.indexOf(x.id) < 0; }); }
  function bellBtn() {
    var b = $('#nb'); if (b) return b;
    var row = $('.hrow'), fv = $('#fv'); if (!row) return null;
    b = document.createElement('button'); b.type = 'button'; b.id = 'nb'; b.className = 'ic'; b.hidden = true; b.setAttribute('aria-label', 'الإشعارات');
    b.innerHTML = '<i class="ti ti-bell"></i><span class="cnt z" id="nc">0</span>';
    row.insertBefore(b, fv || null);
    b.addEventListener('click', openNotes);
    return b;
  }
  function drawBell(ring) {
    var b = bellBtn(); if (!b) return;
    var n = (window.ALJ_NOTES || {}).enabled === false ? 0 : notes().length;
    b.hidden = !n; var u = unread().length, c = $('#nc');
    if (c) { c.textContent = u > 9 ? '9+' : u; c.classList.toggle('z', !u); }
    b.classList.toggle('has', !!u);
    if (ring && u) { b.classList.remove('ring'); void b.offsetWidth; b.classList.add('ring'); }
  }
  var LV = { info: ['ti-info-circle', 'info'], promo: ['ti-discount-2', 'promo'], warning: ['ti-alert-triangle', 'warn'], success: ['ti-circle-check', 'ok'] };
  function ago(s) {
    var t = Date.parse(s); if (!t) return ''; var m = Math.round((Date.now() - t) / 60000);
    if (m < 1) return 'الآن'; if (m < 60) return 'منذ ' + m + ' دقيقة'; var h = Math.round(m / 60); if (h < 24) return 'منذ ' + h + ' ساعة';
    var d = Math.round(h / 24); return d < 30 ? 'منذ ' + d + ' يوم' : new Date(t).toLocaleDateString('ar-EG');
  }
  function openNotes() {
    var L = notes(), s = seen();
    var h = '<div class="mdh"><h2>الإشعارات</h2><button type="button" data-mclose aria-label="إغلاق"><i class="ti ti-x"></i></button></div><div class="nl">';
    if (!L.length) h += '<p class="nem"><i class="ti ti-bell-off"></i>لا توجد إشعارات حاليًا.</p>';
    L.forEach(function (x, i) {
      var lv = LV[x.type] || LV.info, link = x.link && /^(https?:|\/)/.test(x.link) ? x.link : '';
      if (link && link.charAt(0) === '/' && link.charAt(1) !== '/') link = B + link;
      h += '<div class="ni ' + lv[1] + (s.indexOf(x.id) < 0 ? ' nw' : '') + '" style="--i:' + i + '"><i class="ti ' + lv[0] + '"></i><div><b>' + esc(x.title) + '</b>' + (x.body ? '<p>' + esc(x.body) + '</p>' : '') + '<small>' + esc(ago(x.createdAt)) + '</small>' + (link ? '<a class="nlk" href="' + esc(link) + '"' + (/^https?:/.test(link) ? ' target="_blank" rel="noopener"' : ' data-mclose') + '>' + esc(x.linkText || 'عرض التفاصيل') + '<i class="ti ti-arrow-left"></i></a>' : '') + '</div></div>';
    });
    h += '</div>';
    ALJ.openModal(h, 'nmd');
    LS.s('alj_nseen', JSON.stringify(L.map(function (x) { return x.id; }).slice(0, 80))); drawBell();
  }

  /* ---------- التحديث الفوري ---------- */
  var rev = '', busy = false, tm = 0, bannerEl = null, etag = '';
  // فحص أخف: الفاصل الافتراضي دقيقتان (بدل 40 ثانية) وبحد أدنى دقيقة
  function interval() { var s = +(cfg().live && cfg().live.intervalSec) || 120; return Math.max(60, Math.min(600, s)) * 1000; }
  function gj(p, t) { return window.ALJ_getJson(p, t); }
  function applyAll(st) {
    if (busy) return; busy = true;
    if (window.ALJ_CAT_RESET) window.ALJ_CAT_RESET(); // حمولات التصنيفات تُعاد قراءتها بعد التحديث
    Promise.all([gj('/data/config.json', 2), gj('/data/index.json', 2), gj('/data/notifications.json', 1).catch(function () { return { enabled: false, items: [] }; })]).then(function (r) {
      var before = known || [];
      window.ALJ_NOTES = r[2]; window.ALJ_REV = r[1] && r[1].rev || (st && st.rev) || rev;
      rev = window.ALJ_REV;
      ALJ.refresh(r[0], r[1]);
      var ids = notes().map(function (x) { return x.id; }), fresh = notes().filter(function (x) { return before.indexOf(x.id) < 0 && seen().indexOf(x.id) < 0; });
      known = ids; drawBell(!!fresh.length);
      if (fresh.length) ALJ.toast('إشعار جديد: ' + fresh[0].title);
      cookieBanner();
    }).catch(function () { /* نحاول في الدورة التالية */ }).then(function () { busy = false; });
  }
  // فحص status.json بطلب شرطي (If-None-Match): استجابة 304 بلا جسم عندما لا يتغير شيء
  function check() {
    if (document.hidden || busy) return;
    var opt = { cache: 'no-store' };
    if (etag) opt.headers = { 'If-None-Match': etag };
    fetch(B + '/data/status.json', opt).then(function (r) {
      if (r.status === 304) return null; // لا تغيير
      var e = r.headers.get('ETag'); if (e) etag = e;
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.text();
    }).then(function (txt) {
      if (txt == null) return;
      var st; try { st = JSON.parse(txt); } catch (e) { return; }
      if (!st || !st.rev) return;
      if (!rev) { rev = st.rev; return; }
      if (st.rev !== rev || (st.down && !(cfg().maintenance || {}).siteDown)) applyAll(st);
    }).catch(function () { });
  }
  ALJ.checkNow = function () { busy = false; check(); };
  function schedule() { clearInterval(tm); tm = setInterval(check, interval()); }

  window.addEventListener('alj:ready', function () {
    rev = window.ALJ_REV || window.ALJ_REV0 || '';
    known = notes().map(function (x) { return x.id; });
    drawBell(false); cookieBanner(); schedule();
    if (ALJ.retryOrders) setTimeout(ALJ.retryOrders, 4000);
    // إشعار جديد لم يَرَه الزائر من قبل: نحرّك الجرس عند فتح الموقع
    if (unread().length) setTimeout(function () { drawBell(true); }, 2600);
  });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  window.addEventListener('online', check);
  window.addEventListener('focus', check);
  window.addEventListener('alj:refresh', function () { schedule(); });
})();
