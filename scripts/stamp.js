#!/usr/bin/env node
// ترقيم ملفات الواجهة ببصمة محتواها (?v=<hash>) + نسخة الـ Service Worker — جزء من npm run build نفسه
// حتى لا يعتمد وصول التعديلات للزائر على scripts/finalize.js (الذي لا يعمل على الاستضافة الحالية).
const { stampAll } = require("./lib/stamp");
const r = stampAll();
console.log(`✔ بصمة الأصول: ${r.assets} ملف — ${r.pages} صفحة مرقّمة — نسخة SW: ${r.REV}`);
