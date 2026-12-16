import { Link } from 'react-router-dom';
import { FiCheckCircle, FiShield } from 'react-icons/fi';
import Logo from './Logo.jsx';

export default function AuthShell({ title, subtitle, children, footer, compact = false }) {
  return (
    <div className="container-page py-6 sm:py-8 lg:py-14">
      <div className="grid overflow-hidden rounded-[2rem] bg-white shadow-card lg:grid-cols-2">
        <div className="relative hidden flex-col justify-between bg-navy-gradient p-10 text-white lg:flex">
          <div className="absolute inset-0 bg-mesh opacity-70" />
          <div className="relative">
            <Logo light />
            <h2 className="mt-12 font-display text-3xl font-extrabold leading-tight xl:text-4xl">
              Good company is
              <br />
              <span className="text-accent-400">one hello away.</span>
            </h2>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-white/65">
              Join verified adults for coffee, dinner, movies, events and city outings — always in public, always with
              consent.
            </p>
          </div>

          <div className="relative space-y-3">
            {[
              'Email verification for every member',
              'You accept or decline every request',
              'Block, report and privacy controls',
              'Strictly non-sexual social meetups',
            ].map((item) => (
              <p key={item} className="flex items-center gap-2.5 text-sm text-white/75">
                <FiCheckCircle className="h-4 w-4 shrink-0 text-emerald-400" /> {item}
              </p>
            ))}
            <div className="mt-8 flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-xs leading-relaxed text-white/65">
              <FiShield className="h-4 w-4 shrink-0 text-accent-400" />
              Adults only (18+). Your contact details stay private.
            </div>
          </div>
        </div>

        <div className="p-5 sm:p-8 lg:p-12">
          <div className="mb-6 flex items-center justify-between lg:hidden">
            <Logo />
            <span className="chip">18+ only</span>
          </div>
          <h1 className="font-display text-2xl font-extrabold text-navy-800 sm:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 max-w-lg text-sm leading-relaxed text-navy-500">{subtitle}</p>}
          <div className={`mt-8 ${compact ? '' : 'space-y-4'}`}>{children}</div>
          {footer && <div className="mt-6 text-center text-sm text-navy-500">{footer}</div>}
          <p className="mt-8 text-center text-[11px] leading-relaxed text-navy-400">
            By continuing you agree to our community rules and confirm you are 18 or older.{' '}
            <Link to="/#safety" className="underline underline-offset-4 hover:text-brand-600">Read the rules</Link>.
          </p>
        </div>
      </div>
    </div>
  );
}
