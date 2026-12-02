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

module.exports = { fs, path, ROOT, IMG_EXT, readJson, esc, encodePath, truncate, siteUrl, listDirs };
