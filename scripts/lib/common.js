// دوال مشتركة بين سكربتات البناء
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..", "..");
const IMG_EXT = [".svg", ".jpg", ".jpeg", ".png", ".webp", ".avif"];

function readJson(file, fallback) {
  try {
    // BOM + CRLF آمنين
    return JSON.parse(fs.readFileSync(file, "utf8").replace(/^\uFEFF/, ""));
  } catch (e) {
    if (fallback !== undefined) return fallback;
    throw e;
  }
}

function esc(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// مسار المنتج في الرابط: كل جزء يتعمله encode لوحده
function encodePath(id) {
  return String(id).split("/").map(encodeURIComponent).join("/");
}

function truncate(str, max) {
  str = String(str || "").replace(/\s+/g, " ").trim();
  return str.length <= max ? str : str.slice(0, max - 1).trimEnd() + "…";
}

function siteUrl(config) {
  return String(config.siteUrl || "").trim().replace(/\/+$/, "");
}

function listDirs(dir) {
  return fs.readdirSync(dir).filter((f) => fs.statSync(path.join(dir, f)).isDirectory());
}

// سعر بأشكاله الشائعة → رقم: 8200 / "8,200" / "8،200" / "8200 ج.م" / "٨٢٠٠ جنيه" / "EGP 8,200"
const AR_DIGITS = /[\u0660-\u0669\u06F0-\u06F9]/g;
function toAsciiDigits(s) {
  return String(s).replace(AR_DIGITS, (d) => {
    const c = d.charCodeAt(0);
    return String(c >= 0x06F0 ? c - 0x06F0 : c - 0x0660);
  });
}
function numPrice(v) {
  if (v === null || v === undefined || v === "") return null;
  if (typeof v === "number") return Number.isFinite(v) && v >= 0 ? v : null;
  let s = toAsciiDigits(String(v)).trim();
  if (!s) return null;
  s = s.replace(/ج\.?\s?م|جنيه(?:ات)?|egp|le\b|l\.e\b|ريال|درهم|دولار|\$|€/gi, " ");
  s = s.replace(/[,،\u066C\u202F\u00A0\s]/g, "");
  s = s.replace(/[^0-9.]/g, "");
  if (!s || s === ".") return null;
  const n = Number(s);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

module.exports = { fs, path, ROOT, IMG_EXT, readJson, esc, encodePath, truncate, siteUrl, listDirs, numPrice, toAsciiDigits };
