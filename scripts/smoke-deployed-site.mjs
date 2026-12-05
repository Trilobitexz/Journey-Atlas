const siteUrl = new URL(process.env.JOURNEY_ATLAS_URL || "https://trilobitexz.github.io/Journey-Atlas/");
if (siteUrl.protocol !== "https:" || !siteUrl.pathname.endsWith("/")) {
  throw new Error("JOURNEY_ATLAS_URL must be an HTTPS URL ending with a slash.");
}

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
      if (!response.ok) throw new Error(`${method} ${url} returned HTTP ${response.status}`);
      if (new URL(response.url).origin !== siteUrl.origin) throw new Error(`Unexpected redirect while checking ${url}`);
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < 3) await new Promise(resolve => setTimeout(resolve, 500 * attempt));
    }
  }
  throw lastError;
};

const homeResponse = await request(siteUrl, "GET");
const html = await homeResponse.text();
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

const htmlVersions = [...new Set([...html.matchAll(/\b(?:src|href)=["'][^"']*[?&]v=(\d+)[^"']*["']/gi)].map(match => match[1]))];
if (htmlVersions.length !== 1) throw new Error(`Homepage has inconsistent asset versions: ${htmlVersions.join(", ") || "none"}.`);

const swUrl = new URL("sw.js", siteUrl);
const swResponse = await request(swUrl, "GET");
const sw = await swResponse.text();
const cacheVersion = sw.match(/const CACHE_NAME\s*=\s*["'][^"']*-v(\d+)["']/)?.[1];
const shell = sw.match(/const APP_SHELL\s*=\s*\[([\s\S]*?)\];/)?.[1];
if (!cacheVersion || !shell || cacheVersion !== htmlVersions[0]) {
  throw new Error(`Homepage / Service Worker version mismatch (HTML=${htmlVersions[0]}, cache=${cacheVersion || "missing"}).`);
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
if (failures.length) throw new Error(`Deployed local resources failed (${failures.length}):\n- ${failures.join("\n- ")}`);
console.log(`Deployed site smoke passed: homepage HTTP ${homeResponse.status}; ${urls.length} local HTML and Service Worker resources; v${cacheVersion}.`);