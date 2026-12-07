#!/usr/bin/env node
// تحويل صور المنتجات (jpg/png) إلى webp لتقليل الحجم (اختياري). يتطلب: npm i sharp --no-save
const { fs, path, ROOT, listDirs } = require("./lib/common");
let sharp; try { sharp = require("sharp"); } catch (e) { console.error("ثبّت sharp الأول: npm i sharp --no-save"); process.exit(1); }
(async () => {
  const dir = path.join(ROOT, "products"); let n = 0;
  for (const c of listDirs(dir)) for (const s of listDirs(path.join(dir, c))) {
    const p = path.join(dir, c, s);
    for (const f of fs.readdirSync(p)) {
      if (!/\.(jpe?g|png)$/i.test(f)) continue;
      const out = path.join(p, f.replace(/\.(jpe?g|png)$/i, ".webp"));
      await sharp(path.join(p, f)).rotate().resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 82 }).toFile(out);
      fs.unlinkSync(path.join(p, f)); n++;
    }
  }
  console.log(`✔ تم تحويل ${n} صورة إلى webp — شغّل npm run build`);
})();
