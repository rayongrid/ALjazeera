#!/usr/bin/env node
// وضع التطوير: يعيد بناء الفهرس والصفحات تلقائيًا عند تعديل products/ أو data/config.json
const fs = require("fs"), path = require("path"), cp = require("child_process");
const ROOT = path.join(__dirname, "..");
let t = null, running = false, again = false;
function build() {
  if (running) { again = true; return; } running = true;
  cp.exec("node scripts/build-index.js && node scripts/build-pages.js", { cwd: ROOT }, (e, o, er) => { process.stdout.write(o || ""); if (e) console.error(er); running = false; if (again) { again = false; build(); } });
}
function sched() { clearTimeout(t); t = setTimeout(build, 300); }
build();
const watchDir = (d) => { try { fs.watch(d, { recursive: true }, (ev, f) => { if (f && /\.(json|jpe?g|png|webp|svg|avif)$/i.test(f)) sched(); }); } catch (e) { console.warn("المراقبة المتداخلة غير مدعومة هنا — أعد التشغيل بعد التعديل:", e.message); } };
watchDir(path.join(ROOT, "products")); fs.watchFile(path.join(ROOT, "data", "config.json"), { interval: 500 }, sched);
console.log("👀 مراقبة products/ و data/config.json (Ctrl+C للإيقاف)");
require("./serve.js");
