import fs from 'node:fs';
import path from 'node:path';

/**
 * Submit every sitemap URL to IndexNow (Bing, Yandex, Seznam, Naver).
 * Requires the key file in frontend/public/<key>.txt to be deployed first.
 * Usage: node scripts/indexnow.mjs [https://site.example]
 */
const site = (
  process.argv[2] ||
  process.env.VITE_SITE_URL ||
  process.env.SITE_URL ||
  'https://companionly.onrender.com'
).replace(/\/+$/, '');

const publicDir = path.resolve(process.cwd(), 'public');
const keyFile = fs.existsSync(publicDir)
  ? fs.readdirSync(publicDir).find((file) => /^[a-f0-9]{32}\.txt$/i.test(file))
  : null;
if (!keyFile) {
  console.error('[indexnow] No 32-hex key file found in frontend/public/.');
  process.exit(1);
}
const key = keyFile.replace(/\.txt$/, '');

const sitemapRes = await fetch(`${site}/sitemap.xml`);
if (!sitemapRes.ok) {
  console.error(`[indexnow] sitemap returned ${sitemapRes.status}`);
  process.exit(1);
}
const sitemap = await sitemapRes.text();
const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
if (!urlList.length) {
  console.error('[indexnow] sitemap has no URLs');
  process.exit(1);
}

const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'content-type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host: new URL(site).host,
    key,
    keyLocation: `${site}/${keyFile}`,
    urlList,
  }),
});

const body = await res.text().catch(() => '');
console.log(`[indexnow] submitted ${urlList.length} URLs -> HTTP ${res.status}`);
if (!res.ok) {
  console.error(body.slice(0, 300));
  process.exit(1);
}
