// بصمة محتوى لكل ملف واجهة (assets/js, assets/css) + نسخة الـ Service Worker.
// تُحسب من محتوى الملفات نفسها وقت البناء، فلا تعتمد على سكربت نشر خارجي (finalize) ليعمل الترقيم.
const { fs, path, ROOT } = require("./common");
const crypto = require("crypto");

const ASSET_DIRS = ["assets/js", "assets/css"];
const hash = (buf) => crypto.createHash("sha1").update(buf).digest("hex").slice(0, 10);

// خريطة: "assets/js/app.js" → بصمة
function assetHashes() {
  const map = {};
  for (const d of ASSET_DIRS) {
    const dir = path.join(ROOT, d);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir)) {
      const p = path.join(dir, f);
      if (fs.statSync(p).isFile()) map[d + "/" + f] = hash(fs.readFileSync(p));
    }
  }
  return map;
}

// نسخة واحدة للـ SW = بصمة كل ملفات الواجهة + نسخة البيانات (status.rev)
function buildRev(map, dataRev) {
  const all = Object.keys(map).sort().map((k) => k + ":" + map[k]).join("|");
  return crypto.createHash("sha1").update(all).update(String(dataRev || "")).digest("hex").slice(0, 12);
}

function htmlFiles(dir, out) {
  for (const f of fs.readdirSync(dir)) {
    if (["node_modules", ".git", ".github", "scripts", "tests", "supabase", "products", "themes"].includes(f)) continue;
    const p = path.join(dir, f);
    const st = fs.statSync(p);
    if (st.isDirectory()) htmlFiles(p, out);
    else if (f.endsWith(".html")) out.push(p);
  }
  return out;
}

function write(p, t) { fs.writeFileSync(p + ".tmp", t, "utf8"); fs.renameSync(p + ".tmp", p); }

// يرقّم كل روابط /assets/js|css/*.js|css في صفحات HTML ببصمة محتوى الملف، ويضع نسخة الـ SW
function stampAll() {
  const map = assetHashes();
  let dataRev = "";
  try { dataRev = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "status.json"), "utf8")).rev || ""; } catch (e) { }
  const REV = buildRev(map, dataRev);
  let pages = 0;
  for (const f of htmlFiles(ROOT, [])) {
    const before = fs.readFileSync(f, "utf8");
    const after = before.replace(/(\/assets\/(?:js|css)\/[A-Za-z0-9._-]+\.(?:js|css))\?v=[\w.-]*/g, (m, p) => {
      const key = p.replace(/^\//, "");
      return p + "?v=" + (map[key] || REV);
    });
    if (after !== before) { write(f, after); pages++; }
  }
  const swp = path.join(ROOT, "sw.js");
  if (fs.existsSync(swp)) {
    const sw = fs.readFileSync(swp, "utf8").replace(/const VER = "alj-[^"]*"/, 'const VER = "alj-' + REV + '"');
    write(swp, sw);
  }
  return { REV, pages, assets: Object.keys(map).length };
}

module.exports = { assetHashes, buildRev, stampAll };
