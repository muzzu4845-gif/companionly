import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  FiAlertCircle,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiHeart,
  FiMapPin,
  FiMessageCircle,
  FiSend,
  FiShield,
  FiSlash,
  FiXCircle,
} from 'react-icons/fi';
import Avatar from '../components/Avatar.jsx';
import Modal from '../components/Modal.jsx';
import BookingModal from '../components/BookingModal.jsx';
import ReportModal from '../components/ReportModal.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ProfileCardSkeleton, SkeletonLine } from '../components/Skeleton.jsx';
import { VerifiedBadge } from '../components/Badges.jsx';
import JsonLd from '../components/JsonLd.jsx';
import { profileApi, connectionApi } from '../services/endpoints.js';
import { errorMessage, imageUrl } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { useDocumentTitle } from '../hooks/index.js';

export default function ProfileDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookingOpen, setBookingOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [connectOpen, setConnectOpen] = useState(false);
  const [connectMessage, setConnectMessage] = useState('');
  const [favorited, setFavorited] = useState(false);
  const [busy, setBusy] = useState(false);

  const city = profile?.location?.city;
  const pageTitle = profile
    ? `${profile.name}${city ? ` - Companion in ${city}` : ' - Companion'}`
    : 'Companion profile';
  const pageDescription = profile
    ? `${profile.name}${city ? ` is a companion in ${city}` : ' is a companion'} on Companionly. ${
        profile.bio || 'View interests, availability and send a consent-based meetup request.'
      }`.slice(0, 160)
    : 'View a verified companion profile on Companionly, an 18+ social companionship platform.';

  useDocumentTitle(pageTitle, { description: pageDescription });

  const siteUrl = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, '');
  const profileJsonLd = useMemo(() => {
    if (!profile) return null;
    // Resolve via imageUrl so split deployments point at the API/asset origin.
    const resolvedImage = imageUrl(profile.profileImage || '');
    const absoluteImage = /^https?:\/\//i.test(resolvedImage)
      ? resolvedImage
      : `${siteUrl}${resolvedImage}`;
    return {
      '@context': 'https://schema.org',
      '@type': 'ProfilePage',
      url: `${siteUrl}/profiles/${profile.id}`,
      mainEntity: {
        '@type': 'Person',
        name: profile.name,
        description: profile.bio || undefined,
        image: profile.profileImage ? absoluteImage : undefined,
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
    };
  }, [profile, siteUrl, city]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError('');
    profileApi
      .get(id)
      .then(({ data }) => {
        if (!alive) return;
        setProfile(data.data);
        setFavorited(Boolean(data.data.isFavorite));
      })
      .catch((err) => alive && setError(errorMessage(err, 'This profile could not be found.')))
      .finally(() => alive && setLoading(false));

    return () => {
      alive = false;
    };
  }, [id, user]);

  const requireLogin = () => {
    if (user) return false;
    toast.info('Log in to continue.');
    navigate('/login', { state: { from: `/profiles/${id}` } });
    return true;
  };

  const onFavorite = async () => {
    if (requireLogin()) return;
    try {
      const { data } = await profileApi.favorite(id);
      setFavorited(data.favorited);
      toast.success(data.message);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not update favorites.'));
    }
  };

  const onConnect = async (e) => {
    e.preventDefault();
    if (requireLogin()) return;
    setBusy(true);
    try {
      const { data } = await connectionApi.request({ companionId: profile.id, message: connectMessage });
      setProfile((p) => ({ ...p, connectionStatus: data.data.status }));
      setConnectOpen(false);
      setConnectMessage('');
      toast.success(data.message);
    } catch (err) {
      toast.error(errorMessage(err, 'Could not send connection request.'));
    } finally {
      setBusy(false);
    }
  };

  const onBlock = async () => {
    if (!window.confirm(`Block ${profile.name}? They will not be able to contact you.`)) return;
    try {
      await profileApi.block(profile.id);
      toast.success('User blocked.');
      navigate('/explore');
    } catch (err) {
      toast.error(errorMessage(err, 'Could not block this user.'));
    }
  };

  if (loading) {
    return (
      <div className="container-page py-8 sm:py-10">
        <div className="grid gap-8 lg:grid-cols-[360px_1fr]">
          <div className="card overflow-hidden">
            <div className="skeleton aspect-[4/5] w-full rounded-none" />
            <div className="space-y-3 p-6">
              <SkeletonLine className="h-6 w-2/3" />
              <SkeletonLine className="h-4 w-1/3" />
              <SkeletonLine className="h-10 w-full" />
            </div>
          </div>
          <ProfileCardSkeleton />
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="container-page py-12 sm:py-16">
        <EmptyState
          icon={FiAlertCircle}
          title="Profile unavailable"
          description={error || 'This profile may be hidden or no longer active.'}
          action={
            <Link to="/explore" className="btn-primary btn-sm">
              Back to explore
            </Link>
          }
        />
      </div>
    );
  }

  const isOwner = user && String(user.id) === String(profile.id);
  const canInteract = user && !isOwner && user.role !== 'admin';
  const verified = profile.isVerified || profile.verificationStatus === 'verified';
  const gallery = [profile.profileImage, ...(profile.photos || [])].filter(Boolean);

  return (
    <div className="container-page py-8 sm:py-10 lg:py-14">
      {profileJsonLd && <JsonLd id={`profile-${profile.id}`} data={profileJsonLd} />}
      <div className="grid gap-6 lg:grid-cols-[360px_minmax(0,1fr)] lg:items-start lg:gap-8">
        <div className="min-w-0 space-y-4 lg:sticky lg:top-28">
          <div className="card overflow-hidden">
            <div className="relative aspect-[4/4.8] bg-brand-100 sm:aspect-[4/5]">
              {profile.profileImage ? (
                <img
                  src={imageUrl(profile.profileImage)}
                  alt={profile.name}
                  className="h-full w-full object-cover"
                  loading="eager"
                  decoding="async"
                />
              ) : (
                <div className="grid h-full place-items-center bg-brand-gradient font-display text-5xl font-extrabold text-white">
                  {profile.name.slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-navy-900/80 to-transparent" />
              <div className="absolute left-4 top-4">
                <VerifiedBadge verified={verified} status={profile.verificationStatus} />
              </div>
              {profile.isOnline && (
                <span className="absolute right-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1.5 text-xs font-semibold text-emerald-700 shadow-soft">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" /> Online
                </span>
              )}
            </div>

            <div className="p-5 sm:p-6">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="font-display text-2xl font-extrabold text-navy-800 sm:text-3xl">
                    {profile.name}
                    {profile.age ? <span className="text-navy-500">, {profile.age}</span> : null}
                  </h1>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-navy-500">
                    <FiMapPin className="h-4 w-4 shrink-0" />
                    <span className="truncate">
                      {profile.location?.city || 'City not shared'}
                      {profile.location?.country ? `, ${profile.location.country}` : ''}
                    </span>
                  </p>
                </div>
                {canInteract && (
                  <button
                    type="button"
                    onClick={onFavorite}
                    className={`grid h-11 w-11 shrink-0 place-items-center rounded-full border transition ${
                      favorited
                        ? 'border-accent-300 bg-accent-500/10 text-accent-600'
                        : 'border-navy-800/10 text-navy-500 hover:border-accent-300 hover:text-accent-500'
                    }`}
                    aria-label={favorited ? 'Remove from favorites' : 'Add to favorites'}
                    aria-pressed={favorited}
                  >
                    <FiHeart className={`h-5 w-5 ${favorited ? 'fill-current' : ''}`} />
                  </button>
                )}
              </div>

              {!isOwner && (
                <div className="mt-6 grid gap-2">
                  <button
                    type="button"
                    onClick={() => (requireLogin() ? null : setBookingOpen(true))}
                    disabled={!profile.acceptingBookings}
                    className="btn-primary w-full justify-center"
                  >
                    <FiCalendar className="h-4 w-4" />
                    {profile.acceptingBookings ? 'Request a meetup' : 'Not accepting requests'}
                  </button>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => (requireLogin() ? null : setConnectOpen(true))}
                      disabled={profile.connectionStatus === 'pending' || profile.connectionStatus === 'accepted'}
                      className="btn-outline w-full justify-center"
                    >
                      <FiSend className="h-4 w-4" />
                      {profile.connectionStatus === 'accepted'
                        ? 'Connected'
                        : profile.connectionStatus === 'pending'
                          ? 'Pending'
                          : 'Connect'}
                    </button>
                    <Link
                      to={user ? `/dashboard/messages?with=${profile.id}` : '/login'}
                      state={user ? undefined : { from: `/profiles/${id}` }}
                      className="btn-secondary w-full justify-center"
                    >
                      <FiMessageCircle className="h-4 w-4" /> Message
                    </Link>
                  </div>
                  <p className="mt-1 text-center text-[11px] leading-relaxed text-navy-400">
                    Social meetups only · always public · consent required.
                  </p>
                </div>
              )}

              {isOwner && (
                <Link to="/dashboard/profile" className="btn-primary mt-6 w-full justify-center">
                  Edit your profile
                </Link>
              )}
            </div>
          </div>

          {canInteract && (
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={() => setReportOpen(true)} className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50">
                <FiAlertCircle className="h-4 w-4" /> Report
              </button>
              <button type="button" onClick={onBlock} className="btn-ghost btn-sm text-navy-500">
                <FiSlash className="h-4 w-4" /> Block
              </button>
            </div>
          )}
        </div>

        <div className="min-w-0 space-y-5 sm:space-y-6">
          <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-navy-800">About {profile.name.split(' ')[0]}</h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-7 text-navy-600">
              {profile.bio || 'This member has not added a bio yet.'}
            </p>
          </motion.section>

          <section className="card p-5 sm:p-6">
            <h2 className="font-display text-lg font-bold text-navy-800">Interests & languages</h2>
            <div className="mt-4 space-y-4">
              <div>
                <p className="label">Interests</p>
                <div className="flex flex-wrap gap-2">
                  {(profile.interests?.length ? profile.interests : ['No interests added']).map((i) => (
                    <span key={i} className="chip">
                      {i}
                    </span>
                  ))}
                </div>
              </div>
              <div>
                <p className="label">Languages</p>
                <div className="flex flex-wrap gap-2">
                  {(profile.languages?.length ? profile.languages : ['Not specified']).map((l) => (
                    <span key={l} className="chip-neutral">
                      {l}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <FiClock className="h-5 w-5 text-brand-500" />
              <h2 className="font-display text-lg font-bold text-navy-800">Availability</h2>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'].map((day) => {
                const active = (profile.availability || []).includes(day);
                return (
                  <span
                    key={day}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                      active ? 'bg-brand-500 text-white' : 'bg-mist text-navy-400'
                    }`}
                  >
                    {day.slice(0, 3)}
                  </span>
                );
              })}
            </div>
            {profile.availabilityNote && <p className="mt-3 text-sm text-navy-500">{profile.availabilityNote}</p>}
          </section>

          {gallery.length > 1 && (
            <section className="card p-5 sm:p-6">
              <h2 className="font-display text-lg font-bold text-navy-800">Photos</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {gallery.slice(0, 6).map((src, i) => (
                  <img
                    key={`${src}-${i}`}
                    src={imageUrl(src)}
                    alt={`${profile.name} photo ${i + 1}`}
                    className="aspect-square w-full rounded-2xl bg-mist object-cover"
                    loading="lazy"
                    decoding="async"
                  />
                ))}
              </div>
            </section>
          )}

          <section className="rounded-3xl border border-emerald-100 bg-emerald-50/70 p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-emerald-100 text-emerald-700">
                <FiShield className="h-5 w-5" />
              </div>
              <div>
                <h2 className="font-display text-base font-bold text-navy-800">Meet safely</h2>
                <ul className="mt-2 space-y-1.5 text-sm text-navy-600">
                  {[
                    'Meet in a public place for the first time.',
                    'Keep conversations respectful and consensual.',
                    'Never send money or share financial details.',
                    'Use Report or Block if anything feels off.',
                  ].map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
      </div>

      <BookingModal
        open={bookingOpen}
        onClose={() => setBookingOpen(false)}
        companion={profile}
        onSuccess={() => {
          setBookingOpen(false);
          toast.success('Meetup request sent.');
          navigate('/dashboard/bookings');
        }}
      />

      <Modal open={connectOpen} onClose={() => setConnectOpen(false)} title={`Connect with ${profile.name.split(' ')[0]}`}>
        <form onSubmit={onConnect} className="space-y-4">
          <p className="text-sm text-navy-500">
            Send a friendly note. Once accepted, you can chat and plan a public meetup.
          </p>
          <div>
            <label className="label" htmlFor="connect-message">
              Message (optional)
            </label>
            <textarea
              id="connect-message"
              rows={4}
              maxLength={400}
              value={connectMessage}
              onChange={(e) => setConnectMessage(e.target.value)}
              placeholder="Hi! I saw we both like coffee and art — would love to connect."
              className="input"
            />
          </div>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={() => setConnectOpen(false)} className="btn-ghost w-full sm:w-auto">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-primary w-full sm:w-auto">
              {busy ? 'Sending...' : 'Send request'}
            </button>
          </div>
        </form>
      </Modal>

      <ReportModal open={reportOpen} onClose={() => setReportOpen(false)} userId={profile.id} name={profile.name} />
    </div>
  );
}
