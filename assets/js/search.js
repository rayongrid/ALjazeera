// ============================================================
//  محرك البحث العربي الذكي: توحيد الحروف والأرقام، قاموس مرادفات (عربي/إنجليزي)،
//  تحمّل أخطاء الكتابة (Levenshtein)، "هل تقصد؟"، وهاشتاجات المنتج.
//  يُبنى فوق أي كتالوج (فتدخل المنتجات الجديدة في البحث تلقائيًا).
// ============================================================
(function () {
  'use strict';

  function norm(v) {
    return String(v == null ? '' : v).normalize('NFKC').toLowerCase()
      .replace(/[\u0660-\u0669]/g, function (d) { return d.charCodeAt(0) - 1632; })
      .replace(/[\u06F0-\u06F9]/g, function (d) { return d.charCodeAt(0) - 1776; })
      .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه')
      .replace(/\s+/g, ' ').trim();
  }
  function tok(s) {
    return norm(s).replace(/(\d),(\d)/g, '$1$2').replace(/[^a-z0-9\u0600-\u06FF]+/g, ' ').trim().split(' ').filter(Boolean);
  }

  // أسماء الماركات بالعربي (للبحث بالعربي عن ماركة إنجليزي)
  var BRAND_AR = {
    'logitech': 'لوجيتك لوجيتيك', 'hp': 'اتش بي اتشبي هيوليت', 'a4tech': 'ايه فور تك a4', 'dell': 'ديل',
    'lenovo': 'لينوفو', 'redragon': 'ريدراجون ريد دراجون', 'anker': 'انكر', 'baseus': 'باسيوس بيسوس',
    'ugreen': 'يوجرين اوجرين', 'jbl': 'جي بي ال', 'targus': 'تارجس', 'sandisk': 'سانديسك',
    'kingston': 'كينجستون كنجستون', 'wd': 'ويسترن ديجيتال', 'samsung': 'سامسونج', 'seagate': 'سيجيت',
    'cooler master': 'كولر ماستر', 'havit': 'هافيت', 'arctic': 'ارتك اركتيك', 'generic': 'جنريك عادي',
    'asus': 'اسوس ايسوس', 'acer': 'ايسر', 'msi': 'ام اس اي', 'apple': 'ابل', 'xiaomi': 'شاومي',
    'huawei': 'هواوي', 'tp-link': 'تي بي لينك', 'tplink': 'تي بي لينك', 'razer': 'ريزر', 'corsair': 'كورسير',
    'hyperx': 'هايبر اكس', 'micronics': 'مايكرونيكس', 'intel': 'انتل', 'amd': 'ايه ام دي', 'nvidia': 'انفيديا',
    'crucial': 'كروشال', 'adata': 'ايداتا', 'transcend': 'ترانسيند', 'toshiba': 'توشيبا', 'belkin': 'بيلكن',
    'aula': 'اولا', 'kisonli': 'كيسونلي', 'gamma': 'جاما', 'akai': 'اكاي', 'margo': 'مارجو', 'point': 'بوينت',
    'bluechip': 'بلو شيب', 'syble': 'سايبال', 'fantech': 'فانتك', 'joyroom': 'جو روم', 'moxom': 'موكسوم',
    'oraimo': 'اوريمو', 'hikvision': 'هايك فيجن', 'dahua': 'داهوا', 'meetion': 'ميتيون', 'genius': 'جينيوس',
    'redragon': 'ريدراجون ريد دراجون', 'kisonli ': 'كيسونلي'
  };

  // [كلمة في الاسم, مرادفات تتضاف للبحث, هاشتاج]
  var KW = [
    ['لاسلكي', 'wireless ويرليس بدون سلك wifi', 'wireless'], ['سلكي', 'wired بسلك سلك', 'wired'],
    ['بلوتوث', 'bluetooth blutooth لاسلكي wireless', 'bluetooth'], ['العاب', 'gaming game gamer جيمنج جيمر', 'gaming'],
    ['rgb', 'اضاءه ليد led جيمنج gaming', 'RGB'], ['ميكانيكي', 'mechanical ميكانيكال gaming جيمنج', 'mechanical'],
    ['ميكروفون', 'mic microphone ميك مايك', 'mic'], ['شاحن', 'charger power adapter', 'charger'],
    ['واط', 'watt شحن سريع fast charge', 'fast_charge'], ['usb-c', 'type c تايب سي تايبسي', 'type_c'],
    ['hdmi', 'اتش دي ام اي شاشه تلفزيون', 'HDMI'], ['حقيبه', 'bag backpack شنطه جنطه', 'bag'],
    ['غلاف', 'case cover sleeve جراب', 'case'], ['ظهر', 'backpack شنطه ظهر', 'backpack'], ['كتف', 'shoulder', 'shoulder'],
    ['للماء', 'waterproof ضد الماء', 'waterproof'], ['ssd', 'solid state اس اس دي هارد سريع', 'SSD'],
    ['خارجي', 'external محمول portable هارد', 'external'], ['داخلي', 'internal', 'internal'],
    ['تيرابايت', 'tb تيرا terabyte 1tb 2tb', 'TB'], ['جيجابايت', 'gb جيجا gigabyte', 'GB'],
    ['فلاش', 'flash drive usb فلاشه ميموري', 'flash'], ['بطاقه', 'sd micro sd كارت ميموري memory card', 'SD_card'],
    ['ram', 'رام ddr memory ذاكره عشوائيه', 'RAM'], ['ddr4', 'ram رام ddr', 'DDR4'], ['ddr5', 'ram رام ddr', 'DDR5'],
    ['بطاريه', 'battery', 'battery'], ['شاشه', 'screen display lcd', 'screen'],
    ['كاميرا', 'webcam ويب كام camera ميتنج زوم zoom', 'webcam'], ['تبريد', 'cooling cooler fan مروحه ستاند', 'cooling'],
    ['مروحه', 'fan كولر مراوح', 'fan'], ['معجون', 'thermal paste حراري سيلكون', 'thermal_paste'],
    ['صامت', 'silent هادي بدون صوت', 'silent'], ['للطي', 'foldable portable محمول', 'foldable'],
    ['مجموعه', 'combo set طقم بكج', 'combo'], ['مكتبيه', 'office مكتب مكتبي', 'office'],
    ['مروحتين', 'dual fan', 'dual_fan'], ['حامل', 'stand ستاند holder', 'stand'], ['كابل', 'cable كيبل سلك وصله', 'cable'],
    ['محول', 'adapter converter تحويل', 'adapter'], ['وصله', 'cable كيبل وصله', 'cable'],
    ['سماعه', 'headphone headset earphone هيدفون هيدسيت', 'headphone'], ['اذن', 'earbuds earphone ايربودز', 'earbuds'],
    ['لابتوب', 'laptop notebook نوت بوك لاب', 'laptop'], ['مجدول', 'braided قوي متين', 'braided'],
    ['مرتفع', 'stand ارتفاع حامل', 'stand'], ['usb', 'يو اس بي', 'USB'], ['قرص صلب', 'hdd hard disk هارد ديسك', 'HDD'],
    ['راوتر', 'router wifi واي فاي شبكه', 'router'], ['ماوس', 'mouse فاره', 'mouse'], ['كيبورد', 'keyboard لوحه مفاتيح', 'keyboard']
  ];

  var S = { P: [], V: {}, VK: [] };

  // تجهيز كل منتج للبحث: tk = كلمات البحث، ht = وسوم
  function index(products, categories, extraBrandAliases) {
    var catBy = {};
    categories.forEach(function (c) { catBy[c.slug] = c; });
    var alias = Object.assign({}, BRAND_AR);
    Object.keys(extraBrandAliases || {}).forEach(function (k) { alias[norm(k)] = extraBrandAliases[k]; });

    products.forEach(function (p) {
      var c = catBy[p.category] || { name: '', keywords: '' };
      var n = norm(p.name);
      var t = [p.name, p.brand, alias[norm(p.brand)] || '', c.name, p.keywords || '', 'اصلي original'];
      var ht = [];
      if (p.brand) ht.push(p.brand.replace(/ /g, '_'));
      if (c.name) ht.push(c.name.replace(/ /g, '_'));
      KW.forEach(function (k) {
        if (n.indexOf(norm(k[0])) > -1) { t.push(k[1]); t.push(k[0]); var tg = k[0].replace(/ /g, '_'); if (ht.indexOf(tg) < 0) ht.push(tg); }
      });
      var b = p.badgeKind;
      if (b === 'new') t.push('جديد new وصل حديثا');
      if (b === 'best') t.push('الاكثر مبيعا best seller مطلوب');
      if (p.badge && b === 'custom') t.push(p.badge);
      if (p.oldPrice) t.push('خصم عرض تخفيض اوفر sale offer discount ' + p.oldPrice);
      t.push(p.price ? 'جنيه egp ' + p.price : 'استفسر سعر');
      (p.specs || []).forEach(function (s) { t.push(s.label + ' ' + s.value); });
      var seen = {}, tk = [];
      tok(t.join(' ')).forEach(function (w) { if (!seen[w]) { seen[w] = 1; tk.push(w); } });
      p.tk = tk; p.ht = ht.slice(0, 8);
    });

    S.P = products; S.V = {};
    products.forEach(function (p) {
      p.name.split(/\s+/).forEach(function (w) {
        var t = tok(w);
        if (t.length === 1 && t[0].length > 2 && !/\d/.test(t[0]) && !S.V[t[0]]) S.V[t[0]] = w;
      });
      p.tk.forEach(function (t) { if (t.length > 2 && !/\d/.test(t) && !S.V[t]) S.V[t] = t; });
    });
    S.VK = Object.keys(S.V);
  }

  function lev(a, b, m) {
    var al = a.length, bl = b.length;
    if (Math.abs(al - bl) > m) return m + 1;
    var p = [], c, i, j, mn;
    for (j = 0; j <= bl; j++) p[j] = j;
    for (i = 1; i <= al; i++) {
      c = [i]; mn = i;
      for (j = 1; j <= bl; j++) {
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1));
        if (c[j] < mn) mn = c[j];
      }
      if (mn > m) return m + 1;
      p = c;
    }
    return p[bl];
  }

  function wscore(p, w) {
    var tk = p.tk, best = 0, l = w.length, i, t;
    for (i = 0; i < tk.length; i++) {
      t = tk[i];
      if (t === w) return 4;
      if (t.indexOf(w) === 0) best = Math.max(best, 3);
      else if (t.indexOf(w) > -1) best = Math.max(best, 2);
    }
    if (best || /\d/.test(w)) return best;
    var lim = l < 4 ? 0 : l < 7 ? 1 : 2;
    if (!lim) return 0;
    for (i = 0; i < tk.length; i++) {
      t = tk[i];
      if ((Math.abs(t.length - l) <= lim && lev(w, t, lim) <= lim) || (t.length > l && lev(w, t.slice(0, l), lim) <= lim)) return 1;
    }
    return 0;
  }
  function qw(q) {
    return tok(q).map(function (w) { return w.length > 4 && w.indexOf('ال') === 0 ? w.slice(2) : w; })
      .filter(function (w) { return w.length > 1; });
  }
  function score(p, Q) {
    var s = 0;
    for (var i = 0; i < Q.length; i++) { var x = wscore(p, Q[i]); if (!x) return 0; s += x; }
    // الكلمة في أول الاسم أهم من اللي في وسطه: «لابتوب HP» تسبق «كيبورد لابتوب»
    var nt = tok(p.name);
    for (var j = 0; j < Q.length; j++) {
      var idx = nt.indexOf(Q[j]);
      if (idx === 0) s += 4; else if (idx === 1) s += 1;
    }
    return s;
  }

  // «هل تقصد؟» — تصحيح الكلمة إلى أقرب كلمة موجودة فعلًا في الكتالوج
  function dym(q) {
    var ch = 0;
    var ws = tok(q).map(function (w) {
      if (w.length < 3 || /\d/.test(w)) return w;
      var w2 = w.length > 4 && w.indexOf('ال') === 0 ? w.slice(2) : w, i, b = null, bd = 9,
        lim = w2.length < 4 ? 1 : w2.length < 7 ? 2 : 3;
      for (i = 0; i < S.VK.length; i++) if (S.VK[i].indexOf(w2) > -1) return w;
      for (i = 0; i < S.VK.length; i++) {
        var d = lev(w2, S.VK[i], lim);
        if (d < bd) { bd = d; b = S.VK[i]; }
      }
      if (b && bd <= lim) { ch = 1; return S.V[b]; }
      return w;
    });
    if (!ch) return '';
    var res = ws.join(' '), Q = qw(res);
    return Q.length && S.P.some(function (p) { return score(p, Q) > 0; }) ? res : '';
  }

  // تظليل الجزء المطابق في الاسم (بعد الـ escape)
  function highlight(text, q) {
    var safe = String(text == null ? '' : text).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
    var Q = qw(q).filter(function (w) { return w.length > 1; });
    if (!Q.length) return safe;
    // نظلّل بالكلمات الأصلية (قبل التوحيد) إن ظهرت حرفيًا
    var raw = tok(q).filter(function (w) { return w.length > 1; });
    raw.forEach(function (w) {
      var esc = w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      try { safe = safe.replace(new RegExp('(' + esc + ')', 'ig'), '<mark>$1</mark>'); } catch (e) { /* تجاهل */ }
    });
    return safe;
  }

  window.ALJSearch = { norm: norm, tok: tok, qw: qw, index: index, score: score, dym: dym, highlight: highlight, lev: lev };
})();
