# متغيرات النشر: ماذا يوضع في GitHub وماذا يوضع في Cloudflare

كل المتغيرات **اختيارية** عدا ما يُذكر؛ فالموقع يعمل كاملًا عبر واتساب دون أي منها. لا تضع أي رمز سري داخل ملفات المستودع.

## 1) GitHub — المستودع ← Settings ← Secrets and variables ← Actions

### Secrets (أسرار)
| الاسم | الغرض | مطلوب؟ |
|---|---|---|
| `SUPABASE_URL` | رابط مشروع Supabase (Project URL) | اختياري |
| `SUPABASE_ANON_KEY` | المفتاح العام anon | اختياري |
| `SUPABASE_DB_URL` | رابط اتصال Postgres (Settings ← Database ← Connection string ← URI). عند وجوده يُنشئ كل نشر الجداول والدوال ويحدّثها **تلقائيًا** (ملفات `supabase/migrations`) | اختياري (موصى به مع Supabase) |
| `TELEGRAM_SITE_BOT_TOKEN` | رمز بوت إشعارات الطلبات | اختياري |
| `TELEGRAM_ADMIN_CHAT_IDS` | أرقام محادثات المدراء مفصولة بفواصل | اختياري |
| `TELEGRAM_CHANNEL_BOT_TOKEN` + `TELEGRAM_CHANNEL_ID` | إعلان المنتجات الجديدة على قناة (يدوي فقط حاليًا) | اختياري |
| `PAGES_ADMIN_TOKEN` | رمز بصلاحية Pages لتفعيل GitHub Pages تلقائيًا | اختياري |

### Variables (متغيرات)
| الاسم | الغرض |
|---|---|
| `SITE_URL` | الرابط الحقيقي للموقع (يُستخدم في خريطة الموقع) |
| `SITE_BASE_PATH` | لتجاوز المسار الفرعي؛ القيمة `none` تعني المسار الجذري |

> لتفعيل GitHub Pages: Settings ← Pages ← Source = **GitHub Actions**.

## 2) Cloudflare — Workers/Pages ← Settings ← Variables and Secrets (Build)
| الاسم | الغرض |
|---|---|
| `SITE_URL` | الرابط الحقيقي (مثل https://yoursite.workers.dev) |
| `SUPABASE_URL` · `SUPABASE_ANON_KEY` | نفس القيم أعلاه (اختياري) |
| `TELEGRAM_SITE_BOT_TOKEN` · `TELEGRAM_ADMIN_CHAT_IDS` | نفس القيم أعلاه (اختياري) |

- **أمر البناء (Build command):** `npm install && npm run build:prod`
- **مجلد النشر:** الجذر `.` (الملف `wrangler.jsonc` جاهز).
- لا يحتاج Cloudflare إلى `SUPABASE_DB_URL`؛ ضبط قاعدة البيانات يتم من خطوة GitHub (أو يدويًا مرة واحدة من SQL Editor).

## 3) ما يحدث تلقائيًا عند كل نشر
1. تثبيت الاعتماديات وتحويل كل الصور (PNG/JPG) إلى WebP.
2. ضبط قاعدة بيانات Supabase (إن عرّفت `SUPABASE_DB_URL`).
3. توليد `data/env.json` من الأسرار، وفهرس المنتجات، وصفحة لكل منتج، وفحص الأخطاء.
4. التجهيز النهائي (المسار الفرعي، ترقيم الملفات، وضع الصيانة) ثم النشر.
