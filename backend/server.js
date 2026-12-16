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
import { mailProvider } from './utils/mailer.js';
import { publicOrigin } from './utils/origin.js';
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

/**
 * Replace a capture-guarded attribute value with a literal string.
 * A replacer function is required: profile text can contain `$&`/`$'`, which a
 * replacement string would expand and could balloon the response.
 */
const replaceAttr = (html, pattern, value) =>
  html.replace(pattern, (_match, before, after) => before + escapeHtml(value) + after);

/** Rewrite the SPA shell so crawlers and link previews see route-specific tags. */
const renderSeoHtml = (html, meta) => {
  let output = html.replace(
    /<title[^>]*>[\s\S]*?<\/title>/,
    () => `<title>${escapeHtml(meta.title)}</title>`
  );
  const attrs = [
    ['seo-description', 'content', meta.description],
    ['seo-robots', 'content', meta.noindex ? 'noindex, nofollow' : 'index, follow'],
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
    output = replaceAttr(output, new RegExp(`(id="${id}"[^>]*${attr}=")[^"]*(")`), value);
  }
  if (meta.jsonLd) {
    const json = JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c');
    output = output.replace(
      '</head>',
      () =>
        `    <script type="application/ld+json" id="${meta.jsonLdId || 'jsonld-profile'}">${json}</script>\n  </head>`
    );
  }
  return output;
};

/** Home-page FAQ. Must match the visible section in frontend/src/pages/Home.jsx. */
const HOME_FAQ = [
  {
    q: 'What is Companionly?',
    a: 'Companionly is an 18+ social companionship platform. Members find verified companions for public social plans such as coffee, dinner, movies, events, shopping and city outings. Sexual services are not offered or allowed.',
  },
  {
    q: 'Is Companionly a dating app or an escort service?',
    a: 'Neither. Companionly is for consensual, non-sexual social company in public places. Sexual solicitations, harassment and anyone under 18 are removed. Companions set their own availability and can decline any request.',
  },
  {
    q: 'How are companions verified?',
    a: 'Every member must verify their email before sending requests or messages. Companion profiles can also carry an identity-verified badge, and moderators review reports and profiles. Look for the verified badge before you plan a meetup.',
  },
  {
    q: 'How much does a meetup cost?',
    a: 'Creating an account and browsing profiles is free. Companionly never processes payments and never asks for money on a companion\'s behalf. Any costs for a plan are agreed directly between adults, and payment should never be sent through the platform.',
  },
  {
    q: 'Where is Companionly available?',
    a: 'Companions are listed in Mumbai, Bengaluru, Delhi, Pune, Kochi, Hyderabad, Goa and Jaipur, with new cities added as verified companions join. You can filter by city, interests, languages and availability.',
  },
  {
    q: 'Are my profile and chats private?',
    a: 'Yes. Profiles are visible only when members choose to be listed, chats are limited to accepted connections and bookings, and you can block or report anyone. Email verification is required before you can send messages.',
  },
];

/** Site-wide structured data, resolved against the live public origin. */
const homeJsonLd = (origin) => ({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${origin}/#website`,
      url: origin,
      name: 'Companionly',
      description:
        'Verified 18+ social companionship platform for coffee, dinner, movies, events and city outings.',
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${origin}/explore?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'Organization',
      '@id': `${origin}/#organization`,
      name: 'Companionly',
      url: origin,
      logo: `${origin}/favicon.svg`,
      areaServed: 'India',
    },
    {
      '@type': 'Service',
      name: 'Social companionship meetups',
      serviceType: 'Non-sexual social companionship',
      provider: { '@id': `${origin}/#organization` },
      areaServed: SEO_CITIES,
      audience: { '@type': 'PeopleAudience', suggestedMinAge: 18 },
    },
    {
      '@type': 'FAQPage',
      '@id': `${origin}/#faq`,
      mainEntity: HOME_FAQ.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
  ],
});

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

// Seed avatars ship with the repository so demo/demo-data pages work on hosts
// with an ephemeral filesystem (free Render instances wipe uploads on deploy).
app.use(
  '/uploads/seed',
  express.static(path.join(__dirname, 'assets', 'seed'), { maxAge: '7d', fallthrough: true })
);

app.get('/api/health', (_req, res) =>
  res.json({
    success: true,
    service: 'companion-booking-api',
    time: new Date().toISOString(),
    // Render exposes the deployed commit, which makes verifying a rollout easy.
    commit: process.env.RENDER_GIT_COMMIT ? process.env.RENDER_GIT_COMMIT.slice(0, 7) : undefined,
    // Non-secret summary so a deployment can be checked without shell access.
    mail: {
      configured: mailProvider() !== 'none' && mailProvider() !== 'console',
      provider: mailProvider(),
    },
  })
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

/** Cities with dedicated "companions in <city>" landing URLs on the explore page. */
const SEO_CITIES = ['Mumbai', 'Bengaluru', 'Delhi', 'Pune', 'Kochi', 'Hyderabad', 'Goa', 'Jaipur'];
const cityExplorePath = (city) => `/explore?city=${encodeURIComponent(city)}`;

app.get('/robots.txt', (req, res) => {
  const origin = siteOrigin(req);
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\n\n# Private application areas\nDisallow: /dashboard\nDisallow: /admin\nDisallow: /verify-email\nDisallow: /reset-password\nDisallow: /forgot-password\n\nSitemap: ${origin}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', async (req, res) => {
  const origin = siteOrigin(req);
  const today = new Date().toISOString().slice(0, 10);
  const entries = SEO_PAGES.map((page) => ({
    loc: `${origin}${page.path}`,
    lastmod: today,
    changefreq: page.changefreq,
    priority: page.priority,
  }));

  // City-filtered explore pages target "companions in <city>" searches.
  for (const city of SEO_CITIES) {
    entries.push({
      loc: `${origin}${cityExplorePath(city)}`,
      lastmod: today,
      changefreq: 'daily',
      priority: '0.8',
    });
  }

  // Public companion profiles are the site's main content, so list them too.
  try {
    const profiles = await User.find({
      role: 'companion',
      isActive: true,
      profileVisible: true,
    })
      .select('_id updatedAt')
      .sort({ updatedAt: -1 })
      .limit(500)
      .lean();

    for (const profile of profiles) {
      entries.push({
        loc: `${origin}/profiles/${profile._id}`,
        lastmod: (profile.updatedAt || new Date()).toISOString().slice(0, 10),
        changefreq: 'weekly',
        priority: '0.6',
      });
    }
  } catch (err) {
    console.error('[seo] sitemap profile lookup failed:', err.message);
  }

  const urls = entries
    .map(
      (entry) =>
        `  <url>\n    <loc>${entry.loc}</loc>\n    <lastmod>${entry.lastmod}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`
    )
    .join('\n');

  res
    .type('application/xml')
    .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
});

// In production the built frontend can be served by the API server.
const clientDist = path.resolve(__dirname, '..', 'frontend', 'dist');

const DEFAULT_TITLE = 'Companionly — Find Your Perfect Companion';
const DEFAULT_DESCRIPTION =
  'Companionly is a verified 18+ social companionship platform. Find companions in Mumbai, Bengaluru, Delhi and more for coffee, dinner, movies, events and city outings.';

const PUBLIC_META = {
  '/': { title: DEFAULT_TITLE, description: DEFAULT_DESCRIPTION },
  '/explore': {
    title: 'Explore Companions · Companionly',
    description:
      'Browse verified 18+ companions by city, age, interests, languages and availability. Compare profiles, save favourites and send a consent-based meetup request.',
  },
  '/register': {
    title: 'Create account · Companionly',
    description:
      'Create your free 18+ Companionly account as a member or companion. Verify your email, set your interests and start planning safe public meetups.',
  },
  '/login': {
    title: 'Log in · Companionly',
    description: 'Log in to Companionly to manage your meetup requests, chats and saved companions.',
  },
  '/forgot-password': {
    title: 'Forgot password · Companionly',
    description: 'Request a password reset link for your Companionly account.',
    noindex: true,
  },
};

/** Public origin of the current request, so custom domains need no extra config. */
const siteOrigin = (req) => publicOrigin(req);

if (fs.existsSync(clientDist)) {
  // index:false so every HTML route passes through the metadata renderer below.
  app.use(express.static(clientDist, { index: false }));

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

      const origin = siteOrigin(req);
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

  app.get(/^\/(?!api|uploads).*/, (req, res) => {
    const origin = siteOrigin(req);
    const pathname = req.path.replace(/\/+$/, '') || '/';
    const preset = PUBLIC_META[pathname];
    const html = fs.readFileSync(path.join(clientDist, 'index.html'), 'utf8');

    let meta = {
      title: preset?.title || DEFAULT_TITLE,
      description: preset?.description || DEFAULT_DESCRIPTION,
      canonical: `${origin}${pathname === '/' ? '/' : pathname}`,
      image: `${origin}/og-cover.png`,
      // Only the four public pages should be indexed; private app routes and
      // unknown URLs stay out of search results.
      noindex: !preset || preset.noindex === true,
    };

    // City landing pages: /explore?city=Mumbai gets its own title and canonical.
    const requestedCity =
      typeof req.query.city === 'string' ? req.query.city.trim().toLowerCase() : '';
    const city =
      pathname === '/explore' ? SEO_CITIES.find((c) => c.toLowerCase() === requestedCity) : null;
    if (city) {
      meta = {
        ...meta,
        title: `Companions in ${city} · Companionly`,
        description: `Find verified 18+ companions in ${city} for coffee, dinner, movies, events and city outings. Compare interests, languages and availability, then send a consent-based meetup request.`,
        canonical: `${origin}${cityExplorePath(city)}`,
        noindex: false,
      };
    }

    res.type('html').send(
      renderSeoHtml(html, {
        ...meta,
        ...(pathname === '/' ? { jsonLd: homeJsonLd(origin), jsonLdId: 'jsonld-home' } : {}),
      })
    );
  });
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

      const provider = mailProvider();
      const labels = {
        brevo: 'Brevo HTTPS API',
        mailjet: 'Mailjet HTTPS API',
        smtp: `SMTP ${process.env.SMTP_HOST}`,
      };
      if (provider === 'none') {
        console.warn(
          '  Mail   → No provider configured - verification and reset emails will FAIL. Set BREVO_API_KEY or MAILJET_API_KEY/MAILJET_SECRET.'
        );
      } else if (provider === 'console') {
        console.warn('  Mail   → No provider configured - emails print to this console (development).');
      } else {
        console.log(`  Mail   → ${labels[provider]}`);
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
