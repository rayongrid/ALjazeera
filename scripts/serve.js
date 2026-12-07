#!/usr/bin/env node
// سيرفر محلي بسيط (بدون مكتبات) مع SPA fallback: npm run serve  →  http://localhost:8080
const http = require("http"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const T = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8", ".json": "application/json; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".webp": "image/webp", ".avif": "image/avif", ".xml": "application/xml", ".txt": "text/plain; charset=utf-8" };
const port = Number(process.env.PORT) || 8080;
http.createServer((req, res) => {
  let p; try { p = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch (e) { res.writeHead(400); return res.end("bad request"); }
  const PRE = process.env.PREFIX || ""; // لمحاكاة استضافة في مسار فرعي مثل GitHub Pages: PREFIX=/ALjazeera
  if (PRE) { if (p === PRE) p = "/"; else if (p.startsWith(PRE + "/")) p = p.slice(PRE.length); else { res.statusCode = 404; return res.end("not found"); } }
  res.setHeader("Cache-Control", "no-store");
  let f = path.normalize(path.join(ROOT, p));
  if (!f.startsWith(ROOT)) { res.writeHead(403); return res.end("forbidden"); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  if (!fs.existsSync(f) || !fs.statSync(f).isFile()) { f = path.join(ROOT, "index.html"); res.statusCode = path.extname(p) ? 404 : 200; }
  if (res.statusCode === 404) { res.end("not found"); return; }
  res.setHeader("Content-Type", T[path.extname(f).toLowerCase()] || "application/octet-stream");
  fs.createReadStream(f).pipe(res);
}).listen(port, () => console.log("▶ http://localhost:" + port));
