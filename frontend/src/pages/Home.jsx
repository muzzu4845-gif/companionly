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
    title: 'Discover companions',
    text: 'Browse verified 18+ profiles by city, interests, languages and availability.',
  },
  {
    icon: FiHeart,
    title: 'Connect & request',
    text: 'Send a connection request or a meetup request for coffee, dinner, a movie or a city outing.',
  },
  {
    icon: FiCoffee,
    title: 'Meet in public',
    text: 'Once your request is accepted, chat, confirm the details and meet at a public place.',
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

  return (
    <div>
      <JsonLd id="home" data={HOME_JSON_LD} />
      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-mist" />
        <div className="absolute inset-0 -z-10 animate-pulse-soft bg-mesh opacity-90" />
        <div className="container-page grid items-center gap-12 pb-20 pt-14 lg:grid-cols-[1.05fr_0.95fr] lg:pb-28 lg:pt-24">
          <div>
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/70 px-3 py-1.5 text-xs font-semibold text-brand-700 backdrop-blur"
            >
              <FiShield className="h-3.5 w-3.5" /> Verified 18+ social companionship
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.05 }}
              className="mt-5 font-display text-4xl font-extrabold leading-[1.05] text-navy-800 sm:text-5xl lg:text-6xl"
            >
              Find Your <span className="text-gradient">Perfect Companion</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.12 }}
              className="mt-5 max-w-xl text-base leading-relaxed text-navy-600 sm:text-lg"
            >
              Connect with verified adults for meaningful conversations, social outings, and memorable experiences.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.18 }}
              className="mt-8 flex flex-wrap gap-3"
            >
              <Link to="/explore" className="btn-primary px-7 py-3.5">
                Explore profiles <FiArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/register" className="btn-outline px-7 py-3.5">
                Create account
              </Link>
            </motion.div>

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-4">
              {[
                ['8+', 'Cities covered'],
                ['100%', 'Consent-based'],
                ['18+', 'Adults only'],
              ].map(([value, label]) => (
                <div key={label}>
                  <p className="font-display text-2xl font-extrabold text-navy-800">{value}</p>
                  <p className="text-xs font-medium uppercase tracking-wide text-navy-500">{label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Hero collage */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.15, duration: 0.6 }}
            className="relative mx-auto w-full max-w-md lg:max-w-none"
          >
            <div className="relative rounded-[2.5rem] bg-navy-gradient p-6 shadow-glow sm:p-8">
              <div className="absolute -right-4 -top-4 grid h-16 w-16 place-items-center rounded-3xl bg-accent-500 text-white shadow-pink">
                <FiHeart className="h-7 w-7 fill-white" />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-white/50">Tonight in the city</p>
                  <p className="mt-1 font-display text-xl font-bold text-white">Dinner & a gallery walk</p>
                </div>
                <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-[11px] font-semibold text-emerald-300">
                  Public place
                </span>
              </div>

              <div className="mt-6 grid grid-cols-2 gap-3">
                {featured.slice(0, 4).length > 0
                  ? featured.slice(0, 4).map((p) => (
                      <Link
                        key={p.id}
                        to={`/profiles/${p.id}`}
                        className="group relative overflow-hidden rounded-3xl bg-white/10"
                      >
                        <div className="aspect-[4/5] w-full">
                          {p.profileImage ? (
                            <img
                              src={imageUrl(p.profileImage)}
                              alt={p.name}
                              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                            />
                          ) : (
                            <div className="grid h-full place-items-center bg-brand-gradient text-2xl font-bold text-white">
                              {p.name.slice(0, 2)}
                            </div>
                          )}
                        </div>
                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy-900/85 to-transparent p-3">
                          <p className="truncate text-xs font-bold text-white">{p.name.split(' ')[0]}</p>
                          <p className="truncate text-[10px] text-white/70">{p.location?.city}</p>
                        </div>
                      </Link>
                    ))
                  : Array.from({ length: 4 }).map((_, i) => (
                      <div key={i} className="aspect-[4/5] w-full animate-pulse rounded-3xl bg-white/10" />
                    ))}
              </div>

              <div className="mt-6 flex items-center justify-between rounded-2xl bg-white/10 px-4 py-3 backdrop-blur">
                <div className="flex -space-x-2">
                  {['PS', 'AI', 'RK'].map((s) => (
                    <span
                      key={s}
                      className="grid h-8 w-8 place-items-center rounded-full border-2 border-navy-800 bg-brand-gradient text-[10px] font-bold text-white"
                    >
                      {s}
                    </span>
                  ))}
                </div>
                <p className="text-xs font-medium text-white/70">Joined by members in your city</p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Search band */}
      <section className="container-page -mt-10 sm:-mt-12">
        <form
          onSubmit={submitSearch}
          className="card flex flex-col gap-3 p-4 shadow-card sm:flex-row sm:items-center sm:gap-2 sm:p-3"
        >
          <div className="relative flex-1">
            <FiSearch className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-navy-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Name, interest or keyword…"
              className="input border-0 bg-transparent pl-11 focus:ring-0"
              aria-label="Search companions"
            />
          </div>
          <div className="hidden h-8 w-px bg-navy-800/10 sm:block" />
          <div className="relative sm:w-52">
            <FiMapPin className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-navy-400" />
            <select
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="input cursor-pointer border-0 bg-transparent pl-10 focus:ring-0"
              aria-label="Filter by city"
            >
              <option value="">Any city</option>
              {cities.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary shrink-0 sm:px-6">
            Search
          </button>
        </form>
      </section>

      {/* Featured */}
      <section className="container-page mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="chip">
              <FiStar className="h-3 w-3" /> Featured
            </span>
            <h2 className="section-title mt-3">Companions you might click with</h2>
            <p className="mt-2 max-w-xl text-sm text-navy-500">
              Hand-picked profiles from across the country. Every companion sets their own availability and rules.
            </p>
          </div>
          <Link to="/explore" className="btn-outline btn-sm">
            View all <FiArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-8">
          {loading ? (
            <CardsSkeleton count={3} />
          ) : featured.length ? (
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
            <div className="card p-10 text-center text-sm text-navy-500">
              Companions are joining soon. <Link to="/register" className="link">Create an account</Link> to be first.
            </div>
          )}
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="container-page mt-24 scroll-mt-24">
        <div className="text-center">
          <span className="chip">Simple & safe</span>
          <h2 className="section-title mt-3">How Companionly works</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-navy-500">
            Three steps from a profile to a great evening — with consent and safety built into every step.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {STEPS.map((step, i) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.08 }}
              className="card relative p-6"
            >
              <span className="absolute right-5 top-5 font-display text-4xl font-extrabold text-navy-800/5">
                0{i + 1}
              </span>
              <span className="grid h-12 w-12 place-items-center rounded-2xl bg-brand-gradient text-white shadow-glow">
                <step.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-navy-800">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-navy-500">{step.text}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Cities */}
      <section className="container-page mt-24">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="chip">Where to meet</span>
            <h2 className="section-title mt-3">Popular cities</h2>
          </div>
          <Link to="/explore" className="text-sm font-semibold text-brand-600 hover:underline">
            Browse all cities →
          </Link>
        </div>
        <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cities.map((c) => (
            <Link
              key={c}
              to={`/explore?city=${encodeURIComponent(c)}`}
              className="card group flex items-center justify-between p-5 transition hover:-translate-y-0.5 hover:shadow-card"
            >
              <span>
                <span className="block font-display text-base font-bold text-navy-800">{c}</span>
                <span className="mt-0.5 block text-xs text-navy-500">Companions available</span>
              </span>
              <span className="grid h-9 w-9 place-items-center rounded-full bg-brand-50 text-brand-600 transition group-hover:bg-brand-500 group-hover:text-white">
                <FiArrowRight className="h-4 w-4" />
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="container-page mt-24 scroll-mt-24">
        <div className="max-w-2xl">
          <span className="chip">Common questions</span>
          <h2 className="section-title mt-3">Frequently asked questions</h2>
          <p className="mt-2 text-sm text-navy-500">
            What Companionly is, how verification works and how to stay safe when you meet.
          </p>
        </div>
        <div className="mt-8 grid gap-3 lg:grid-cols-2">
          {HOME_FAQ.map((item) => (
            <details key={item.q} className="card group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-display text-base font-bold text-navy-800">
                {item.q}
                <span className="text-brand-600 transition group-open:rotate-45" aria-hidden="true">
                  +
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-navy-500">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Safety */}
      <section id="safety" className="mt-24 scroll-mt-24 bg-navy-gradient py-20 text-white">
        <div className="container-page">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-center">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/80">
                <FiShield className="h-3.5 w-3.5" /> Trust & safety
              </span>
              <h2 className="mt-4 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
                A platform built around <span className="text-accent-400">consent</span> and public meetups
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/60">
                Companionly is strictly non-sexual. We connect adults for conversation and social activities. Anyone
                requesting sexual services is removed permanently.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/70">
                  18+ only
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/70">
                  Consent-first
                </span>
                <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-medium text-white/70">
                  Report & block tools
                </span>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {SAFETY.map((s) => (
                <div key={s.title} className="rounded-3xl border border-white/10 bg-white/5 p-5 backdrop-blur">
                  <FiCheckCircle className="h-5 w-5 text-emerald-400" />
                  <h3 className="mt-3 text-sm font-bold text-white">{s.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-white/60">{s.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="container-page mt-24">
        <div className="text-center">
          <span className="chip">Real stories</span>
          <h2 className="section-title mt-3">Good company, better evenings</h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {TESTIMONIALS.map((t) => (
            <figure key={t.name} className="card flex h-full flex-col p-6">
              <div className="flex gap-0.5 text-amber-400">
                {Array.from({ length: 5 }).map((_, i) => (
                  <FiStar key={i} className="h-4 w-4 fill-amber-400" />
                ))}
              </div>
              <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-navy-600">“{t.quote}”</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t border-navy-800/5 pt-4">
                <Avatar name={t.name} size="sm" />
                <div>
                  <p className="text-sm font-bold text-navy-800">{t.name}</p>
                  <p className="text-xs text-navy-500">{t.city}</p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="container-page mt-24">
        <div className="relative overflow-hidden rounded-4xl bg-brand-gradient px-6 py-14 text-center text-white shadow-glow sm:px-12">
          <div className="absolute -left-16 -top-16 h-48 w-48 rounded-full bg-white/15 blur-2xl" />
          <div className="absolute -bottom-20 -right-10 h-56 w-56 rounded-full bg-navy-900/20 blur-2xl" />
          <FiUsers className="mx-auto h-8 w-8" />
          <h2 className="relative mx-auto mt-4 max-w-2xl font-display text-3xl font-extrabold sm:text-4xl">
            Your next great evening starts with a hello
          </h2>
          <p className="relative mx-auto mt-3 max-w-xl text-sm text-white/80">
            Join a community of adults who value good conversation, clear boundaries and safe, public meetups.
          </p>
          <div className="relative mt-7 flex flex-wrap justify-center gap-3">
            <Link to="/register" className="btn bg-white px-7 py-3.5 text-brand-700 hover:bg-white/90">
              Create free account
            </Link>
            <Link to="/explore" className="btn border border-white/40 px-7 py-3.5 text-white hover:bg-white/10">
              Browse companions
            </Link>
          </div>
          <p className="relative mt-5 text-[11px] uppercase tracking-widest text-white/60">Adults 18+ only</p>
        </div>
      </section>
    </div>
  );
}
