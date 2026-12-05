# المفاتيح الاختيارية (ENV)

**الموقع شغال كامل بواتساب حتى لو مفيش أي مفتاح.** المفاتيح دي بتفعّل ميزات إضافية فقط.
الملف `data/env.json` بيتولّد وقت البناء من متغيرات البيئة (GitHub Secrets) ومش بيتعمل له Commit.

| المتغير | بيفعّل | ملاحظة |
|---|---|---|
| `SUPABASE_URL` + `SUPABASE_ANON_KEY` | تسجيل الأوردرات + شاشة الأوردرات في الأدمن + تحديث حالة الطلب في «طلباتي» | المفتاح العام (anon) آمن: الجداول مقفولة بـ RLS والموقع بيقدر بس ينادي `place_order` و`get_orders_status` |
| `TELEGRAM_SITE_BOT_TOKEN` + `TELEGRAM_ADMIN_CHAT_IDS` | إشعار تليجرام فوري لكل طلب/طلب صيانة | ⚠️ التوكن بيظهر في كود المتصفح (ده طبيعي في أي موقع ثابت). استخدم **بوت مخصص للإشعارات فقط** مش بوت فيه صلاحيات تانية، وارجع اعمل له Revoke لو اتسرّب |
| `TELEGRAM_CHANNEL_BOT_TOKEN` + `TELEGRAM_CHANNEL_ID` (Secrets فقط) | إعلان المنتجات الجديدة على قناة | workflow `telegram-notify.yaml`؛ و`SITE_URL` كـ Variable |

## إعداد Supabase (اختياري)
1. أنشئ مشروع على supabase.com، افتح **SQL Editor** والصق `supabase/migrations/001_orders.sql` ثم Run.
2. انسخ **Project URL** و**anon public key** كـ GitHub Secrets (`SUPABASE_URL`, `SUPABASE_ANON_KEY`).
3. في برنامج الأدمن: الإعدادات ← ربط Supabase (الرابط + `service_role`). **الـ service_role ما تحطهوش في الموقع أبدًا.**
4. (اختياري) `npm run sync-sql` بيولّد `supabase/sync/products.sql` لنسخ الكتالوج لجدول `catalog_products`.

## Cloudflare Web Analytics
حط التوكن في `data/config.json → analytics.cloudflareToken` (أو من الأدمن) والإحصائيات هتظهر في شاشة «إحصائيات الموقع».

## رابط الموقع و sitemap
حدّد رابط موقعك الحقيقي (https://…) في `data/config.json → siteUrl` (أو من "بيانات الموقع" في برنامج الأدمن/Studio)، أو كـ GitHub Variable باسم `SITE_URL`.
من غير رابط حقيقي بيتخطّى البناء ملف `sitemap.xml` (بدل ما يولّد روابط غلط). كل نشر بيولّد صفحة لكل منتج + الـ sitemap تلقائيًا.
> الموقع مصمّم للاستضافة على جذر الدومين (Cloudflare Workers/Pages أو دومين خاص). استضافة GitHub Pages "مشروع فرعي" (`user.github.io/repo/`) هتكسر المسارات.
