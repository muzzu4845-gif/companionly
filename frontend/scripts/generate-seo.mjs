import fs from 'node:fs';
import path from 'node:path';

const site = (
  process.env.VITE_SITE_URL ||
  process.env.SITE_URL ||
  'http://localhost:5173'
).replace(/\/+$/, '');

const dist = path.resolve(process.cwd(), 'dist');
if (!fs.existsSync(dist)) {
  console.error('[seo] dist/ not found - run vite build first');
  process.exit(1);
}

const today = new Date().toISOString().slice(0, 10);
const pages = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/explore', priority: '0.9', changefreq: 'daily' },
  { path: '/register', priority: '0.7', changefreq: 'monthly' },
  { path: '/login', priority: '0.4', changefreq: 'yearly' },
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages
  .map(
    (page) => `  <url>
    <loc>${site}${page.path}</loc>
    <lastmod>${today}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>
`;

const robots = `User-agent: *
Allow: /

# Private application areas
Disallow: /dashboard
Disallow: /admin
Disallow: /verify-email
Disallow: /reset-password
Disallow: /forgot-password

Sitemap: ${site}/sitemap.xml
`;

fs.writeFileSync(path.join(dist, 'sitemap.xml'), sitemap, 'utf8');
fs.writeFileSync(path.join(dist, 'robots.txt'), robots, 'utf8');

// Optional search-engine ownership verification meta tags.
const verifications = [
  ['google-site-verification', process.env.VITE_GOOGLE_SITE_VERIFICATION],
  ['msvalidate.01', process.env.VITE_BING_SITE_VERIFICATION],
].filter(([, value]) => value);

if (verifications.length) {
  const indexPath = path.join(dist, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  const tags = verifications
    .map(([name, value]) => `<meta name="${name}" content="${value}" />`)
    .join('\n    ');
  html = html.replace('</head>', `    ${tags}\n  </head>`);
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('[seo] injected search-engine verification meta tags');
}

console.log(`[seo] wrote robots.txt and sitemap.xml for ${site}`);
