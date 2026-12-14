#!/usr/bin/env node
/**
 * تحويل كل الصور إلى WebP تلقائيًا (أخف وأسرع للمستخدم).
 * يشمل: صور المنتجات، أيقونات التصنيفات، الشعار والصور الداخلية للموقع.
 * يستثني ما يلزم بصيغته الأصلية: أيقونات التطبيق (PNG) وصورة المشاركة og-image (JPG).
 * يعدّل المراجع تلقائيًا (config.json و category.json) ويحذف الأصل بعد التحويل.
 * يعمل في خطوة النشر (GitHub Actions / Cloudflare) بعد تثبيت sharp: npm i --no-save sharp
 * ويتخطى بهدوء إن لم تتوفر sharp (مثل المعاينة المحلية)، فلا يتعطل البناء.
 */
const { fs, path, ROOT } = require("./lib/common");
let sharp;
try { sharp = require("sharp"); } catch (e) { console.log("ℹ تخطي تحويل الصور إلى WebP: المكتبة sharp غير مثبتة (npm i --no-save sharp)"); process.exit(0); }

const EXT = /\.(png|jpe?g)$/i;
const SKIP = [/[\\/]assets[\\/]img[\\/]icons[\\/]/, /og-image\.(jpe?g|png)$/i, /[\\/]node_modules[\\/]/, /[\\/]\.git[\\/]/];
const MAX = 1600; // أقصى بُعد بالبكسل
const QUALITY = 82;

function walk(dir, out) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (SKIP.some((r) => r.test(p))) continue;
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out); else if (EXT.test(f)) out.push(p);
  }
  return out;
}

(async () => {
  const files = walk(ROOT, []);
  const renamed = new Map(); // المسار القديم النسبي ← الجديد
  let saved = 0;
  for (const f of files) {
    const out = f.replace(EXT, ".webp");
    try {
      const before = fs.statSync(f).size;
      const buf = await sharp(f).rotate().resize({ width: MAX, height: MAX, fit: "inside", withoutEnlargement: true }).webp({ quality: QUALITY }).toBuffer();
      fs.writeFileSync(out, buf);
      fs.unlinkSync(f);
      saved += before - buf.length;
      renamed.set(path.relative(ROOT, f).split(path.sep).join("/"), path.relative(ROOT, out).split(path.sep).join("/"));
    } catch (e) { console.warn("⚠ تعذّر تحويل", f, e.message); }
  }
  // تحديث المراجع في config.json و category.json
  const patch = (file) => {
    if (!fs.existsSync(file)) return;
    let t = fs.readFileSync(file, "utf8"), o = t;
    for (const [from, to] of renamed) { t = t.split(from).join(to); const bn = path.basename(from); if (path.dirname(file).endsWith(path.dirname(from).split("/").pop() || "")) t = t.split('"' + bn + '"').join('"' + path.basename(to) + '"'); }
    if (t !== o) fs.writeFileSync(file, t);
  };
  patch(path.join(ROOT, "data", "config.json"));
  const prodDir = path.join(ROOT, "products");
  if (fs.existsSync(prodDir)) for (const c of fs.readdirSync(prodDir)) patch(path.join(prodDir, c, "category.json"));
  console.log(`✔ حُوِّلت ${renamed.size} صورة إلى WebP — وُفِّر ${(saved / 1048576).toFixed(2)} م.ب`);
})();
