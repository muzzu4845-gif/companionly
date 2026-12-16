import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiArrowRight,
  FiCheckCircle,
  FiCoffee,
  FiHeart,
  FiMapPin,
  FiSearch,
  FiShield,
  FiStar,
  FiUsers,
} from 'react-icons/fi';
import ProfileCard from '../components/ProfileCard.jsx';
import { CardsSkeleton } from '../components/Skeleton.jsx';
import JsonLd from '../components/JsonLd.jsx';
import { profileApi } from '../services/endpoints.js';
import { imageUrl } from '../services/api.js';
import { useDocumentTitle } from '../hooks/index.js';
import { useFavorites } from '../hooks/useFavorites.js';
import Avatar from '../components/Avatar.jsx';

const SITE = (import.meta.env.VITE_SITE_URL || (typeof window !== 'undefined' ? window.location.origin : '')).replace(/\/+$/, '');

/** Keep in sync with HOME_FAQ in backend/server.js (server-rendered JSON-LD). */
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
    a: "Creating an account and browsing profiles is free. Companionly never processes payments and never asks for money on a companion's behalf. Any costs for a plan are agreed directly between adults, and payment should never be sent through the platform.",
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

const HOME_JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: SITE,
      name: 'Companionly',
      description:
        'Verified 18+ social companionship platform for coffee, dinner, movies, events and city outings.',
      potentialAction: {
        '@type': 'SearchAction',
        target: { '@type': 'EntryPoint', urlTemplate: `${SITE}/explore?q={search_term_string}` },
        'query-input': 'required name=search_term_string',
      },
    },
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'Companionly',
      url: SITE,
      logo: `${SITE}/favicon.svg`,
      areaServed: 'India',
    },
    {
      '@type': 'Service',
      name: 'Social companionship meetups',
      serviceType: 'Non-sexual social companionship',
      provider: { '@id': `${SITE}/#organization` },
      areaServed: ['Mumbai', 'Bengaluru', 'Delhi', 'Pune', 'Kochi', 'Hyderabad', 'Goa', 'Jaipur'],
      audience: { '@type': 'PeopleAudience', suggestedMinAge: 18 },
    },
    {
      '@type': 'FAQPage',
      '@id': `${SITE}/#faq`,
      mainEntity: HOME_FAQ.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: { '@type': 'Answer', text: a },
      })),
    },
  ],
};

const STEPS = [
  {
    icon: FiSearch,
    title: 'Discover real profiles',
    text: 'Browse verified 18+ people by city, interests, languages and the kind of plan you actually want.',
  },
  {
    icon: FiHeart,
    title: 'Start with intent',
    text: 'Send a thoughtful request for coffee, dinner, a movie or a city walk. No pressure, no awkward guessing.',
  },
  {
    icon: FiCoffee,
    title: 'Meet comfortably',
    text: 'Chat after acceptance, confirm details, and meet in a public place where both people feel at ease.',
  },
];

const SAFETY = [
  {
    title: 'Public places, always',
    text: 'Every meetup is for social activities in public venues. Private or sexual meetups are not allowed.',
  },
  {
    title: 'Verify before you meet',
    text: 'Look for the verified badge. Email verification is required to send requests or messages.',
  },
  {
    title: 'Stay in control',
    text: 'Accept or decline every request yourself. Block and report tools are one tap away.',
  },
  {
    title: 'Protect your privacy',
    text: 'Phone numbers and emails stay private. Share personal details only when you feel ready.',
  },
];

const TESTIMONIALS = [
  {
    quote:
      'I moved to a new city and Companionly made it easy to find people to explore with. Coffee, galleries, long walks — all in public, all comfortable.',
    name: 'Arjun M.',
    city: 'Mumbai',
  },
  {
    quote:
      'As a companion I set my own availability and only accept plans I am excited about. The safety tools and verification make it feel professional.',
    name: 'Ananya I.',
    city: 'Bengaluru',
  },
  {
    quote:
      'The clearest rules I have seen on a platform like this. No pressure, no surprises, and every request goes through me first.',
    name: 'Riya K.',
    city: 'Delhi',
  },
];

const PROMPTS = ['Coffee first', 'Museum buddy', 'Dinner plans', 'Weekend walk', 'Event + company'];

export default function Home() {
  useDocumentTitle('Find Your Perfect Companion', {
    description:
      'Find verified 18+ companions in Mumbai, Bengaluru, Delhi, Pune and more for coffee, dinner, movies, events and city outings. Safe, consent-based social companionship.',
  });
  const navigate = useNavigate();
  const { ids, toggle } = useFavorites();
  const [featured, setFeatured] = useState([]);
  const [cities, setCities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [city, setCity] = useState('');

  useEffect(() => {
    let alive = true;
    Promise.all([profileApi.list({ limit: 6, sort: 'newest' }), profileApi.meta()])
      .then(([profiles, meta]) => {
        if (!alive) return;
        setFeatured(profiles.data.data);
        setCities(meta.data.data.cities.slice(0, 8));
      })
      .catch(() => {})
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  const submitSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (search.trim()) params.set('q', search.trim());
    if (city) params.set('city', city);
    navigate(`/explore${params.toString() ? `?${params.toString()}` : ''}`);
  };

  const heroProfiles = featured.slice(0, 3);

  return (
    <div className="overflow-x-clip">
      <JsonLd id="home" data={HOME_JSON_LD} />

      <section className="relative overflow-hidden border-b border-navy-800/5 bg-[linear-gradient(180deg,#fcf8f5_0%,#fbf8f5_48%,#f6f3ff_100%)]">
        <div className="absolute inset-0 -z-10 bg-mesh opacity-80" />
        <div className="container-page grid items-center gap-10 pb-14 pt-8 sm:pb-18 sm:pt-12 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:pb-24 lg:pt-16">
          <div className="min-w-0">
            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full bg-white/80 px-4 py-2 text-xs font-semibold text-navy-700 shadow-soft ring-1 ring-navy-800/5"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Designed for real plans, not endless swiping
            </motion.p>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="mt-6 max-w-3xl font-display text-[2.4rem] leading-[0.96] text-navy-800 sm:text-6xl lg:text-[4.5rem]"
            >
              Meet people worth
              <span className="block text-brand-700">making plans with.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="mt-6 max-w-xl text-base leading-relaxed text-navy-600 sm:text-lg"
            >
              Companionly helps verified adults find thoughtful company for coffee, dinner, movies, events, and city outings.
              Clear intentions. Public meetups. Your pace.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
              className="mt-8 flex flex-col gap-3 sm:flex-row"
            >
              <Link to="/explore" className="btn-primary w-full px-7 sm:w-auto">
                Browse profiles <FiArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/register" className="btn-outline w-full px-7 sm:w-auto">
                Create free account
              </Link>
            </motion.div>

            <div className="mt-8 flex flex-wrap gap-2">
              {PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => {
                    setSearch(prompt === 'Weekend walk' ? 'walk' : prompt.split(' ')[0].toLowerCase());
                    navigate(`/explore?q=${encodeURIComponent(prompt === 'Weekend walk' ? 'walk' : prompt.split(' ')[0])}`);
                  }}
                  className="rounded-full border border-navy-800/10 bg-white/70 px-4 py-2 text-xs font-semibold text-navy-600 transition hover:border-brand-200 hover:bg-white hover:text-brand-700"
                >
                  {prompt}
                </button>
              ))}
            </div>

            <div className="mt-10 grid grid-cols-3 gap-4 border-t border-navy-800/8 pt-6 sm:max-w-md">
              {[
                ['8+', 'Cities'],
                ['18+', 'Adults only'],
                ['100%', 'Consent-first'],
              ].map(([value, label]) => (
                <div key={label} className="min-w-0">
                  <p className="font-display text-2xl text-navy-800 sm:text-3xl">{value}</p>
                  <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-navy-500">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15, duration: 0.55 }}
            className="relative mx-auto w-full max-w-xl lg:max-w-none"
          >
            <div className="relative grid gap-4 sm:grid-cols-[1.05fr_0.95fr]">
              <div className="space-y-4 sm:pt-10">
                <div className="card overflow-hidden p-3">
                  <div className="relative overflow-hidden rounded-[1.35rem] bg-brand-100">
                    {heroProfiles[0]?.profileImage ? (
                      <img
                        src={imageUrl(heroProfiles[0].profileImage)}
                        alt={heroProfiles[0].name}
                        className="aspect-[4/5] w-full object-cover"
                        loading="eager"
                        decoding="async"
                      />
                    ) : (
                      <div className="aspect-[4/5] w-full bg-brand-gradient" />
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-900/80 via-navy-900/10 to-transparent p-5 text-white">
                      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/70">Featured profile</p>
                      <p className="mt-2 font-display text-3xl leading-none">
                        {heroProfiles[0]?.name?.split(' ')[0] || 'Priya'}
                        {heroProfiles[0]?.age ? `, ${heroProfiles[0].age}` : ''}
                      </p>
                      <p className="mt-2 text-sm text-white/80">{heroProfiles[0]?.location?.city || 'Mumbai'} · Coffee, art, long conversations</p>
                    </div>
                  </div>
                </div>

                <div className="card p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-navy-500">A good first plan</p>
                  <p className="mt-3 font-display text-2xl leading-tight text-navy-800">“Let’s grab coffee near a busy cafe and see if we vibe.”</p>
                  <div className="mt-4 flex items-center gap-3">
                    <div className="flex -space-x-2">
                      {(heroProfiles.length ? heroProfiles : [{ name: 'A' }, { name: 'B' }, { name: 'C' }]).slice(0, 3).map((p, i) => (
                        <span key={p.id || i} className="grid h-9 w-9 place-items-center overflow-hidden rounded-full border-2 border-white bg-brand-100 text-[10px] font-bold text-brand-700">
                          {p.profileImage ? <img src={imageUrl(p.profileImage)} alt="" className="h-full w-full object-cover" /> : p.name?.slice(0, 1)}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs leading-relaxed text-navy-500">Public-first meetups with clear expectations.</p>
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="card bg-navy-800 p-6 text-white">
                  <div className="flex items-center justify-between gap-3">
                    <span className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-semibold text-white/80">How it feels</span>
                    <FiShield className="h-5 w-5 text-accent-400" />
                  </div>
                  <p className="mt-8 font-display text-3xl leading-tight">Less noise.</p>
                  <p className="font-display text-3xl leading-tight text-accent-400">Better plans.</p>
                  <p className="mt-4 text-sm leading-relaxed text-white/68">
                    Profiles show interests, availability, and intent so you can plan something simple and comfortable.
                  </p>
                </div>

                <div className="card p-5">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-navy-800">Popular this week</p>
                    <span className="text-xs font-semibold text-brand-700">Live</span>
                  </div>
                  <div className="mt-4 space-y-3">
                    {(heroProfiles.length ? heroProfiles : featured).slice(0, 3).map((p, i) => (
                      <Link key={p.id || i} to={p.id ? `/profiles/${p.id}` : '/explore'} className="flex items-center gap-3 rounded-2xl p-2 transition hover:bg-mist">
                        <div className="h-12 w-12 overflow-hidden rounded-2xl bg-brand-100">
                          {p.profileImage ? (
                            <img src={imageUrl(p.profileImage)} alt={p.name} className="h-full w-full object-cover" loading="lazy" />
                          ) : (
                            <div className="grid h-full w-full place-items-center bg-brand-gradient text-xs font-bold text-white">{p.name?.slice(0, 2) || 'C'}</div>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-navy-800">{p.name || 'Companion profile'}</p>
                          <p className="truncate text-xs text-navy-500">{p.location?.city || 'Your city'} · {p.interests?.[0] || 'Social plans'}</p>
                        </div>
                        <FiArrowRight className="h-4 w-4 shrink-0 text-navy-400" />
                      </Link>
                    ))}
                    {!loading && heroProfiles.length === 0 && (
                      <p className="text-sm text-navy-500">New profiles appear here as companions join.</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Search band */}
      <section className="container-page -mt-5 sm:-mt-8">
        <form
          onSubmit={submitSearch}
          className="card relative z-10 grid gap-3 p-3 shadow-card sm:p-4 lg:grid-cols-[1fr_240px_auto] lg:items-center"
        >
          <div className="relative min-w-0">
            <label htmlFor="home-search" className="sr-only">Search companions</label>
            <FiSearch className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-navy-400" />
            <input
              id="home-search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Try “coffee”, “museum”, or a name…"
              className="input border-navy-800/5 bg-mist/45 pl-11"
            />
          </div>
          <div className="relative">
            <label htmlFor="home-city" className="sr-only">City</label>
            <FiMapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <select
              id="home-city"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="input cursor-pointer border-navy-800/5 bg-mist/45 pl-10"
            >
              <option value="">Any city</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary w-full lg:w-auto lg:px-8">
            Find people
          </button>
        </form>
      </section>

      {/* Featured */}
      <section className="container-page mt-16 sm:mt-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">Fresh profiles</p>
            <h2 className="section-title mt-3">People open to good company.</h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-navy-500 sm:text-base">
              Real profiles with interests, availability, and boundaries — so planning feels natural.
            </p>
          </div>
          <Link to="/explore" className="btn-outline btn-sm w-full sm:w-auto">
            See all profiles <FiArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <CardsSkeleton count={3} />
          ) : featured.length ? (
            <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
              {featured.map((profile, i) => (
                <ProfileCard
                  key={profile.id}
                  profile={profile}
                  index={i}
                  favorited={ids.has(profile.id)}
                  onFavorite={toggle}
                />
              ))}
            </div>
          ) : (
            <div className="card p-8 text-center text-sm text-navy-500 sm:p-10">
              Companions are joining soon. <Link to="/register" className="link">Create an account</Link> to be first.
            </div>
          )}
        </div>
      </section>
      {/* How it works */}
      <section id="how-it-works" className="container-page mt-20 scroll-mt-24 sm:mt-24">
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">How it works</p>
            <h2 className="section-title mt-3">Simple, respectful, and easy to use.</h2>
            <p className="mt-3 text-sm leading-relaxed text-navy-500 sm:text-base">
              The whole experience is built around one idea: make meeting for a public social plan feel comfortable for both people.
            </p>
          </div>
          <div className="rounded-[1.75rem] border border-brand-100 bg-brand-50/60 p-5 sm:p-6">
            <p className="font-display text-2xl text-navy-800">Built for public plans</p>
            <p className="mt-2 text-sm leading-relaxed text-navy-600">Coffee, dinners, movies, events, walks, shopping — social companionship only. Every request needs consent.</p>
          </div>
        </div>

        <div className="mt-10 grid gap-5 md:grid-cols-3 md:gap-6">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="card p-6"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                  <step.icon className="h-5 w-5" />
                </span>
                <span className="font-display text-3xl text-navy-800/10">0{i + 1}</span>
              </div>
              <h3 className="mt-6 font-sans text-lg font-bold text-navy-800">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-500">{step.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Cities */}
      <section className="container-page mt-20 sm:mt-24">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">Where to meet</p>
            <h2 className="section-title mt-3">Find company in your city.</h2>
          </div>
          <Link to="/explore" className="text-sm font-semibold text-brand-700 hover:underline">
            Browse all cities →
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 lg:grid-cols-4">
          {(cities.length ? cities : ['Mumbai', 'Bengaluru', 'Delhi', 'Pune', 'Kochi', 'Hyderabad', 'Goa', 'Jaipur']).map((c) => (
            <Link
              key={c}
              to={`/explore?city=${encodeURIComponent(c)}`}
              className="group flex min-h-[84px] items-center justify-between gap-4 rounded-[1.5rem] border border-navy-800/6 bg-white px-5 py-4 transition hover:-translate-y-0.5 hover:border-brand-200 hover:shadow-soft"
            >
              <span className="min-w-0">
                <span className="block truncate font-display text-2xl text-navy-800">{c}</span>
                <span className="mt-1 block text-xs font-medium uppercase tracking-[0.1em] text-navy-500">View profiles</span>
              </span>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-mist text-navy-500 transition group-hover:bg-brand-600 group-hover:text-white">
                <FiArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="container-page mt-20 scroll-mt-24 sm:mt-24">
        <div className="grid gap-8 lg:grid-cols-[0.8fr_1.2fr] lg:items-start">
          <div className="max-w-xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">Common questions</p>
            <h2 className="section-title mt-3">Clear answers, before you meet.</h2>
            <p className="mt-3 text-sm leading-relaxed text-navy-500 sm:text-base">
              What Companionly is, how verification works, and what to expect from a safe public meetup.
            </p>
          </div>
          <div className="grid gap-3">
            {HOME_FAQ.map((item) => (
              <details key={item.q} className="card group p-5 sm:p-6">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-sans text-base font-bold text-navy-800 [&::-webkit-details-marker]:hidden">
                  <span className="pr-2">{item.q}</span>
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mist text-brand-700 transition group-open:rotate-45" aria-hidden="true">
                    +
                  </span>
                </summary>
                <p className="mt-4 pr-2 text-sm leading-relaxed text-navy-500 sm:pr-10">{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Safety */}
      <section id="safety" className="mt-20 scroll-mt-24 border-y border-navy-800/5 bg-[#f6f3ef] py-16 sm:mt-24 sm:py-20">
        <div className="container-page grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-semibold text-navy-700 shadow-soft ring-1 ring-navy-800/5">
              <FiShield className="h-3.5 w-3.5 text-brand-700" /> Safety first
            </span>
            <h2 className="mt-5 font-display text-4xl leading-[1.05] text-navy-800 sm:text-5xl">Real connections, clear boundaries.</h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-navy-600 sm:text-base">
              Companionly is for social companionship only. We built the product around consent, privacy and public meetups
              so you always know where you stand.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link to="/register" className="btn-primary w-full sm:w-auto">
                Join safely
              </Link>
              <Link to="/explore" className="btn-outline w-full sm:w-auto">
                Browse profiles
              </Link>
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {SAFETY.map((item) => (
              <div key={item.title} className="rounded-[1.75rem] border border-navy-800/6 bg-white/80 p-6">
                <FiCheckCircle className="h-5 w-5 text-emerald-600" />
                <h3 className="mt-4 font-sans text-base font-bold text-navy-800">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-navy-500">{item.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="container-page mt-20 sm:mt-24">
        <div className="max-w-2xl">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-brand-700">Community</p>
          <h2 className="section-title mt-3">People like the clarity.</h2>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3 md:gap-6">
          {TESTIMONIALS.map((t) => (
            <div key={t.name} className="card p-6">
              <div className="flex gap-1 text-amber-400">
                {Array.from({ length: 5 }).map((_, i) => (
                  <FiStar key={i} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>
              <p className="mt-5 text-sm leading-relaxed text-navy-600">“{t.quote}”</p>
              <div className="mt-6 flex items-center gap-3">
                <Avatar name={t.name} size="sm" />
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-navy-800">{t.name}</p>
                  <p className="text-xs text-navy-500">{t.city}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-page mt-20 sm:mt-24">
        <div className="relative overflow-hidden rounded-[2rem] bg-navy-800 px-6 py-10 text-white shadow-card sm:px-10 sm:py-14">
          <div className="absolute right-0 top-0 h-56 w-56 rounded-full bg-brand-500/20 blur-3xl" />
          <div className="absolute -bottom-10 left-10 h-40 w-40 rounded-full bg-accent-500/20 blur-3xl" />
          <div className="relative grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-2xl">
              <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold text-white/85">
                <FiUsers className="h-3.5 w-3.5" /> 18+ only · non-sexual · public meetups
              </p>
              <h2 className="mt-5 font-display text-4xl leading-[1.02] sm:text-5xl">Ready for a better plan this week?</h2>
              <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/72 sm:text-base">
                Create a free account, verify your email, and find someone who actually wants to do the same thing.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:flex-col lg:min-w-[220px]">
              <Link to="/register" className="btn w-full bg-white text-navy-800 hover:bg-white/92">
                Create free account
              </Link>
              <Link to="/explore" className="btn w-full border border-white/20 bg-transparent text-white hover:bg-white/10">
                Explore profiles
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
