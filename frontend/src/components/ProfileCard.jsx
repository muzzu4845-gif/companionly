import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FiHeart, FiMapPin, FiMessageCircle } from 'react-icons/fi';
import Avatar from './Avatar.jsx';
import { VerifiedBadge } from './Badges.jsx';
import { imageUrl } from '../services/api.js';

export default function ProfileCard({ profile, favorited, onFavorite, index = 0, favoriteBusy = false }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.04, 0.3) }}
      className="card group overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-card"
    >
      <Link to={`/profiles/${profile.id}`} className="block">
        <div className="relative aspect-[4/3.4] overflow-hidden bg-brand-100">
          {profile.profileImage ? (
            <img
              src={imageUrl(profile.profileImage)}
              alt={profile.name}
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
              loading="lazy"
            />
          ) : (
            <div className="grid h-full w-full place-items-center bg-brand-gradient text-4xl font-bold text-white">
              {profile.name?.slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-navy-900/80 to-transparent" />
          <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
            <VerifiedBadge verified={profile.isVerified} status={profile.verificationStatus} />
          </div>
          {profile.isOnline && (
            <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online
            </span>
          )}
          <div className="absolute inset-x-0 bottom-0 p-4">
            <h3 className="font-display text-lg font-bold text-white">
              {profile.name}
              {profile.age ? <span className="font-medium text-white/80">, {profile.age}</span> : null}
            </h3>
            <p className="mt-0.5 inline-flex items-center gap-1 text-xs font-medium text-white/85">
              <FiMapPin className="h-3.5 w-3.5" /> {profile.location?.city || 'City not set'}
            </p>
          </div>
        </div>
      </Link>

      <div className="p-4">
        <p className="line-clamp-2 min-h-[2.5rem] text-sm leading-relaxed text-navy-600">
          {profile.bio || 'New here — say hello to get to know me.'}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {(profile.interests || []).slice(0, 2).map((i) => (
            <span key={i} className="chip">
              {i}
            </span>
          ))}
          {(profile.languages || []).slice(0, 1).map((l) => (
            <span key={l} className="chip-neutral">
              {l}
            </span>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-2">
          <Link to={`/profiles/${profile.id}`} className="btn-primary btn-sm flex-1">
            View profile
          </Link>
          <button
            type="button"
            onClick={() => onFavorite?.(profile)}
            disabled={favoriteBusy}
            className={`grid h-9 w-9 shrink-0 place-items-center rounded-full border transition disabled:cursor-not-allowed disabled:opacity-60 ${
              favorited
                ? 'border-accent-300 bg-accent-500/10 text-accent-600'
                : 'border-navy-800/10 text-navy-500 hover:border-accent-300 hover:text-accent-500'
            }`}
            aria-label={favorited ? 'Remove from favorites' : 'Add to favorites'}
            aria-pressed={Boolean(favorited)}
          >
            <FiHeart className={`h-4 w-4 ${favorited ? 'fill-accent-500' : ''}`} />
          </button>
          <Link
            to={`/profiles/${profile.id}`}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-navy-800/10 text-navy-500 transition hover:border-brand-300 hover:text-brand-600"
            aria-label="Message companion"
          >
            <FiMessageCircle className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </motion.article>
  );
}
