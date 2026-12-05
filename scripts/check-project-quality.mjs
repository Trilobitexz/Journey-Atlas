import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const failures = [];
const collect = directory => fs.readdirSync(path.join(root, directory), { withFileTypes: true }).flatMap(entry => {
  const relative = path.join(directory, entry.name);
  if (entry.isDirectory()) return collect(relative);
  return /\.(?:js|mjs)$/.test(entry.name) ? [relative] : [];
});
const sourceFiles = [...collect("src/js"), ...collect("scripts"), "sw.js"].sort();
for (const file of sourceFiles) {
  try { execFileSync(process.execPath, ["--check", file], { cwd: root, stdio: "pipe" }); }
  catch (error) { failures.push(`JavaScript syntax error: ${file}\n${error.stderr?.toString() || error.message}`); }
}
console.log(`JavaScript syntax: ${sourceFiles.length} files checked.`);

const read = relative => fs.readFileSync(path.join(root, relative), "utf8");
const html = read("index.html");
const sw = read("sw.js");
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map(match => match[1]);
const duplicateIds = [...new Set(ids.filter((id, index) => ids.indexOf(id) !== index))];
if (duplicateIds.length) failures.push(`Duplicate static HTML IDs: ${duplicateIds.join(", ")}`);

const images = [...html.matchAll(/<img\b[^>]*>/gi)].map(match => match[0]);
const unlabeledImages = images.filter(tag => !/\balt\s*=\s*["'][^"']*["']/i.test(tag));
if (unlabeledImages.length) failures.push(`${unlabeledImages.length} static img elements are missing alt text.`);
const interactive = [...html.matchAll(/<(button|a)\b([^>]*)>([\s\S]*?)<\/\1>/gi)];
const stripVisibleText = value => value
  .replace(/<script\b[\s\S]*?<\/script>/gi, " ")
  .replace(/<style\b[\s\S]*?<\/style>/gi, " ")
  .replace(/<[^>]*aria-hidden=["']true["'][^>]*>[\s\S]*?<\/[^>]+>/gi, " ")
  .replace(/<[^>]*>/g, " ")
  .replace(/&(?:nbsp|amp|lt|gt|quot|#\d+);/g, " ")
  .replace(/\s+/g, " ").trim();
const hasExplicitName = attributes => /\baria-label\s*=\s*["'][^"']+[^"']["']/i.test(attributes)
  || /\baria-labelledby\s*=\s*["'][^"']+[^"']["']/i.test(attributes)
  || /\btitle\s*=\s*["'][^"']+[^"']["']/i.test(attributes);
const unnamedControls = interactive.filter(([, tag, attributes, body]) =>
  !hasExplicitName(attributes) && !stripVisibleText(body) && !/\balt\s*=\s*["'][^"']+[^"']["']|<svg\b[^>]*aria-label/i.test(body)
).map(([, tag, attributes]) => `<${tag} ${attributes.trim()}>`);
if (unnamedControls.length) failures.push(`Static controls without an accessible name:\n${unnamedControls.join("\n")}`);

const versionedHtml = [...html.matchAll(/\b(?:src|href)=["'][^"']*[?&]v=(\d+)[^"']*["']/gi)].map(match => match[1]);
const shellMatch = sw.match(/const APP_SHELL\s*=\s*\[([\s\S]*?)\];/);
const cacheVersion = sw.match(/const CACHE_NAME\s*=\s*["'][^"']*-v(\d+)["']/)?.[1];
const shellEntries = shellMatch ? [...shellMatch[1].matchAll(/["']([^"']+)["']/g)].map(match => match[1]) : [];
const versionedShell = shellEntries.flatMap(value => [...value.matchAll(/[?&]v=(\d+)/g)].map(match => match[1]));
const htmlVersions = [...new Set(versionedHtml)];
const shellVersions = [...new Set(versionedShell)];
if (!cacheVersion || htmlVersions.length !== 1 || shellVersions.length !== 1
  || htmlVersions[0] !== cacheVersion || shellVersions[0] !== cacheVersion) {
  failures.push(`HTML, Service Worker resources and cache version differ (HTML=${htmlVersions.join(",") || "none"}; shell=${shellVersions.join(",") || "none"}; cache=${cacheVersion || "missing"}).`);
}

const resolveLocal = (value, from) => {
  const rawPath = value.split(/[?#]/, 1)[0];
  if (!rawPath || /^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(rawPath)) return null;
  let decoded;
  try { decoded = decodeURIComponent(rawPath); } catch { decoded = rawPath; }
  const relative = decoded.replace(/^\.\//, "").replace(/^\//, "");
  const target = path.resolve(root, relative || "index.html");
  if (target !== root && !target.startsWith(root + path.sep)) {
    failures.push(`Local resource escapes project root: ${value}`);
    return null;
  }
  return target;
};
const htmlRefs = [];
for (const [tag] of html.matchAll(/<(?:script|link|img|source)\b[^>]*>/gi)) {
  for (const [, value] of tag.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)) htmlRefs.push(value);
}
for (const value of new Set(htmlRefs)) {
  const target = resolveLocal(value, "index.html");
  if (target && !fs.existsSync(target)) failures.push(`Missing local HTML resource: ${value}`);
}
if (!shellMatch) failures.push("Could not find the Service Worker APP_SHELL list.");
for (const value of shellEntries) {
  const target = resolveLocal(value, "sw.js");
  if (target && !fs.existsSync(target)) failures.push(`Missing Service Worker resource: ${value}`);
}
console.log(`HTML quality: ${ids.length} IDs, ${images.length} images, ${interactive.length} links/buttons; local assets and v${cacheVersion || "?"} cache checked.`);

const checks = [
  ["AI planning smoke", "scripts/smoke-ai-planning.mjs"],
  ["AI response recovery smoke", "scripts/smoke-ai-response-recovery.mjs"],
  ["City spot data audit", "scripts/audit-city-spots.mjs"],
  ["Image attribution audit", "scripts/enrich-image-attributions.mjs", "--check"],
  ["Firestore budget allowlist", "scripts/sync-firestore-budget-rules.mjs", "--check"]
];
for (const [label, script, ...args] of checks) {
  try {
    execFileSync(process.execPath, [script, ...args], { cwd: root, stdio: "inherit" });
    console.log(`${label}: passed.`);
  } catch (error) {
    failures.push(`${label} failed with exit code ${error.status ?? "unknown"}.`);
  }
}

if (failures.length) {
  console.error(`\nProject quality checks failed (${failures.length}):\n- ${failures.join("\n- ")}`);
  process.exitCode = 1;
} else {
  console.log("All project quality checks passed.");
}