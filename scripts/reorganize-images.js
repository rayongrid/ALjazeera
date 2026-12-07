#!/usr/bin/env node
// ترتيب أسماء الصور داخل كل منتج إلى 1.ext 2.ext 3.ext … (الأولى = الرئيسية). ويبقى main.* الأول.
const { fs, path, ROOT, IMG_EXT, listDirs } = require("./lib/common");
const dir = path.join(ROOT, "products"); let moved = 0;
for (const c of listDirs(dir)) for (const s of listDirs(path.join(dir, c))) {
  const p = path.join(dir, c, s);
  const files = fs.readdirSync(p).filter((f) => IMG_EXT.includes(path.extname(f).toLowerCase())).sort((a, b) => (/^main\./i.test(a) ? -1 : /^main\./i.test(b) ? 1 : a.localeCompare(b, "en", { numeric: true })));
  const tmp = files.map((f, i) => { const t = `__tmp_${i}${path.extname(f).toLowerCase()}`; fs.renameSync(path.join(p, f), path.join(p, t)); return t; });
  tmp.forEach((t, i) => { const n = `${i + 1}${path.extname(t)}`; fs.renameSync(path.join(p, t), path.join(p, n)); moved++; });
}
console.log(`✔ تم ترتيب ${moved} صورة`);
