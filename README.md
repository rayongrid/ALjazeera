# ALjazeera — متجر إكسسوارات كمبيوتر ولابتوب وصيانة

موقع ثابت (Static) سريع بدون خادم، **يتحكم فيه بالكامل برنامج الأدمن (Flutter/Dart)** عبر GitHub. الطلب بيتم بواتساب **بدون أي حسابات أو تسجيل دخول**.

## هيكل المشروع
```
index.html                 هيكل الصفحة (SPA) — بيتولّد منه كل الصفحات
assets/css/style.css       تصميم ALjazeera (كحلي/أزرق/برتقالي) + إضافات
assets/js/config.js        تحميل config.json / env.json / products.json
assets/js/search.js        بحث عربي ذكي (تصحيح أخطاء، مرادفات، "هل تقصد؟")
assets/js/app.js           النواة: البطاقات، المتجر، المنتج، التنقل، ساعات العمل، المقارنة
assets/js/cart.js          السلة، الكوبونات، التوصيل، إرسال الطلب، طلباتي، الصيانة
assets/js/layout.js        محرك التخطيط لكل جهاز (يقرأ data/layout.json — بيتعدّل من ALjazeera Studio)
assets/js/extras.js        تيليجرام، Supabase (اختياري)، تخصيص شكل المنتج، التحليلات، PWA
products/<cat>/<slug>/     data.json + صور (1.jpg 2.jpg …) ، و category.json لكل تصنيف
themes/products/           تخصيص شكل منتجات (من الأدمن)
data/config.json           إعدادات المتجر (من الأدمن أو يدويًا)
data/products.json         الكتالوج المبني (بيتولّد: npm run build)
scripts/                   build-index / build-pages / check / serve / watch / webp / icons ...
supabase/migrations/       جداول الأوردرات (اختياري)
.github/workflows/         نشر تلقائي + تليجرام + keep-alive
sw.js, manifest.json       PWA (تثبيت + عمل جزئي بدون إنترنت)
```

## التشغيل المحلي
```bash
npm run build      # يبني products.json + كل الصفحات + sitemap + يفحص المشروع
npm run serve      # http://localhost:8080
npm run dev        # بيعيد البناء تلقائيًا لما تعدّل في products/ أو config.json
npm test           # اختبار شامل (محتاج: npm i --no-save jsdom)
```
> الموقع لازم يتفتح من سيرفر (مش بنقرة مزدوجة على index.html) لأنه بيحمّل ملفات JSON.

## إضافة منتج
من برنامج الأدمن (الأسهل)، أو يدويًا: أنشئ فولدر `products/<cat>/<slug>/` فيه `data.json` وصور، ثم `npm run build`.
حقول `data.json`: `name, brand, price, oldPrice, currency, badge, description, specs[], priceMode[price|text|whatsapp], priceText, whatsapp, inStock, stock, keywords, order, hidden`.
- **order**: الأكبر = الأحدث (يظهر أولًا في "الأحدث").
- **badge**: `جديد` أو `الأكثر مبيعاً` بتدخل في أقسام الرئيسية؛ أي نص تاني بيظهر كشارة عادية.
- مفيش صورة؟ بيظهر أيقونة التصنيف بلون التصنيف تلقائيًا.

## صفحة لكل منتج + sitemap (تلقائي)
`npm run build` (وتلقائيًا مع كل نشر) بيولّد `product/<تصنيف>/<منتج>/index.html` لكل منتج و`store/<تصنيف>/` لكل تصنيف + `sitemap.xml` + `robots.txt`. المنتج الجديد من تطبيق الموبايل أو Studio بياخد صفحته أول ما الـ workflow يخلّص.

## النشر
1. ارفع المشروع على GitHub (فرع `main`).
2. **GitHub Pages**: Settings → Pages → Source = *GitHub Actions*. الـ workflow `deploy.yaml` بيبني وينشر مع كل Push.
   أو **Cloudflare Workers/Pages**: اربط الريبو وأمر البناء `npm run build` (فيه `wrangler.jsonc` جاهز مع SPA fallback).
3. حدّث `siteUrl` في `data/config.json` أو ضيف GitHub Variable باسم `SITE_URL` (مهم لـ sitemap ومعاينة المشاركة).
4. المفاتيح الاختيارية (Supabase / تليجرام): راجع `ENV_SETUP.md`.

## المميزات
راجع `CHANGELOG.md` للقائمة الكاملة (اللي اتضاف + اللي اتعمد تركه).
