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
    <footer className="mt-16 border-t border-navy-800/10 bg-white sm:mt-24">
      <div className="container-page grid gap-10 py-12 sm:py-16 md:grid-cols-2 lg:grid-cols-5 lg:gap-12">
        <div className="md:col-span-2">
          <Logo />
          <p className="mt-5 max-w-sm text-sm leading-relaxed text-navy-500">
            Companionly is an 18+ platform for social companionship. Meet verified adults for coffee, dinner, movies,
            events and city outings — always in public places, always on your terms.
          </p>
          <div className="mt-6 flex items-center gap-2.5">
            {[
              { Icon: FiInstagram, label: 'Instagram' },
              { Icon: FiTwitter, label: 'Twitter' },
              { Icon: FiMail, label: 'Email' },
            ].map(({ Icon, label }) => (
              <span
                key={label}
                aria-label={label}
                className="grid h-10 w-10 place-items-center rounded-full border border-navy-800/10 bg-white text-navy-600 transition hover:border-brand-300 hover:text-brand-600"
              >
                <Icon className="h-4 w-4" />
              </span>
            ))}
          </div>
          <p className="mt-6 inline-flex items-center gap-2 rounded-full bg-mist px-3.5 py-2 text-xs font-semibold text-navy-600">
            <FiMapPin className="h-3.5 w-3.5 text-brand-600" /> Available in 8 cities
          </p>
        </div>

        {columns.map((col) => (
          <div key={col.title} className="min-w-0">
            <h4 className="font-sans text-xs font-bold uppercase tracking-[0.12em] text-navy-900">{col.title}</h4>
            <ul className="mt-4 space-y-1">
              {col.links.map((link) => (
                <li key={link.label}>
                  <Link
                    to={link.to}
                    className="inline-flex min-h-[40px] items-center text-sm text-navy-500 transition hover:text-brand-600"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-navy-800/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-6 text-center text-xs leading-relaxed text-navy-500 sm:flex-row sm:text-left">
          <p>© {new Date().getFullYear()} Companionly. All rights reserved. Adults only (18+).</p>
          <p className="inline-flex items-center gap-1.5">
            Made with <FiHeart className="h-3.5 w-3.5 fill-accent-500 text-accent-500" /> for meaningful connections
          </p>
        </div>
      </div>
    </footer>
  );
}
