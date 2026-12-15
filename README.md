# Companionly — Adult Social Companionship Booking Platform

A full-stack, mobile-first booking platform where **verified adults (18+)** find companions for
**non-sexual social activities** — coffee, dinner, movies, shopping, events, city tours and public
social meetups.

> **Community policy:** Companionly is strictly for social companionship. Sexual services,
> solicitation, and anyone under 18 are not allowed and are removed permanently. Every meetup
> happens in a public place and every request requires the other person's explicit consent.

---

## Tech stack

| Layer    | Technology                                                                 |
| -------- | -------------------------------------------------------------------------- |
| Frontend | React 18 + Vite, Tailwind CSS, React Router, Axios, Framer Motion, React Icons, Socket.IO client |
| Backend  | Node.js + Express, MongoDB + Mongoose, JWT, bcrypt, Multer, Socket.IO, Helmet, rate limiting, express-validator |
| Realtime | Socket.IO (chat, read receipts, online status, typing indicator)            |

---

## Features

**Accounts & security**
- Member and Companion account types, 18+ age gate (client + server)
- bcrypt password hashing, JWT sessions, role-based authorization
- Email verification (6-digit code), resend, forgot/reset password, change password
- Input validation, rate limiting, Helmet headers, upload type/size validation
- Private email/phone — only visible to the owner and admins

**Discovery**
- Premium landing page, featured companions, popular cities, safety guidelines, testimonials
- Search and filters: keyword, city, age range, interests, languages, availability, verified only
- Shareable filter URLs, pagination, loading skeletons, empty and error states

**Companions**
- Rich profiles: photo + gallery, bio, interests, languages, hobbies, availability, verification badge
- Connection requests that unlock chat, meetup requests, favourites, block, report
- Visibility controls: hide profile, pause new requests, optional phone sharing

**Bookings**
- Meetup request form (date, time, activity, public location, message)
- Statuses: pending → accepted / rejected / cancelled / completed
- Companion must accept or decline — nothing is auto-confirmed
- Upcoming meetups, booking history, response notes

**Chat**
- One-to-one real-time messaging over Socket.IO with REST fallback
- Only between connected / booking-related members, blocked relationships are refused
- Read receipts, online/offline presence, typing indicator, unread badges

**Admin panel**
- Separate role-protected dashboard: totals, male/female splits, bookings, reports
- 6-month signup and booking analytics, top cities
- Manage users, review companion verification, suspend/reactivate accounts
- Handle reports (resolve/dismiss with notes), view every booking

---

## Project structure

```
.
├── backend/
│   ├── config/          # Mongo connection
│   ├── controllers/     # auth, profile, booking, message, connection, admin
│   ├── middleware/      # auth, uploads, validation, rate limits, errors
│   ├── models/          # User, Booking, Message, Favorite, Report, Connection
│   ├── routes/          # /api/auth, /api/profiles, /api/bookings, ...
│   ├── scripts/smoke.js # API smoke test (24 checks)
│   ├── uploads/         # uploaded + seeded images
│   ├── utils/           # token, mailer, socket, age helpers
│   ├── seed.js          # sample data (8 companions, 3 members, bookings, chats)
│   ├── server.js
│   └── .env / .env.example
│
└── frontend/
    ├── src/components/  # navbar, profile cards, modals, dashboards, skeletons…
    ├── src/context/     # auth, toast, socket providers
    ├── src/hooks/       # debounce, favourites, document title
    ├── src/pages/       # 26 pages (public, auth, member, companion, admin)
    ├── src/services/    # axios client + typed endpoint helpers
    ├── src/utils/       # constants, date/time helpers
    ├── tailwind.config.js
    └── vite.config.js   # proxies /api, /uploads, /socket.io to :5000
```

---

## Getting started

### Prerequisites
- Node.js 18+ (tested on Node 25)
- MongoDB running locally (tested on MongoDB 8) **or** a MongoDB Atlas URI
- npm

### 1. Backend

```bash
cd backend
npm install

# Configure environment
cp .env.example .env        # Windows: copy .env.example .env
# edit .env if your Mongo URI / port differ

npm run seed:fresh          # creates sample data (wipes existing dev data)
npm run dev                 # http://localhost:5000/api
```

> **Use a separate database for development.** `seed:fresh` and `npm run smoke` delete every
> user, booking and message in the target database. If your dev `.env` points at the same Atlas
> database as the deployed site, running the tests wipes production. Point `MONGO_URI` at a
> dedicated dev database (for example `.../companionly-dev`) or a local MongoDB. The seed script
> refuses `--fresh` on non-development database names unless `ALLOW_REMOTE_SEED=true` is set.

`GET http://localhost:5000/api/health` should return `{ "success": true }`.

### 2. Frontend

```bash
cd frontend
npm install
npm run dev                 # http://localhost:5173
```

Vite proxies `/api`, `/uploads` and Socket.IO to the backend on port 5000, so no extra
configuration is needed for local development.

### Demo accounts (created by the seed)

| Role      | Email                     | Password        |
| --------- | ------------------------- | --------------- |
| Admin     | admin@companionly.test    | Admin@1234      |
| Member    | arjun@example.com         | User@1234       |
| Member    | rahul@example.com         | User@1234       |
| Companion | priya@example.com         | Companion@1234  |
| Companion | ananya@example.com        | Companion@1234  |

Other seeded companions use `firstname@example.com` with `Companion@1234`.

---

## Environment variables (`backend/.env`)

| Variable           | Description                                                        |
| ------------------ | ------------------------------------------------------------------ |
| `PORT`             | API port (default 5000)                                            |
| `NODE_ENV`         | `development` / `production`                                       |
| `CLIENT_URL`       | Allowed frontend origin (CORS)                                     |
| `MONGO_URI`        | MongoDB connection string                                          |
| `JWT_SECRET`       | Long random string — **change in production**                      |
| `JWT_EXPIRES_IN`   | Token lifetime (default `7d`)                                      |
| `MAX_UPLOAD_MB`    | Max image upload size                                              |
| `BREVO_API_KEY`    | Brevo HTTPS email API key — **recommended in production**          |
| `MAILJET_API_KEY`, `MAILJET_SECRET` | Mailjet HTTPS API (free alternative, verified sender) |
| `SMTP_*`, `MAIL_FROM` | SMTP fallback. When empty locally, emails print to the console   |
| `SHOW_DEV_CODES`   | Return verification/reset codes in API responses in development only |

Frontend (optional, `frontend/.env`): `VITE_API_URL=/api`, `VITE_SOCKET_URL=http://localhost:5000`.

### Using MongoDB Atlas

Set `MONGO_URI` to your Atlas connection string, including a database name:

```
MONGO_URI=mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/companionly
```

- Add your IP to **Atlas → Network Access** (or allow `0.0.0.0/0` for local testing).
- Some home routers/ISP resolvers refuse **SRV DNS lookups** (`querySrv ECONNREFUSED`).
  The server detects this and automatically retries with public DNS (`8.8.8.8`, `1.1.1.1`).
  You can override the list with `DNS_SERVERS=1.1.1.1,8.8.8.8`.
- Never commit real credentials. `.env` is git-ignored; `.env.example` must contain placeholders only.

### Email delivery (verification + password reset)

The mailer supports three providers and picks one automatically:

1. **`BREVO_API_KEY`** — Brevo HTTPS API. **Use this in production**, especially on Render's
   free plan, where outbound SMTP ports (25/465/587) are blocked.
2. **`MAILJET_API_KEY` + `MAILJET_SECRET`** — Mailjet HTTPS API. Same free no-domain setup:
   verify a sender address and copy both keys from *API Key Management*.
3. **`SMTP_HOST` + `SMTP_USER` + `SMTP_PASS`** — any SMTP provider (paid Render plans,
   Railway, a VPS, Gmail app passwords). Connections use STARTTLS and never fall back to plaintext.

Verification emails and password resets both go through this mailer, and `GET /api/health`
reports the active provider (never the secret) so a deploy can be checked from a browser.

`MAIL_FROM` must use an address/domain you have verified with the provider, e.g.
`Companionly <no-reply@yourdomain.com>`. Free Gmail addresses are not accepted as custom senders
by most providers.

Verify delivery before going live:

```bash
cd backend
npm run mail:test -- you@example.com
```

The script prints which provider is active and fails loudly if the API rejects the message.
Without any provider in development, emails are printed to the backend terminal and — with
`SHOW_DEV_CODES=true` — the 6-digit code is also shown in the app. Set `SHOW_DEV_CODES=false`
for any deployment.

---

## API overview

| Method | Endpoint                          | Description                          |
| ------ | --------------------------------- | ------------------------------------ |
| POST   | `/api/auth/register`              | Create account (18+ enforced)        |
| POST   | `/api/auth/login`                 | JWT login                            |
| GET    | `/api/auth/me`                    | Current profile                      |
| POST   | `/api/auth/logout`                | Logout                               |
| POST   | `/api/auth/verify-email`          | Verify 6-digit code                  |
| POST   | `/api/auth/resend-verification`   | New code                             |
| POST   | `/api/auth/forgot-password`       | Request reset link                   |
| POST   | `/api/auth/reset-password`        | Set new password                     |
| PUT    | `/api/auth/password`              | Change password                      |
| GET    | `/api/profiles`                   | Search companions (filters + paging) |
| GET    | `/api/profiles/meta`              | Cities / interests / languages       |
| GET    | `/api/profiles/:id`               | Public profile                       |
| PUT    | `/api/profiles/:id`               | Edit own profile                     |
| POST   | `/api/profiles/upload`            | Upload photo (Multer)                |
| POST   | `/api/profiles/:id/block`         | Toggle block                         |
| POST   | `/api/profiles/:id/report`        | Report profile                       |
| POST   | `/api/profiles/:id/favorite`      | Toggle favourite                     |
| GET    | `/api/profiles/favorites`         | Saved companions                     |
| POST   | `/api/bookings`                   | Send meetup request                  |
| GET    | `/api/bookings/my`                | Requests I sent                      |
| GET    | `/api/bookings/received`          | Requests I received (companion)      |
| GET    | `/api/bookings/upcoming`          | Confirmed future meetups             |
| GET    | `/api/bookings/:id`               | Single booking                       |
| PUT    | `/api/bookings/:id/accept`        | Companion accepts                    |
| PUT    | `/api/bookings/:id/reject`        | Companion declines                   |
| PUT    | `/api/bookings/:id/cancel`        | Either party cancels                 |
| PUT    | `/api/bookings/:id/complete`      | Mark completed (companion)           |
| POST   | `/api/connections`                | Send connection request              |
| GET    | `/api/connections/received`       | Received connections                 |
| GET    | `/api/connections/sent`           | Sent connections                     |
| PUT    | `/api/connections/:id/accept`     | Accept connection (unlocks chat)     |
| PUT    | `/api/connections/:id/decline`    | Decline connection                   |
| GET    | `/api/messages/conversations`     | Conversation list with unread counts |
| GET    | `/api/messages/:userId`           | Thread (marks messages read)         |
| POST   | `/api/messages`                   | Send message (REST fallback)         |
| POST   | `/api/messages/:userId/read`      | Mark thread read                     |
| GET    | `/api/messages/unread/count`      | Unread total                         |
| GET    | `/api/admin/dashboard`            | Stats + analytics                    |
| GET    | `/api/admin/users`                | Users (filters + paging)             |
| PUT    | `/api/admin/users/:id/status`     | Verify / suspend / reactivate        |
| GET    | `/api/admin/reports`              | Reports                              |
| PUT    | `/api/admin/reports/:id`          | Resolve / dismiss                    |
| GET    | `/api/admin/bookings`             | All bookings                         |

Socket.IO events: `message:send`, `message:new`, `message:read`, `typing`, `presence:update`.

---

## Testing

```bash
# API end-to-end checks against a running backend (reseeds first)
cd backend
npm run smoke
```

> `npm run smoke` runs `seed --fresh`, which deletes all users, bookings and messages in the
> configured database. Never point the dev `.env` at the production database; use a separate
> `companionly-dev` database. The seed script refuses to wipe non-development databases unless
> `ALLOW_REMOTE_SEED=true`.

The smoke test covers auth, 18+ gating, private-data protection, search, booking lifecycle,
chat permissions, favourites, admin analytics and suspensions (24 checks).

```bash
cd frontend
npm run build     # production build (verified)
```

---

## Deployment

### Option A — one Render service (recommended)

The Express server already serves `frontend/dist`, so the whole app can run on one origin (API + Socket.IO + SPA).

1. Push this repository to GitHub and create a **Render Blueprint** from the repo. `render.yaml` is included.
   If GitHub OAuth is unavailable, create a Render Web Service from the **public Git repository URL**
   (`https://github.com/muzzu4845-gif/companionly`) instead and copy the build/start commands below:
   - Branch: `develop`
   - Build: `npm --prefix backend ci && npm --prefix frontend ci --include=dev && npm --prefix frontend run build`
   - Start: `npm --prefix backend start`
   - Health check path: `/api/health`
   - Instance type: Free

   > `--include=dev` matters. Render sets `NODE_ENV=production` during the build, so a plain
   > `npm ci` skips devDependencies and the build fails with `sh: 1: vite: not found`.
2. Set the secret environment variables in Render:
   - `MONGO_URI` — your MongoDB Atlas connection string.
   - `BREVO_API_KEY` + `MAIL_FROM` — **email works on Render's free plan only through Brevo's
     HTTPS API**, because free instances cannot open outbound SMTP ports. Create a free Brevo
     account, verify your sender, then copy the API key. Mailjet
     (`MAILJET_API_KEY`/`MAILJET_SECRET`) or `SMTP_HOST`/`SMTP_USER`/`SMTP_PASS` (paid plans) also work.
   - `JWT_SECRET` — generated automatically by the blueprint. **If you create the Web Service
     manually instead of using `render.yaml`, you must generate a 32+ character random secret and
     add it yourself**: the server refuses to start in production with a missing, placeholder or
     short secret.
   - `CLIENT_URL` — optional on the single-service deploy (the server derives the public origin
     from the request, including custom domains). Set it when the API and frontend run on
     different hosts.
3. Apply the blueprint. The build installs both packages and builds the frontend; the backend serves
   `frontend/dist` and generates `robots.txt`/`sitemap.xml` from the live request origin, so no
   build-time URL configuration is required on a single-service deploy.
4. Open `https://<service-name>.onrender.com`. Custom domains can be added in Render → Settings → Custom Domain; point the DNS record and set `CLIENT_URL` to the final HTTPS origin.
5. Confirm email delivery with `npm run mail:test -- you@example.com` (or register a real account).
6. Free instances sleep when idle (first request is slow) and have ephemeral disk space. Attach a persistent disk or object storage for real uploads.

### Option B — split frontend and API

- Deploy `backend/` as a Render/Railway web service (`npm start`, health check `/api/health`).
- Deploy `frontend/` to Vercel (root directory `frontend`; `vercel.json` is included).
- Frontend env before build:
  - `VITE_API_URL=https://your-api.example.com/api`
  - `VITE_SOCKET_URL=https://your-api.example.com`
  - `VITE_SITE_URL=https://your-frontend.example.com`
- Backend env: `CLIENT_URL=https://your-frontend.example.com` (CORS + cookies + reset links).

> Split deploys serve one shared HTML shell, so pre-rendered route metadata is only available on
> the single-service deployment. On Vercel the SPA corrects the title/canonical after hydration,
> but without JavaScript every route keeps the home-page canonical. Use the single-service
> deployment (or an SSR/edge host) when search-engine metadata matters.

---

## SEO

Built in:

- Route-aware `<title>`, meta description, canonical, Open Graph and Twitter tags (`useDocumentTitle`).
- JSON-LD `WebSite` + `Organization` + `Service` on the home page; `ProfilePage`/`Person` on companion profiles.
- `robots.txt` and `sitemap.xml` generated at build time from `VITE_SITE_URL`.
- Private areas (`/dashboard`, `/admin`, password and verification pages) are `noindex`.
- Open Graph share image: `frontend/public/og-cover.png`.

After the first deployment:

1. On the single-service Render deploy, `robots.txt`/`sitemap.xml` are generated at request time from
   the public origin, so nothing needs setting before the build. For the split (Vercel) deploy, set
   `VITE_SITE_URL` to the public HTTPS origin before building.
2. Add the domain to **Google Search Console** → verify ownership → submit `https://your-domain/sitemap.xml`.
3. Use **URL Inspection → Request indexing** for the home page and `/explore`.
4. Repeat for **Bing Webmaster Tools**.
5. Submit the site to relevant directories and build genuine backlinks.

**Reality check:** no technical change can make a brand-new domain appear instantly for a competitive term such as "dating". Organic indexing usually takes days to weeks, and ranking takes weeks to months. For immediate visibility, run Google Ads/Meta Ads on relevant keywords while SEO compounds. Never promise or expect guaranteed #1 placement.

---

## Production notes

1. Set `NODE_ENV=production`, a strong `JWT_SECRET` (32+ chars; the server refuses to start
   without it), `SHOW_DEV_CODES=false` and real SMTP credentials (SMTP is required in production).
2. Point `MONGO_URI` at your managed MongoDB instance.
3. Configure the frontend environment **before** building: set `VITE_API_URL` (e.g. `/api`) and
   `VITE_SOCKET_URL` (your public origin) in `frontend/.env`, then run `npm run build` in
   `frontend`. These values are baked into the bundle, so rebuild whenever they change. The
   Express server automatically serves `frontend/dist` and the SPA fallback, so the whole app
   runs on one origin/port.
4. Serve behind HTTPS; set `CLIENT_URL` to your public origin.
5. Back up `backend/uploads/` (or move uploads to object storage).

---

## Deliberate scope notes

- No payment module is included — the platform is for social meetups, and payments are never
  processed through Companionly (a safety rule stated throughout the UI).
- Seeded profile images are locally generated SVG avatars so the demo works offline; real
  uploads are stored in `backend/uploads/`.
- Email delivery is optional in development (codes are printed / returned in dev mode only).
