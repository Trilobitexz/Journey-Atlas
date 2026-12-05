import { readFile } from "node:fs/promises";

const siteUrl = new URL(process.env.JOURNEY_ATLAS_URL || "https://trilobitexz.github.io/Journey-Atlas/");
if (siteUrl.protocol !== "https:" || !siteUrl.pathname.endsWith("/")) {
  throw new Error("JOURNEY_ATLAS_URL must be an HTTPS URL ending with a slash.");
}

const versionPattern = /\b(?:src|href)=["'][^"']*[?&]v=(\d+)[^"']*["']/gi;
const sourceHtml = await readFile(new URL("../index.html", import.meta.url), "utf8");
const sourceVersions = [...new Set([...sourceHtml.matchAll(versionPattern)].map(match => match[1]))];
if (sourceVersions.length !== 1) {
  throw new Error("Source homepage has inconsistent asset versions: " + (sourceVersions.join(", ") || "none") + ".");
}
const expectedVersion = sourceVersions[0];

const request = async (url, method = "HEAD") => {
  let lastError;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      let response = await fetch(url, { method, signal: AbortSignal.timeout(20000), redirect: "manual" });
      if (response.status === 405 && method === "HEAD") {
        response = await fetch(url, { method: "GET", signal: AbortSignal.timeout(20000), redirect: "manual" });
        await response.body?.cancel();
      }
      if (response.status >= 500 && attempt < 3) {
        await new Promise(resolve => setTimeout(resolve, 500 * attempt));
        continue;
      }
      if (!response.ok) throw new Error(method + " " + url + " returned HTTP " + response.status);
      if (new URL(response.url).origin !== siteUrl.origin) throw new Error("Unexpected redirect while checking " + url);
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 500 * attempt));
    }
  }
  throw lastError;
};

const deadline = Date.now() + 10 * 60 * 1000;
let homeResponse;
let html;
let lastReadinessError = "The deployed homepage has not been checked yet.";
while (Date.now() < deadline) {
  try {
    homeResponse = await request(siteUrl, "GET");
    html = await homeResponse.text();
    const deployedVersions = [...new Set([...html.matchAll(versionPattern)].map(match => match[1]))];
    if (deployedVersions.length === 1 && deployedVersions[0] === expectedVersion) break;
    lastReadinessError = "Expected v" + expectedVersion + "; deployed HTML reports " + (deployedVersions.join(", ") || "no asset version") + ".";
  } catch (error) {
    lastReadinessError = error.message;
  }
  await new Promise(resolve => setTimeout(resolve, 15000));
}

const finalVersions = html ? [...new Set([...html.matchAll(versionPattern)].map(match => match[1]))] : [];
if (!html || finalVersions.length !== 1 || finalVersions[0] !== expectedVersion) {
  throw new Error("Pages did not publish the pushed source version v" + expectedVersion + " within 10 minutes. Last check: " + lastReadinessError);
}
if (!/<title\b[^>]*>[^<]+<\/title>/i.test(html)) throw new Error("Deployed homepage is missing its document title.");
if (!/id=["']map-hero-card["']/i.test(html)) throw new Error("Deployed homepage is missing the main map container.");

const resourceUrls = new Map();
const addLocal = raw => {
  if (!raw || raw.startsWith("#")) return;
  const url = new URL(raw, siteUrl);
  if (url.origin === siteUrl.origin && url.pathname.startsWith(siteUrl.pathname)) resourceUrls.set(url.href, raw);
};
for (const [tag] of html.matchAll(/<(?:script|link|img|source)\b[^>]*>/gi)) {
  for (const [, raw] of tag.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)) addLocal(raw);
}
addLocal("sw.js");

const htmlVersions = [...new Set([...html.matchAll(versionPattern)].map(match => match[1]))];
const swUrl = new URL("sw.js", siteUrl);
const swResponse = await request(swUrl, "GET");
const sw = await swResponse.text();
const cacheVersion = sw.match(/const CACHE_NAME\s*=\s*["'][^"']*-v(\d+)["']/)?.[1];
const shell = sw.match(/const APP_SHELL\s*=\s*\[([\s\S]*?)\];/)?.[1];
if (!cacheVersion || !shell || cacheVersion !== expectedVersion || cacheVersion !== htmlVersions[0]) {
  throw new Error("Homepage / Service Worker version mismatch (source=" + expectedVersion + ", HTML=" + htmlVersions[0] + ", cache=" + (cacheVersion || "missing") + ").");
}
for (const [, raw] of shell.matchAll(/["']([^"']+)["']/g)) addLocal(raw);

const urls = [...resourceUrls.keys()];
const failures = [];
let next = 0;
const workers = Array.from({ length: Math.min(8, urls.length) }, async () => {
  while (next < urls.length) {
    const url = urls[next++];
    try { await request(url); }
    catch (error) { failures.push(error.message); }
  }
});
await Promise.all(workers);
if (failures.length) throw new Error("Deployed local resources failed (" + failures.length + "):\n- " + failures.join("\n- "));
console.log("Deployed site smoke passed: homepage HTTP " + homeResponse.status + "; source / HTML / Service Worker v" + cacheVersion + "; " + urls.length + " local resources.");
