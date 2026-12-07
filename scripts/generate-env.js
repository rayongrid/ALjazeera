#!/usr/bin/env node
// يولّد data/env.json من متغيرات البيئة (GitHub Secrets / Cloudflare Variables).
// أي متغير ناقص يُوضع "" حتى يبقى الموقع يعمل دون أخطاء.
// إن كان الملف موجودًا أصلًا (مثلًا وُلِّد في خطوة سابقة) ولا توجد متغيرات بيئة فنتركه كما هو.
const fs = require("fs");
const path = require("path");

const keys = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "TELEGRAM_SITE_BOT_TOKEN", "TELEGRAM_ADMIN_CHAT_IDS"];
const out = path.join(__dirname, "..", "data", "env.json");

let existing = {};
try { existing = JSON.parse(fs.readFileSync(out, "utf8")); } catch (e) { /* لا يوجد ملف */ }

const output = {};
for (const k of keys) output[k] = (process.env[k] || existing[k] || "").trim();

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(output, null, 2));
console.log("✔ data/env.json");
const missing = keys.filter((k) => !output[k]);
if (missing.length) console.log("ℹ متغيرات فارغة (اختيارية — يعمل الموقع عبر واتساب بدونها): " + missing.join(", "));
