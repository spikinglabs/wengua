/**
 * Checks dist/wengua-minitool against the mini tool container rules
 * (https://miniapp-sandbox.xiaohongshu.com/minitool/doc): one HTML entry,
 * allowed file types, no inline scripts or handlers, no network, no eval.
 */
import { readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const pkg = join(dirname(fileURLToPath(import.meta.url)), "dist/wengua-minitool");
const allowed = new Set([".html", ".css", ".js", ".json", ".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg", ".woff", ".woff2", ".mp3", ".m4a", ".aac", ".wav", ".mp4"]);
const problems = [];
const files = readdirSync(pkg);
let total = 0;
for (const f of files) {
  total += statSync(join(pkg, f)).size;
  if (!allowed.has(extname(f))) problems.push(`file type not allowed: ${f}`);
}
if (files.filter((f) => f.endsWith(".html")).length !== 1) problems.push("needs exactly one .html entry");

const html = readFileSync(join(pkg, "index.html"), "utf8");
for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
  if (!/\bsrc="[^":]+\.js"/.test(m[1])) problems.push("script without a relative src");
  if (m[2].trim()) problems.push("inline script");
}
if (/\son[a-z]+\s*=/i.test(html)) problems.push("inline event handler");
if (/(src|href)="(https?:)?\/\//.test(html)) problems.push("external resource in HTML");

const js = readFileSync(join(pkg, "app.js"), "utf8");
for (const [re, what] of [
  [/\bfetch\s*\(/, "fetch"], [/XMLHttpRequest/, "XMLHttpRequest"], [/\beval\s*\(/, "eval"],
  [/new Function\b/, "new Function"], [/WebSocket|EventSource/, "WebSocket/SSE"],
  [/localStorage|indexedDB|document\.cookie/, "browser storage"], [/navigator\.clipboard/, "clipboard"],
  [/window\.open\b/, "window.open"], [/\bBigInt\b|\d+n\b(?![\w$])/, "BigInt (Chrome 67+)"],
  [/\?\?|\?\.[a-zA-Z_$(\[]/, "?? or ?. (not in Chrome 61)"],
  [/\.flatMap\(|\.flat\(|Object\.fromEntries|\.replaceAll\(|\.finally\(|\.at\(-?\d/, "API newer than Chrome 61"],
]) if (re.test(js)) problems.push(`app.js uses ${what}`);

const urls = (js.match(/https?:\/\/[^\s"'`)]+/g) || []).filter((u) => !u.startsWith("https://github.com/spikinglabs/wengua"));
if (urls.length) problems.push(`URLs in app.js: ${[...new Set(urls)].slice(0, 5).join(", ")}`);

console.log(`${files.length} files, ${(total / 1024).toFixed(0)} KB: ${files.join(", ")}`);
if (problems.length) { console.error(problems.map((p) => "✗ " + p).join("\n")); process.exit(1); }
console.log("✓ passes the mini tool checks");
