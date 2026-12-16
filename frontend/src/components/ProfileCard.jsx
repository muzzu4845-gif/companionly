import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiHeart, FiMapPin, FiMessageCircle } from 'react-icons/fi';
import Avatar from './Avatar.jsx';
import { VerifiedBadge } from './Badges.jsx';
import { imageUrl } from '../services/api.js';

export default function ProfileCard({ profile, favorited, onFavorite, index = 0, favoriteBusy = false }) {
  const messageTo = `/profiles/${profile.id}?action=message`;

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.3) }}
      className="card group flex h-full flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-card"
    >
      <Link to={`/profiles/${profile.id}`} className="block">
        <div className="relative aspect-[4/4.2] overflow-hidden bg-brand-100 sm:aspect-[4/3.6]">
          {profile.profileImage ? (
            <img
              src={imageUrl(profile.profileImage)}
              alt={profile.name}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
              loading="lazy"
              decoding="async"
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-brand-gradient text-4xl font-bold text-white">
              {profile.name?.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-navy-900/85 via-navy-900/25 to-transparent" />
          <div className="absolute left-3 top-3 flex max-w-[calc(100%-5rem)] flex-wrap gap-1.5">
            <VerifiedBadge verified={profile.isVerified} status={profile.verificationStatus} />
          </div>
          {profile.isOnline && (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 shadow-soft backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online
            </span>
          )}
          <div className="absolute inset-x-0 bottom-0 p-4">
            <div className="flex items-end gap-2">
              <div className="min-w-0 flex-1">
                <h3 className="truncate font-display text-lg font-bold text-white">
                  {profile.name}
                  {profile.age ? <span className="font-medium text-white/80">, {profile.age}</span> : null}
                </h3>
                <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-white/85">
                  <FiMapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{profile.location?.city || 'City not set'}</span>
                </p>
              </div>
            </div>
          </div>
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="line-clamp-2 min-h-[2.75rem] text-sm leading-relaxed text-navy-600">
          {profile.bio || 'New here — say hello to get to know me.'}
        </p>

        <div className="mt-3 flex min-h-[2rem] flex-wrap gap-1.5">
          {(profile.interests || []).slice(0, 2).map((i) => (
            <span key={i} className="chip max-w-full truncate">
              {i}
            </span>
          ))}
          {(profile.languages || []).slice(0, 1).map((l) => (
            <span key={l} className="chip-neutral max-w-full truncate">
              {l}
            </span>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Link to={`/profiles/${profile.id}`} className="btn-primary btn-sm min-w-0 flex-1">
            View profile
          </Link>
          <button
            type="button"
            onClick={() => onFavorite?.(profile)}
            disabled={favoriteBusy}
            className={`grid h-10 w-10 shrink-0 place-items-center rounded-full border transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 ${
              favorited
                ? 'border-accent-300 bg-accent-500/10 text-accent-600'
                : 'border-navy-800/10 bg-white text-navy-500 hover:border-accent-300 hover:text-accent-500'
            }`}
            aria-label={favorited ? `Remove ${profile.name} from favorites` : `Save ${profile.name} to favorites`}
            aria-pressed={Boolean(favorited)}
            title={favorited ? 'Saved' : 'Save profile'}
          >
            <FiHeart className={`h-4 w-4 ${favorited ? 'fill-current' : ''}`} />
          </button>
          <Link
            to={messageTo}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-navy-800/10 bg-white text-navy-500 transition hover:border-brand-300 hover:text-brand-600 active:scale-[0.98]"
            aria-label={`Message ${profile.name}`}
            title="View profile to message"
          >
            <FiMessageCircle className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
