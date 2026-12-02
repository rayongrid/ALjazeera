#!/usr/bin/env node
// بيولّد ملف SQL (supabase/sync/products.sql) بنسخة من الكتالوج لجدول products في Supabase
// عشان تسجيل الطلبات يطابق الأسعار. (اختياري — لو مش مستخدم Supabase تجاهله)
const { fs, path, ROOT, readJson } = require("./lib/common");
const d = readJson(path.join(ROOT, "data", "products.json"));
const q = (v) => (v == null ? "null" : "'" + String(v).replace(/'/g, "''") + "'");
let sql = "-- مولَّد تلقائيًا بـ npm run sync-sql — شغّله في Supabase SQL Editor\nbegin;\n";
sql += "delete from public.catalog_products where id not in (" + d.products.map((p) => q(p.id)).join(",") + ");\n";
d.products.forEach((p) => { sql += `insert into public.catalog_products (id,name,price,in_stock) values (${q(p.id)},${q(p.name)},${p.price == null ? "null" : p.price},${p.inStock}) on conflict (id) do update set name=excluded.name, price=excluded.price, in_stock=excluded.in_stock;\n`; });
sql += "commit;\n";
const out = path.join(ROOT, "supabase", "sync"); fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, "products.sql"), sql); console.log("✔ supabase/sync/products.sql (" + d.products.length + " منتج)");
