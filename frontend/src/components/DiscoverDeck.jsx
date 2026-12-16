import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useMotionValue, useTransform } from 'framer-motion';
import {
  FiBookmark,
  FiChevronLeft,
  FiChevronRight,
  FiHeart,
  FiMapPin,
  FiRefreshCw,
  FiSend,
  FiShield,
  FiX,
} from 'react-icons/fi';
import Modal from './Modal.jsx';
import Avatar from './Avatar.jsx';
import { VerifiedBadge } from './Badges.jsx';
import { connectionApi } from '../services/endpoints.js';
import { errorMessage, imageUrl } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CardsSkeleton } from './Skeleton.jsx';

const NOTE_IDEAS = [
  'Coffee and a long chat?',
  'Museum or gallery walk?',
  'Dinner at a nice public place?',
  'Movie night?',
  'Weekend city exploration?',
];

const DAY_SHORT = {
  Monday: 'Mon',
  Tuesday: 'Tue',
  Wednesday: 'Wed',
  Thursday: 'Thu',
  Friday: 'Fri',
  Saturday: 'Sat',
  Sunday: 'Sun',
};

export default function DiscoverDeck({
  profiles,
  loading,
  error,
  onRetry,
  favoritedIds,
  onFavorite,
  hasNextPage,
  onLoadMore,
  onReset,
}) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();
  const [index, setIndex] = useState(0);
  const [photoIndex, setPhotoIndex] = useState(0);
  const [likeOpen, setLikeOpen] = useState(false);
  const [likeMessage, setLikeMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [likeError, setLikeError] = useState('');
  const x = useMotionValue(0);
  const rotate = useTransform(x, [-240, 240], [-7, 7]);
  const likeHint = useTransform(x, [30, 150], [0, 1]);
  const skipHint = useTransform(x, [-150, -30], [1, 0]);

  const profile = profiles[index];

  useEffect(() => {
    setIndex(0);
  }, [profiles]);

  useEffect(() => {
    setPhotoIndex(0);
    setLikeMessage('');
    setLikeError('');
  }, [profile?.id]);

  const photos = useMemo(() => {
    if (!profile) return [];
    return [profile.profileImage, ...(profile.photos || [])].filter(Boolean).filter((src, i, arr) => arr.indexOf(src) === i);
  }, [profile]);

  const nextPhoto = () => {
    if (photos.length > 1) setPhotoIndex((i) => (i + 1) % photos.length);
  };

  const prevPhoto = () => {
    if (photos.length > 1) setPhotoIndex((i) => (i - 1 + photos.length) % photos.length);
  };

  const skip = () => {
    setIndex((i) => i + 1);
  };

  const openLike = () => {
    if (!user) {
      toast.info('Log in to send a like and start a connection.');
      navigate('/login', { state: { from: '/explore' } });
      return;
    }
    if (!user.emailVerified) {
      toast.info('Verify your email address before sending a like.');
      navigate('/verify-email');
      return;
    }
    setLikeError('');
    setLikeOpen(true);
  };

  const sendLike = async (e) => {
    e.preventDefault();
    if (!profile || sending) return;
    setSending(true);
    setLikeError('');
    try {
      const { data } = await connectionApi.send(profile.id, likeMessage.trim());
      toast.success(data.message || `Like sent to ${profile.name}.`);
      setLikeOpen(false);
      setLikeMessage('');
      setIndex((i) => i + 1);
    } catch (err) {
      const message = errorMessage(err, 'Could not send your like right now.');
      setLikeError(message);
      toast.error(message);
    } finally {
      setSending(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-[540px]">
        <CardsSkeleton count={1} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto w-full max-w-[540px] rounded-[1.75rem] border border-navy-800/10 bg-white p-8 text-center shadow-soft">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-mist text-navy-600">
          <FiShield className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-display text-xl font-extrabold text-navy-800">We could not load profiles</h2>
        <p className="mt-2 text-sm leading-relaxed text-navy-500">{error}</p>
        <button type="button" onClick={onRetry} className="btn-primary mt-6">
          <FiRefreshCw className="h-4 w-4" /> Try again
        </button>
      </div>
    );
  }

  if (!profiles.length) {
    return (
      <div className="mx-auto w-full max-w-[540px] rounded-[1.75rem] border border-navy-800/10 bg-white p-8 text-center shadow-soft">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-600">
          <FiHeart className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-display text-xl font-extrabold text-navy-800">No more profiles here</h2>
        <p className="mt-2 text-sm leading-relaxed text-navy-500">
          Try clearing a filter or widening your age range to see more people.
        </p>
        <button type="button" onClick={onReset} className="btn-primary mt-6">
          Reset filters
        </button>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="mx-auto w-full max-w-[540px] rounded-[1.75rem] border border-navy-800/10 bg-white p-8 text-center shadow-soft">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-50 text-brand-600">
          <FiHeart className="h-6 w-6" />
        </div>
        <h2 className="mt-4 font-display text-xl font-extrabold text-navy-800">You&apos;re all caught up</h2>
        <p className="mt-2 text-sm leading-relaxed text-navy-500">
          {hasNextPage
            ? 'There are more companions matching your filters. Keep browsing or start fresh.'
            : 'You have seen everyone who matches these filters. Reset a filter or check back soon.'}
        </p>
        <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
          {hasNextPage ? (
            <button type="button" onClick={onLoadMore} className="btn-primary">
              Load more profiles
            </button>
          ) : null}
          <button type="button" onClick={onReset} className="btn-outline">
            <FiRefreshCw className="h-4 w-4" /> Reset filters
          </button>
        </div>
      </div>
    );
  }

  const favorited = favoritedIds?.has(profile.id);
  const firstName = profile.name.split(' ')[0];
  const currentPhoto = photos[photoIndex];

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <AnimatePresence mode="wait">
        <motion.article
          key={profile.id}
          style={{ x, rotate }}
          drag="x"
          dragConstraints={{ left: 0, right: 0 }}
          dragElastic={0.55}
          onDragEnd={(_, info) => {
            if (info.offset.x > 110) openLike();
            else if (info.offset.x < -110) skip();
            x.set(0);
          }}
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -12, scale: 0.98 }}
          transition={{ duration: 0.22 }}
          className="touch-pan-y overflow-hidden rounded-[2rem] border border-navy-800/10 bg-white shadow-card"
        >
          <div className="relative bg-mist">
            <div className="relative aspect-[4/4.6] w-full overflow-hidden sm:aspect-[4/4.2]">
              {currentPhoto ? (
                <img
                  src={imageUrl(currentPhoto)}
                  alt={`${profile.name}${photos.length > 1 ? ` photo ${photoIndex + 1}` : ''}`}
                  className="h-full w-full object-cover"
                  loading="eager"
                  decoding="async"
                />
              ) : (
                <div className="grid h-full w-full place-items-center bg-brand-gradient font-display text-6xl font-extrabold text-white">
                  {profile.name.slice(0, 2).toUpperCase()}
                </div>
              )}

              <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 bg-gradient-to-b from-black/35 to-transparent p-4">
                <VerifiedBadge verified={profile.isVerified} status={profile.verificationStatus} />
                {profile.isOnline ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-emerald-700 shadow-soft">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" /> Online
                  </span>
                ) : null}
              </div>

              {photos.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={prevPhoto}
                    className="absolute left-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-white backdrop-blur transition hover:bg-black/50"
                    aria-label="Previous photo"
                  >
                    <FiChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={nextPhoto}
                    className="absolute right-3 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-black/35 text-white backdrop-blur transition hover:bg-black/50"
                    aria-label="Next photo"
                  >
                    <FiChevronRight className="h-5 w-5" />
                  </button>
                  <div className="absolute inset-x-0 top-3 flex justify-center gap-1.5 px-16">
                    {photos.map((src, i) => (
                      <button
                        key={`${src}-${i}`}
                        type="button"
                        onClick={() => setPhotoIndex(i)}
                        aria-label={`Show photo ${i + 1}`}
                        className={`h-1.5 flex-1 rounded-full transition ${i === photoIndex ? 'bg-white' : 'bg-white/45'}`}
                      />
                    ))}
                  </div>
                </>
              ) : null}

              <motion.span
                style={{ opacity: likeHint }}
                className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 -rotate-12 rounded-2xl border-4 border-brand-500 bg-white/90 px-4 py-2 font-display text-xl font-bold text-brand-700 shadow-card"
              >
                Like
              </motion.span>
              <motion.span
                style={{ opacity: skipHint }}
                className="pointer-events-none absolute right-4 top-1/2 z-10 -translate-y-1/2 rotate-12 rounded-2xl border-4 border-navy-500 bg-white/90 px-4 py-2 font-display text-xl font-bold text-navy-700 shadow-card"
              >
                Skip
              </motion.span>

              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent px-5 pb-5 pt-20 text-white">
                <h2 className="font-display text-3xl font-extrabold leading-tight sm:text-4xl">
                  {firstName}
                  {profile.age ? <span className="font-medium text-white/85">, {profile.age}</span> : null}
                </h2>
                <p className="mt-1.5 flex items-center gap-1.5 text-sm font-medium text-white/90">
                  <FiMapPin className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    {profile.location?.city || 'City not shared'}
                    {profile.location?.country ? `, ${profile.location.country}` : ''}
                  </span>
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4 p-5 sm:p-6">
            <div className="rounded-2xl border border-navy-800/10 bg-white p-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-navy-500">A little about me</p>
              <p className="mt-2 whitespace-pre-line text-[15px] leading-relaxed text-navy-800">
                {profile.bio || 'New here and open to meeting someone genuine for a relaxed public plan.'}
              </p>
            </div>

            {profile.availability?.length ? (
              <div className="rounded-2xl border border-navy-800/10 bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-navy-500">Usually free</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {profile.availability.map((day) => (
                    <span key={day} className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-700">
                      {DAY_SHORT[day] || day}
                    </span>
                  ))}
                </div>
                {profile.availabilityNote ? (
                  <p className="mt-2 text-sm leading-relaxed text-navy-600">{profile.availabilityNote}</p>
                ) : null}
              </div>
            ) : null}

            {profile.interests?.length || profile.hobbies?.length ? (
              <div className="rounded-2xl border border-navy-800/10 bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-navy-500">Interests</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {[...(profile.interests || []), ...(profile.hobbies || [])].slice(0, 12).map((item) => (
                    <span key={item} className="rounded-full bg-mist px-3 py-1.5 text-xs font-medium text-navy-700">
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            {profile.languages?.length ? (
              <div className="rounded-2xl border border-navy-800/10 bg-white p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-navy-500">Languages</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {profile.languages.map((language) => (
                    <span key={language} className="rounded-full bg-mist px-3 py-1.5 text-xs font-medium text-navy-700">
                      {language}
                    </span>
                  ))}
                </div>
              </div>
            ) : null}

            <p className="text-center text-[11px] leading-relaxed text-navy-500">
              Public social plans only · consent required · no payment through the platform.
            </p>
          </div>
        </motion.article>
      </AnimatePresence>

      <p className="mt-3 text-center text-[11px] font-medium text-navy-500">
        Swipe left to skip · swipe right to like
      </p>

      <div className="sticky bottom-[calc(82px+env(safe-area-inset-bottom))] z-20 mt-3 flex items-center justify-center gap-3 rounded-full border border-navy-800/10 bg-white/95 p-2.5 shadow-card backdrop-blur">
        <button
          type="button"
          onClick={skip}
          className="grid h-14 w-14 place-items-center rounded-full border border-navy-800/15 bg-white text-navy-700 transition hover:border-navy-800/40 hover:bg-mist active:scale-95"
          aria-label={`Skip ${firstName}`}
          title="Skip"
        >
          <FiX className="h-6 w-6" />
        </button>

        <button
          type="button"
          onClick={() => onFavorite?.(profile)}
          className={`grid h-11 w-11 place-items-center rounded-full border transition active:scale-95 ${
            favorited
              ? 'border-brand-200 bg-brand-50 text-brand-700'
              : 'border-navy-800/10 bg-white text-navy-600 hover:border-brand-200 hover:text-brand-700'
          }`}
          aria-label={favorited ? `Remove ${firstName} from favorites` : `Save ${firstName} to favorites`}
          aria-pressed={Boolean(favorited)}
          title={favorited ? 'Saved' : 'Save profile'}
        >
          <FiBookmark className={`h-5 w-5 ${favorited ? 'fill-current' : ''}`} />
        </button>

        <Link
          to={`/profiles/${profile.id}`}
          className="inline-flex min-h-[44px] items-center justify-center rounded-full px-4 text-sm font-semibold text-navy-700 transition hover:bg-mist"
        >
          View profile
        </Link>

        <button
          type="button"
          onClick={openLike}
          className="grid h-16 w-16 place-items-center rounded-full bg-brand-600 text-white shadow-glow transition hover:bg-brand-700 active:scale-95"
          aria-label={`Like ${firstName}`}
          title="Send a like"
        >
          <FiHeart className="h-7 w-7 fill-current" />
        </button>
      </div>

      <Modal
        open={likeOpen}
        onClose={() => {
          if (!sending) setLikeOpen(false);
        }}
        title={`Send a like to ${firstName}`}
        description="Add a short note so they know what caught your eye."
      >
        <form onSubmit={sendLike} className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-mist p-3">
            <Avatar src={profile.profileImage} name={profile.name} size="sm" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-navy-800">
                {profile.name}
                {profile.age ? `, ${profile.age}` : ''}
              </p>
              <p className="truncate text-xs text-navy-500">{profile.location?.city || 'Companionly'}</p>
            </div>
          </div>

          <div>
            <p className="label">Quick notes</p>
            <div className="flex flex-wrap gap-2">
              {NOTE_IDEAS.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setLikeMessage(idea)}
                  className="rounded-full border border-navy-800/10 bg-white px-3.5 py-2 text-xs font-medium text-navy-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                >
                  {idea}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="like-note" className="label">
              Your note (optional)
            </label>
            <textarea
              id="like-note"
              rows={4}
              maxLength={500}
              value={likeMessage}
              onChange={(e) => setLikeMessage(e.target.value)}
              placeholder={`Hi ${firstName}, want to grab coffee this weekend?`}
              className="input"
            />
            <p className="mt-1 text-right text-[11px] text-navy-500">{likeMessage.length}/500</p>
          </div>

          {likeError ? (
            <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
              {likeError}
            </p>
          ) : null}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setLikeOpen(false)} disabled={sending} className="btn-ghost w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" disabled={sending} className="btn-primary w-full sm:w-auto">
              <FiSend className="h-4 w-4" /> {sending ? 'Sending...' : 'Send like'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
