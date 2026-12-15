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
    ? `${profile.name}${city ? ` — Companion in ${city}` : ' — Companion'}`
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
      toast.error(errorMessage(err));
    }
  };

  const onBlock = async () => {
    if (requireLogin()) return;
    if (!window.confirm('Block this member? They will not be able to contact you.')) return;
    try {
      const { data } = await profileApi.block(id);
      toast.success(data.message);
      if (data.blocked) navigate('/explore');
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const sendConnection = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await connectionApi.send(id, connectMessage);
      toast.success(data.message);
      setProfile((p) => ({ ...p, connectionStatus: 'pending' }));
      setConnectOpen(false);
      setConnectMessage('');
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="container-page py-10">
        <JsonLd id="profile" data={null} />
        <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
          <div className="skeleton aspect-[4/5] w-full rounded-4xl" />
          <div className="space-y-4">
            <SkeletonLine className="h-10 w-2/3" />
            <SkeletonLine className="h-4 w-1/2" />
            <SkeletonLine className="h-24 w-full" />
            <SkeletonLine className="h-12 w-40 rounded-full" />
            <ProfileCardSkeleton />
          </div>
        </div>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="container-page py-20">
        <JsonLd id="profile" data={null} />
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

  const isCompanion = profile.role === 'companion';
  const connected = profile.connectionStatus === 'accepted';

  return (
    <div className="container-page py-8 lg:py-12">
      {profileJsonLd && <JsonLd id="profile" data={profileJsonLd} />}
      <nav className="mb-5 text-xs text-navy-500">
        <Link to="/explore" className="hover:text-brand-600">
          Explore
        </Link>
        <span className="mx-2">/</span>
        <span className="font-medium text-navy-700">{profile.name}</span>
      </nav>

      <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
        {/* Photo card */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="card overflow-hidden"
          >
            <div className="relative aspect-[4/5] bg-brand-100">
              {profile.profileImage ? (
                <img src={imageUrl(profile.profileImage)} alt={profile.name} className="h-full w-full object-cover" />
              ) : (
                <div className="grid h-full place-items-center bg-brand-gradient font-display text-6xl font-bold text-white">
                  {profile.name.slice(0, 2)}
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-navy-900/80 to-transparent" />
              <div className="absolute left-4 top-4 flex flex-col gap-2">
                <VerifiedBadge verified={profile.isVerified} status={profile.verificationStatus} />
                {profile.isOnline && (
                  <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> Online now
                  </span>
                )}
              </div>
              <div className="absolute inset-x-0 bottom-0 p-5">
                <h1 className="font-display text-2xl font-extrabold text-white">
                  {profile.name}
                  {profile.age ? <span className="font-medium text-white/80">, {profile.age}</span> : null}
                </h1>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-white/85">
                  <FiMapPin className="h-4 w-4" /> {profile.location?.city || 'City not set'}
                  {profile.location?.country ? `, ${profile.location.country}` : ''}
                </p>
              </div>
            </div>

            <div className="space-y-2 p-5">
              {profile.isOwner && (
                <Link to="/dashboard/profile" className="btn-primary w-full">
                  <FiShield className="h-4 w-4" /> Edit my profile
                </Link>
              )}

              {!profile.isOwner && isCompanion && (
                <>
                  <button
                    type="button"
                    onClick={() => (requireLogin() ? null : setBookingOpen(true))}
                    disabled={!profile.acceptingBookings}
                    className="btn-primary w-full"
                  >
                    <FiSend className="h-4 w-4" />
                    {profile.acceptingBookings ? 'Send meetup request' : 'Not accepting requests'}
                  </button>

                  {connected ? (
                    <Link to={`/dashboard/messages/${profile.id}`} className="btn-secondary w-full">
                      <FiMessageCircle className="h-4 w-4" /> Message
                    </Link>
                  ) : (
                    <button
                      type="button"
                      onClick={() => (requireLogin() ? null : setConnectOpen(true))}
                      disabled={profile.connectionStatus === 'pending'}
                      className="btn-outline w-full"
                    >
                      <FiCheckCircle className="h-4 w-4" />
                      {profile.connectionStatus === 'pending' ? 'Connection pending' : 'Send connection request'}
                    </button>
                  )}
                </>
              )}

              {!profile.isOwner && (
                <>
                  <div className="flex gap-2">
                    <button type="button" onClick={onFavorite} className={`btn-outline flex-1 ${favorited ? 'border-accent-300 text-accent-600' : ''}`}>
                      <FiHeart className={`h-4 w-4 ${favorited ? 'fill-accent-500 text-accent-500' : ''}`} />
                      {favorited ? 'Saved' : 'Save'}
                    </button>
                    <button type="button" onClick={onBlock} className="btn-outline flex-1">
                      <FiSlash className="h-4 w-4" /> Block
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => (requireLogin() ? null : setReportOpen(true))}
                    className="btn-ghost w-full text-xs text-rose-600 hover:bg-rose-50"
                  >
                    <FiAlertCircle className="h-4 w-4" /> Report this profile
                  </button>
                </>
              )}
            </div>
          </motion.div>

          <div className="mt-4 rounded-3xl bg-navy-gradient p-5 text-white">
            <FiShield className="h-5 w-5 text-accent-400" />
            <p className="mt-2 text-sm font-bold">Meet in public</p>
            <p className="mt-1 text-xs leading-relaxed text-white/60">
              Companionly is for non-sexual social meetups in public places. Never send money or share your home
              address. Report anything that feels wrong.
            </p>
          </div>
        </div>

        {/* Details */}
        <div className="space-y-6">
          <div className="card p-6">
            <h2 className="font-display text-xl font-bold text-navy-800">
              About {profile.name.split(' ')[0]}
            </h2>
            <p className="mt-3 whitespace-pre-line text-sm leading-relaxed text-navy-600">
              {profile.bio || 'This member has not written a bio yet.'}
            </p>

            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              <div className="rounded-2xl bg-mist p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Languages</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(profile.languages || []).length ? (
                    profile.languages.map((l) => (
                      <span key={l} className="chip">
                        {l}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-navy-400">Not specified</span>
                  )}
                </div>
              </div>
              <div className="rounded-2xl bg-mist p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Hobbies</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(profile.hobbies || []).length ? (
                    profile.hobbies.map((h) => (
                      <span key={h} className="chip-neutral">
                        {h}
                      </span>
                    ))
                  ) : (
                    <span className="text-sm text-navy-400">Not specified</span>
                  )}
                </div>
              </div>
            </div>

            {isCompanion && (
              <>
                <div className="mt-6">
                  <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Interests</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {(profile.interests || []).map((i) => (
                      <span key={i} className="rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700">
                        {i}
                      </span>
                    ))}
                    {!profile.interests?.length && <span className="text-sm text-navy-400">No interests listed yet</span>}
                  </div>
                </div>

                <div className="mt-6 rounded-2xl border border-navy-800/10 p-4">
                  <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-navy-500">
                    <FiCalendar className="h-4 w-4" /> Typical availability
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {(profile.availability || []).length ? (
                      profile.availability.map((d) => (
                        <span key={d} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                          {d}
                        </span>
                      ))
                    ) : (
                      <span className="text-sm text-navy-400">Flexible — ask about dates</span>
                    )}
                  </div>
                  {profile.availabilityNote && (
                    <p className="mt-3 text-xs leading-relaxed text-navy-500">{profile.availabilityNote}</p>
                  )}
                </div>
              </>
            )}
          </div>

          {isCompanion && profile.photos?.length > 0 && (
            <div className="card p-6">
              <h2 className="font-display text-lg font-bold text-navy-800">Photos</h2>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {profile.photos.map((p, i) => (
                  <img
                    key={`${p}-${i}`}
                    src={imageUrl(p)}
                    alt={`${profile.name} photo ${i + 1}`}
                    className="aspect-square w-full rounded-2xl object-cover"
                    loading="lazy"
                  />
                ))}
              </div>
            </div>
          )}

          <div className="card p-6">
            <h2 className="font-display text-lg font-bold text-navy-800">House rules & expectations</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {[
                'Social companionship only — never sexual services.',
                'Meet in public places such as cafés, restaurants or malls.',
                'Be punctual and respectful of agreed plans.',
                'No pressure, no unsolicited personal questions.',
                'Payment never happens through Companionly.',
                'Either person can cancel or block at any time.',
              ].map((rule) => (
                <li key={rule} className="flex items-start gap-2 text-sm text-navy-600">
                  <FiCheckCircle className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" /> {rule}
                </li>
              ))}
            </ul>
            <div className="mt-4 flex items-start gap-2 rounded-2xl bg-amber-50 p-3 text-xs leading-relaxed text-amber-800">
              <FiXCircle className="mt-0.5 h-4 w-4 shrink-0" />
              Requests for sexual services are a permanent-ban offence. Report it immediately.
            </div>
          </div>
        </div>
      </div>

      <BookingModal profile={profile} open={bookingOpen} onClose={() => setBookingOpen(false)} />
      <ReportModal profile={profile} open={reportOpen} onClose={() => setReportOpen(false)} />

      <Modal
        open={connectOpen}
        onClose={() => setConnectOpen(false)}
        title="Send a connection request"
        description={`Say hello to ${profile.name.split(' ')[0]}. A short, respectful note works best.`}
      >
        <form onSubmit={sendConnection} className="space-y-4">
          <div className="flex items-center gap-3 rounded-2xl bg-mist p-3">
            <Avatar src={profile.profileImage} name={profile.name} size="sm" />
            <div>
              <p className="text-sm font-bold text-navy-800">{profile.name}</p>
              <p className="text-xs text-navy-500">Connections unlock messaging</p>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="connect-message">
              Your message
            </label>
            <textarea
              id="connect-message"
              rows={4}
              maxLength={500}
              value={connectMessage}
              onChange={(e) => setConnectMessage(e.target.value)}
              placeholder={`Hi ${profile.name.split(' ')[0]}, I would love to connect and maybe grab a coffee sometime.`}
              className="input resize-y"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setConnectOpen(false)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" disabled={busy} className="btn-primary">
              {busy ? 'Sending…' : 'Send request'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
