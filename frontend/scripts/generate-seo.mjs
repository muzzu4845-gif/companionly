import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();

/** Minimal .env reader: Vite loads these file(s), but this script is its own process. */
const parseEnvFile = (file) => {
  if (!fs.existsSync(file)) return {};
  const values = {};
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match) continue;
    let value = match[2].trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    values[match[1]] = value;
  }
  return values;
};

// Same precedence as Vite: exported env > .env[mode].local > .env[mode] > .env.local > .env.
// `vite build` defaults to production mode (not NODE_ENV), so match that here.
const modeArg = process.argv.find((arg) => arg.startsWith('--mode='));
const mode = modeArg ? modeArg.slice('--mode='.length) : 'production';
const fileEnv = {
  ...parseEnvFile(path.join(root, '.env')),
  ...parseEnvFile(path.join(root, '.env.local')),
  ...parseEnvFile(path.join(root, `.env.${mode}`)),
  ...parseEnvFile(path.join(root, `.env.${mode}.local`)),
};
const readEnv = (key) => process.env[key] || fileEnv[key];

const site = (readEnv('VITE_SITE_URL') || readEnv('SITE_URL') || 'http://localhost:5173').replace(
  /\/+$/,
  ''
);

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
  ['google-site-verification', readEnv('VITE_GOOGLE_SITE_VERIFICATION')],
  ['msvalidate.01', readEnv('VITE_BING_SITE_VERIFICATION')],
].filter(([, value]) => value);

if (verifications.length) {
  const indexPath = path.join(dist, 'index.html');
  let html = fs.readFileSync(indexPath, 'utf8');
  for (const [name] of verifications) {
    html = html.replace(new RegExp(`\\s*<meta name="${name}"[^>]*>`, 'g'), '');
  }
  const tags = verifications
    .map(([name, value]) => `<meta name="${name}" content="${value}" />`)
    .join('\n    ');
  html = html.replace('</head>', `    ${tags}\n  </head>`);
  fs.writeFileSync(indexPath, html, 'utf8');
  console.log('[seo] injected search-engine verification meta tags');
}

console.log(`[seo] wrote robots.txt and sitemap.xml for ${site}`);
