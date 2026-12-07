/* ============================================================
   محرك التخطيط (Layout Engine) — يطبّق تعديلات المحرر المرئي من data/layout.json
   لكل جهاز لوحده: phone (≤599) / tablet (600–1024) / desktop (≥1025) — نفس نقاط توقف التصميم.
   التعديلات المدعومة: إخفاء عنصر، تغيير نص، تغيير ستايل، نقل عنصر لمكان تاني، وإضافة عناصر جديدة (أزرار/نصوص/صور/بانر/مسافة).
   - كل تغيير يُلغى ويُطبَّق من جديد عند تغيير الجهاز (فلا تراكم ولا تعارض).
   - إن لم يوجد ملف التخطيط أو كان فارغًا فلا تأثير على الموقع.
   ============================================================ */
(function () {
  'use strict';
  var DYN = '.grid,.rs,#cats,#db,#df,#ol,#sg,#catl,#act,#htg,#pdi,#pcr,#spt,#pdd,#pdv,#fl2,#fsoc,#ann,#cacts,#oacts,#cmpbar,#wb,.sgi,[data-name],[data-phone],[data-hours]';
  var SKIP = 'script,style,svg,noscript,#intro,#toast,#mdl,#ov2,#mnt,.alj-blk';
  var NO_TEXT = '#wb,#wbt,#wbs,#cn,#rc,#stt,#dt,#oc,[data-name],[data-phone],[data-hours]';
  var PROPS = ['color', 'background', 'background-color', 'font-size', 'font-weight', 'padding', 'margin', 'border-radius', 'border', 'width', 'max-width', 'height', 'min-height', 'text-align', 'gap', 'opacity', 'justify-content', 'align-items', 'flex-direction', 'display', 'box-shadow', 'letter-spacing'];
  var STATE = ['on', 'in', 'hid', 'rv', 'ps', 'z', 'pop', 'show', 'done', 'live', 'go', 'fo', 'has', 'noimg', 'ld'];
  var layout = { version: 1, devices: {} }, byKey = {}, scanned = false, undo = [], blockEls = [], texts = [], styleEl = null, lastDev = null, timer = 0;

  function device() { var w = window.innerWidth; return w <= 599 ? 'phone' : w <= 1024 ? 'tablet' : 'desktop'; }
  function safeSel(s) { return typeof s === 'string' && s.length < 400 && !/[{};<@\n\\]/.test(s); }
  function esc(k) { return String(k).replace(/\\/g, '\\\\').replace(/"/g, '\\"'); }
  function cssSel(r) { return r.k ? '[data-lid="' + esc(r.k) + '"]' : (safeSel(r.s) ? r.s : ''); }
  function okVal(v) { return typeof v === 'string' && v.length < 120 && !/[;{}<>\\]|url\(|expression|@import/i.test(v); }
  function cssText(map) {
    var o = '';
    Object.keys(map || {}).forEach(function (p) { if (PROPS.indexOf(p) > -1 && okVal(String(map[p]))) o += p + ':' + map[p] + '!important;'; });
    return o;
  }

  /* ---------- مفاتيح العناصر الثابتة (من الـ DOM الأصلي قبل أي تعديل) ---------- */
  function inDyn(el) { return !!(el.parentElement && el.parentElement.closest(DYN)); }
  function scan() {
    byKey = {}; scanned = true;
    (function walk(el, pk) {
      var kids = el.children, cnt = {}, i, c, t, k;
      for (i = 0; i < kids.length; i++) {
        c = kids[i]; t = c.tagName.toLowerCase(); cnt[t] = (cnt[t] || 0) + 1;
        if (c.matches(SKIP)) continue;
        k = c.id && /^[\w-]+$/.test(c.id) ? '#' + c.id : pk + '>' + t + ':nth-of-type(' + cnt[t] + ')';
        c.setAttribute('data-lid', k); byKey[k] = c;
        if (!c.matches(DYN)) walk(c, k);
      }
    })(document.body, 'body');
  }
  function keyOf(el) { return el && el.getAttribute ? el.getAttribute('data-lid') : null; }
  function stable(el) { return !!keyOf(el); }
  function canText(el) { return stable(el) && !el.matches(NO_TEXT) && !el.matches(DYN); }

  /* محدد لعناصر داخل قوائم ديناميكية (كروت/صفوف): بالـ class فقط */
  function patternSel(el) {
    var segs = [], cur = el, n = 0;
    while (cur && cur !== document.body && n < 3) {
      var cl = [].filter.call(cur.classList || [], function (c) { return STATE.indexOf(c) < 0 && /^[\w-]+$/.test(c); });
      if (cl.length) { segs.unshift(cur.tagName.toLowerCase() + '.' + cl.slice(0, 2).join('.')); n++; }
      else if (cur === el) segs.unshift(cur.tagName.toLowerCase());
      cur = cur.parentElement;
    }
    return segs.join(' ');
  }

  /* ---------- التطبيق ---------- */
  function place(el, ref, pos) {
    if (!ref || ref === el || el.contains(ref) || !ref.parentNode) return false;
    if (pos === 'before') ref.parentNode.insertBefore(el, ref);
    else if (pos === 'after') ref.parentNode.insertBefore(el, ref.nextSibling);
    else if (pos === 'start') ref.insertBefore(el, ref.firstChild);
    else if (pos === 'end') ref.appendChild(el);
    else return false;
    return true;
  }
  function revert() {
    while (blockEls.length) { var b = blockEls.pop(); if (b.parentNode) b.parentNode.removeChild(b); }
    while (undo.length) {
      var u = undo.pop();
      try { u.parent.insertBefore(u.el, u.next && u.next.parentNode === u.parent ? u.next : null); } catch (e) { /* حُذف العنصر */ }
    }
    while (texts.length) { var t = texts.pop(); t.node.data = t.data; }
  }
  function setText(el, text) {
    var nodes = [].filter.call(el.childNodes, function (n) { return n.nodeType === 3 && n.data.trim(); });
    if (!nodes.length) {
      if (el.children.length) return;
      el.appendChild(document.createTextNode('')); nodes = [el.lastChild];
    }
    var n = nodes[nodes.length - 1]; texts.push({ node: n, data: n.data }); n.data = text;
  }
  function okHref(h) { return typeof h === 'string' && /^(\/|#|https?:\/\/|tel:|mailto:|wa:)/.test(h) && !/^\/\//.test(h); }
  function okSrc(s) { return typeof s === 'string' && /^(\/?(assets|products)\/[\w\-./%]+|https:\/\/[^\s"'<>]+)$/.test(s) && s.indexOf('..') < 0; }
  function waUrl(msg) {
    var c = (window.ALJ && window.ALJ.cfgNow && window.ALJ.cfgNow()) || window.ALJ_CONFIG || {};
    return 'https://wa.me/' + String(c.whatsapp || '').replace(/\D/g, '') + (msg ? '?text=' + encodeURIComponent(msg) : '');
  }
  function build(b) {
    var el, t = b.t;
    if (t === 'button' || t === 'banner') {
      el = document.createElement('a'); var h = b.href || '';
      if (h.indexOf('wa:') === 0) { h = waUrl(h.slice(3)); el.target = '_blank'; el.rel = 'noopener'; }
      else if (/^https?:/.test(h)) { el.target = '_blank'; el.rel = 'noopener'; }
      if (okHref(b.href || '') || !b.href) el.setAttribute('href', h || '#'); else el.setAttribute('href', '#');
      if (t === 'button') {
        el.className = 'btn ' + (b.variant === 'b2' ? 'b2' : 'b1') + ' alj-blk';
        if (b.icon && /^ti-[a-z0-9-]+$/.test(b.icon)) { var i = document.createElement('i'); i.className = 'ti ' + b.icon; el.appendChild(i); }
        el.appendChild(document.createTextNode(b.label || ''));
      } else {
        el.className = 'alj-blk alj-bn';
        var s1 = document.createElement('b'); s1.textContent = b.label || ''; el.appendChild(s1);
        if (b.text) { var s2 = document.createElement('span'); s2.textContent = b.text; el.appendChild(s2); }
      }
    } else if (t === 'heading') { el = document.createElement('h2'); el.className = 't alj-blk'; el.textContent = b.text || ''; }
    else if (t === 'text') { el = document.createElement('p'); el.className = 'alj-blk alj-t'; el.textContent = b.text || ''; }
    else if (t === 'image') {
      if (!okSrc(b.src)) return null;
      el = document.createElement('img'); el.className = 'alj-blk alj-img'; el.src = b.src.charAt(0) === '/' || /^https/.test(b.src) ? b.src : '/' + b.src; el.alt = b.alt || ''; el.loading = 'lazy';
    } else if (t === 'spacer') { el = document.createElement('div'); el.className = 'alj-blk alj-sp'; el.style.height = Math.max(4, Math.min(400, +b.h || 24)) + 'px'; }
    else return null;
    el.setAttribute('data-blk', b.id);
    var ct = cssText(b.css); if (ct) el.style.cssText += ct.replace(/!important/g, '');
    return el;
  }
  function apply() {
    if (!scanned) scan();
    revert();
    var dev = device(), d = (layout.devices && layout.devices[dev]) || {}, css = '', rules = d.rules || [], blocks = d.blocks || [];
    rules.forEach(function (r) {
      var sel = cssSel(r); if (!sel) return;
      var el = r.k ? byKey[r.k] : null;
      if (r.hide) css += sel + '{display:none!important}';
      var ct = cssText(r.css); if (ct) css += sel + '{' + ct + '}';
      if (el && typeof r.text === 'string' && canText(el)) setText(el, r.text);
      if (el && r.move && r.move.k && byKey[r.move.k]) {
        var rec = { el: el, parent: el.parentNode, next: el.nextSibling };
        if (place(el, byKey[r.move.k], r.move.p)) undo.push(rec);
      }
    });
    blocks.forEach(function (b) {
      var a = b.a && byKey[b.a.k]; if (!a) return;
      var el = build(b); if (!el) return;
      if (place(el, a, b.a.p)) blockEls.push(el);
    });
    if (!styleEl) { styleEl = document.createElement('style'); styleEl.id = 'alj-layout'; document.head.appendChild(styleEl); }
    styleEl.textContent = css; lastDev = dev;
    window.dispatchEvent(new CustomEvent('alj:layout', { detail: { device: dev } }));
  }
  function setLayout(l) { layout = l && typeof l === 'object' && l.devices ? l : { version: 1, devices: {} }; if (scanned || document.body) apply(); }
  function schedule() { clearTimeout(timer); timer = setTimeout(function () { if (device() !== lastDev) apply(); }, 150); }

  window.ALJLayout = { device: device, scan: scan, keyOf: keyOf, stable: stable, canText: canText, patternSel: patternSel, setLayout: setLayout, getLayout: function () { return layout; }, apply: apply, byKey: function (k) { return byKey[k]; }, inDyn: inDyn, DYN: DYN };
  window.addEventListener('resize', schedule);
  window.addEventListener('alj:route', function () { apply(); });
  if (location.protocol !== 'file:') {
    fetch((window.ALJ_BASE || '') + '/data/layout.json?_=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && !window.__ALJ_STUDIO) setLayout(j); }).catch(function () { });
  }
})();
