import './config/env.js';
import express from 'express';
import http from 'node:http';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { Server } from 'socket.io';

import { connectDB } from './config/db.js';
import { errorHandler, notFound } from './middleware/error.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { initSocket } from './utils/socket.js';
import User from './models/User.js';

import authRoutes from './routes/authRoutes.js';
import profileRoutes from './routes/profileRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import messageRoutes from './routes/messageRoutes.js';
import connectionRoutes from './routes/connectionRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 5000);
const CLIENT_URL =
  process.env.CLIENT_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:5173';

const app = express();
app.set('trust proxy', 1);

const escapeHtml = (value = '') =>
  String(value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;',
  })[char]);

/** Rewrite the SPA shell so crawlers and link previews see route-specific tags. */
const renderSeoHtml = (html, meta) => {
  let output = html.replace(/<title[^>]*>[\s\S]*?<\/title>/, `<title>${escapeHtml(meta.title)}</title>`);
  const attrs = [
    ['seo-description', 'content', meta.description],
    ['seo-og-title', 'content', meta.title],
    ['seo-og-description', 'content', meta.description],
    ['seo-og-url', 'content', meta.canonical],
    ['seo-og-image', 'content', meta.image],
    ['seo-twitter-title', 'content', meta.title],
    ['seo-twitter-description', 'content', meta.description],
    ['seo-twitter-image', 'content', meta.image],
    ['seo-canonical', 'href', meta.canonical],
  ];
  for (const [id, attr, value] of attrs) {
    output = output.replace(
      new RegExp(`(id="${id}"[^>]*${attr}=")[^"]*(")`),
      `$1${escapeHtml(value)}$2`
    );
  }
  if (meta.jsonLd) {
    const json = JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c');
    output = output.replace(
      '</head>',
      `    <script type="application/ld+json" id="jsonld-profile">${json}</script>\n  </head>`
    );
  }
  return output;
};

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: [CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
if (process.env.NODE_ENV !== 'test') app.use(morgan('dev'));

app.use('/uploads', express.static(path.join(__dirname, 'uploads'), { maxAge: '7d' }));

app.get('/api/health', (_req, res) =>
  res.json({ success: true, service: 'companion-booking-api', time: new Date().toISOString() })
);

app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/profiles', profileRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/connections', connectionRoutes);
app.use('/api/admin', adminRoutes);

// Search-engine files are generated from the live origin, so a deploy without
// build-time VITE_SITE_URL still advertises the correct public URL.
const SEO_PAGES = [
  { path: '/', priority: '1.0', changefreq: 'weekly' },
  { path: '/explore', priority: '0.9', changefreq: 'daily' },
  { path: '/register', priority: '0.7', changefreq: 'monthly' },
  { path: '/login', priority: '0.4', changefreq: 'yearly' },
];

app.get('/robots.txt', (_req, res) => {
  const origin = CLIENT_URL.replace(/\/+$/, '');
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\n\n# Private application areas\nDisallow: /dashboard\nDisallow: /admin\nDisallow: /verify-email\nDisallow: /reset-password\nDisallow: /forgot-password\n\nSitemap: ${origin}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (_req, res) => {
  const origin = CLIENT_URL.replace(/\/+$/, '');
  const today = new Date().toISOString().slice(0, 10);
  const urls = SEO_PAGES.map(
    (page) => `  <url>\n    <loc>${origin}${page.path}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${page.changefreq}</changefreq>\n    <priority>${page.priority}</priority>\n  </url>`
  ).join('\n');
  res
    .type('application/xml')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
});

// In production the built frontend can be served by the API server.
const clientDist = path.resolve(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));

  // Server-rendered metadata for public companion profiles (link previews and
  // crawlers that do not execute JavaScript receive unique tags).
  app.get('/profiles/:id', async (req, res, next) => {
    try {
      const profile = await User.findOne({
        _id: req.params.id,
        role: 'companion',
        isActive: true,
        profileVisible: true,
      }).select('name bio profileImage location interests languages');

      if (!profile) return next();

      const origin = CLIENT_URL.replace(/\/+$/, '');
      const city = profile.location?.city;
      const image = /^https?:\/\//i.test(profile.profileImage || '')
        ? profile.profileImage
        : `${origin}${profile.profileImage || '/og-cover.png'}`;
      const description = `${profile.name}${city ? ` is a companion in ${city}` : ' is a companion'} on Companionly. ${
        profile.bio || 'View interests, availability and send a consent-based meetup request.'
      }`.slice(0, 160);

      const html = fs.readFileSync(path.join(clientDist, 'index.html'), 'utf8');
      res.type('html').send(
        renderSeoHtml(html, {
          title: `${profile.name}${city ? ` — Companion in ${city}` : ' — Companion'} · Companionly`,
          description,
          canonical: `${origin}/profiles/${profile._id}`,
          image,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'ProfilePage',
            url: `${origin}/profiles/${profile._id}`,
            mainEntity: {
              '@type': 'Person',
              name: profile.name,
              description: profile.bio || undefined,
              image,
              address: city
                ? {
                    '@type': 'PostalAddress',
                    addressLocality: city,
                    addressCountry: profile.location?.country || 'IN',
                  }
                : undefined,
              knowsLanguage: profile.languages?.length ? profile.languages : undefined,
              knowsAbout: profile.interests?.length ? profile.interests : undefined,
            },
          },
        })
      );
    } catch {
      next();
    }
  });

  app.get(/^\/(?!api|uploads).*/, (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

app.use(notFound);
app.use(errorHandler);

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: [CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'], credentials: true },
});
app.set('io', io);
initSocket(io);

const start = async () => {
  try {
    await connectDB(process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/companion_booking');
    server.listen(PORT, () => {
      console.log(`\n  API    → http://localhost:${PORT}/api`);
      console.log(`  Health → http://localhost:${PORT}/api/health`);
      console.log(`  Client → ${CLIENT_URL}`);

      const mailReady = Boolean(
        process.env.BREVO_API_KEY || (process.env.SMTP_HOST && process.env.SMTP_USER)
      );
      if (!mailReady) {
        const warning =
          process.env.NODE_ENV === 'production'
            ? 'No email provider configured - verification and reset emails will FAIL. Set BREVO_API_KEY or SMTP_*.'
            : 'No email provider configured - emails print to this console (development mode).';
        console.warn(`  Mail   → ${warning}`);
      } else {
        console.log(
          `  Mail   → ${process.env.BREVO_API_KEY ? 'Brevo HTTPS API' : `SMTP ${process.env.SMTP_HOST}`}`
        );
      }
      console.log('');
    });
  } catch (err) {
    console.error('[fatal] could not start server:', err.message);
    process.exit(1);
  }
};

const shutdown = async () => {
  console.log('\n[server] shutting down...');
  io.close();
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start();

export { app, server };
