import { Link } from 'react-router-dom';
import { FiHeart, FiInstagram, FiMail, FiMapPin, FiTwitter } from 'react-icons/fi';
import Logo from './Logo.jsx';

const columns = [
  {
    title: 'Discover',
    links: [
      { label: 'Explore companions', to: '/explore' },
      { label: 'How it works', to: '/#how-it-works' },
      { label: 'Popular cities', to: '/explore' },
      { label: 'Create an account', to: '/register' },
    ],
  },
  {
    title: 'Trust & Safety',
    links: [
      { label: 'Safety guidelines', to: '/#safety' },
      { label: 'Community rules', to: '/#safety' },
      { label: 'Report a profile', to: '/#safety' },
      { label: '18+ policy', to: '/#safety' },
    ],
  },
  {
    title: 'Account',
    links: [
      { label: 'Log in', to: '/login' },
      { label: 'Dashboard', to: '/dashboard' },
      { label: 'Messages', to: '/dashboard/messages' },
      { label: 'Settings', to: '/dashboard/settings' },
    ],
  },
];

export default function Footer() {
  return (
    <footer className="mt-24 bg-navy-gradient text-white">
      <div className="container-page grid gap-12 py-16 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <Logo light />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/60">
            Companionly is an 18+ platform for social companionship. Meet verified adults for coffee, dinner, movies,
            events and city outings — always in public places, always on your terms.
          </p>
          <div className="mt-6 flex items-center gap-3">
            {[FiInstagram, FiTwitter, FiMail].map((Icon, i) => (
              <span
                key={i}
                className="grid h-9 w-9 place-items-center rounded-full border border-white/10 bg-white/5 text-white/70"
              >
                <Icon className="h-4 w-4" />
              </span>
            ))}
          </div>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white/70">
            <FiMapPin className="h-3.5 w-3.5" /> Available in 8 cities
          </p>
        </div>

        {columns.map((col) => (
          <div key={col.title}>
            <h4 className="font-display text-sm font-bold uppercase tracking-wider text-white/90">{col.title}</h4>
            <ul className="mt-4 space-y-2.5">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="text-sm text-white/60 transition hover:text-white">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-6 text-xs text-white/50 sm:flex-row">
          <p>© {new Date().getFullYear()} Companionly. All rights reserved. Adults only (18+).</p>
          <p className="inline-flex items-center gap-1.5">
            Made with <FiHeart className="h-3.5 w-3.5 text-accent-500" /> for meaningful connections
          </p>
        </div>
      </div>
    </footer>
  );
}
