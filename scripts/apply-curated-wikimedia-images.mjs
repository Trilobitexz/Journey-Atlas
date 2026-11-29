import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const catalogPath = path.join(root, "scripts", "data", "prebuilt-spots.json");
const curatedPath = path.join(root, "scripts", "data", "curated-wikimedia-images.json");
const catalog = JSON.parse(await fs.readFile(catalogPath, "utf8"));
const curated = JSON.parse(await fs.readFile(curatedPath, "utf8"));
const cities = new Map((catalog.cities || []).map(city => [city.id, city]));
const changes = [];

for (const image of curated) {
  const city = cities.get(image.cityId);
  const spot = city?.spots?.find(item => item.name === image.spotName);
  if (!spot) throw new Error(`找不到景點：${image.cityId}/${image.spotName}`);
  if (!image.fileName || !image.thumbnailUrl || !image.author || !image.license || !image.licenseUrl && image.attributionRequired) {
    throw new Error(`Commons 圖片缺少可核實的作者或授權：${image.fileName || image.spotName}`);
  }

  const filePage = `https://commons.wikimedia.org/wiki/File:${encodeURIComponent(image.fileName.replace(/ /g, "_"))}`;
  const thumbnail = new URL(image.thumbnailUrl);
  if (thumbnail.protocol !== "https:" || !["thumb.wikimedia.org", "upload.wikimedia.org"].includes(thumbnail.hostname)) {
    throw new Error(`拒絕非 Wikimedia Commons 圖片網址：${image.thumbnailUrl}`);
  }
  const imageUrl = thumbnail.href;
  if (spot.imageUrl) {
    if (spot.imageSourceUrl !== filePage) {
      throw new Error(`拒絕覆蓋既有圖片：${image.cityId}/${image.spotName}`);
    }
    if (spot.imageUrl === imageUrl) continue;
    spot.imageUrl = imageUrl;
    changes.push(`${image.cityId}/${image.spotName}`);
    continue;
  }

  Object.assign(spot, {
    imageUrl,
    imageSourceUrl: filePage,
    imageAttribution: [image.fileName, image.author, image.license].join(" · "),
    imageArtist: image.author,
    imageLicense: image.license,
    imageLicenseUrl: image.licenseUrl,
    attributionRequired: image.attributionRequired
  });
  changes.push(`${image.cityId}/${image.spotName}`);
}

if (changes.length) {
  catalog.generatedAt = new Date().toISOString();
  await fs.writeFile(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`, "utf8");
}
console.log(`已套用 ${changes.length} 張經 Commons 檔案頁核實的景點圖片。`);
if (changes.length) changes.forEach(item => console.log(`- ${item}`));
