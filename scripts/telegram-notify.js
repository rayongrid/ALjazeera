#!/usr/bin/env node
/**
 * يرسل إلى قناة تيليجرام إشعارًا بالمنتجات الجديدة (التي ظهرت في data/products.json ولم تكن في آخر نسخة منشورة).
 * يعمل من GitHub Actions (telegram-notify.yaml) يدويًا فقط. المتغيرات: TELEGRAM_CHANNEL_BOT_TOKEN, TELEGRAM_CHANNEL_ID, SITE_URL.
 * تُحفظ الحالة في .telegram/announced.json (ويُنشأ لها Commit تلقائي).
 */
const fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..");
const token = (process.env.TELEGRAM_CHANNEL_BOT_TOKEN || "").trim(), chat = (process.env.TELEGRAM_CHANNEL_ID || "").trim();
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "config.json"), "utf8"));
const base = (process.env.SITE_URL || cfg.siteUrl || "").replace(/\/+$/, "");
if (!token || !chat) { console.log("ℹ لا يوجد رمز أو قناة تيليجرام — تم التخطي"); process.exit(0); }
const data = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "products.json"), "utf8"));
const stateFile = path.join(ROOT, ".telegram", "announced.json");
let seen = null; try { seen = JSON.parse(fs.readFileSync(stateFile, "utf8")); } catch (e) { }
const ids = data.products.map((p) => p.id);
fs.mkdirSync(path.dirname(stateFile), { recursive: true });
if (!seen) { fs.writeFileSync(stateFile, JSON.stringify(ids, null, 1)); console.log("✔ أول تشغيل: سُجّل " + ids.length + " منتجًا دون إرسال"); process.exit(0); }
const fresh = data.products.filter((p) => !seen.includes(p.id) && p.badge !== undefined).slice(0, 10);
const esc = (s) => String(s).replace(/[_*\[\]()~`>#+\-=|{}.!\\]/g, "\\$&");
(async () => {
  for (const p of fresh) {
    const url = base + "/product/" + p.id.split("/").map(encodeURIComponent).join("/") + "/";
    const text = `🆕 *${esc(p.name)}*\n${p.brand ? esc(p.brand) + "\n" : ""}${p.price ? "💰 " + esc(p.price + " ج.م") + "\n" : ""}\n${esc(url)}`;
    const img = p.image && /\.(jpe?g|png|webp)$/i.test(p.image) && base ? base + "/" + p.image.split("/").map(encodeURIComponent).join("/") : null;
    const r = await fetch(`https://api.telegram.org/bot${token}/${img ? "sendPhoto" : "sendMessage"}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(img ? { chat_id: chat, photo: img, caption: text, parse_mode: "MarkdownV2" } : { chat_id: chat, text, parse_mode: "MarkdownV2" }) });
    console.log(r.ok ? "✔ أُرسل: " + p.name : "✖ فشل: " + p.name + " " + r.status);
  }
  fs.writeFileSync(stateFile, JSON.stringify(ids, null, 1));
})();
