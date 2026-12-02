#!/usr/bin/env node
// يولّد data/env.json من متغيرات البيئة (GitHub Secrets / Cloudflare Variables).
// أي متغير ناقص بيتحط "" عشان الموقع يفضل شغال بدون أخطاء.
// لو الملف موجود أصلًا (مثلًا اتولّد في خطوة سابقة في الـ workflow) ومفيش متغيرات بيئة، بنسيبه زي ما هو.
const fs = require("fs");
const path = require("path");

const keys = ["SUPABASE_URL", "SUPABASE_ANON_KEY", "TELEGRAM_SITE_BOT_TOKEN", "TELEGRAM_ADMIN_CHAT_IDS"];
const out = path.join(__dirname, "..", "data", "env.json");

let existing = {};
try { existing = JSON.parse(fs.readFileSync(out, "utf8")); } catch (e) { /* مفيش ملف */ }

const output = {};
for (const k of keys) output[k] = (process.env[k] || existing[k] || "").trim();

fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, JSON.stringify(output, null, 2));
console.log("✔ data/env.json");
const missing = keys.filter((k) => !output[k]);
if (missing.length) console.log("ℹ متغيرات فاضية (اختيارية — الموقع شغال بواتساب فقط بدونها): " + missing.join(", "));
