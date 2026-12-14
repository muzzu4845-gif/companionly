import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiArrowRight,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiHeart,
  FiMessageCircle,
  FiShield,
  FiUsers,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import StatCard from '../components/StatCard.jsx';
import BookingCard from '../components/BookingCard.jsx';
import ProfileCard from '../components/ProfileCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { CardsSkeleton, ListSkeleton } from '../components/Skeleton.jsx';
import { bookingApi, connectionApi, profileApi } from '../services/endpoints.js';
import { useFavorites } from '../hooks/useFavorites.js';
import { useDocumentTitle } from '../hooks/index.js';

export default function Dashboard() {
  useDocumentTitle('Dashboard');
  const { user, isCompanion } = useAuth();
  const { unread } = useSocket();
  const { ids, toggle } = useFavorites();

  const [bookings, setBookings] = useState([]);
  const [favorites, setFavorites] = useState([]);
  const [connections, setConnections] = useState([]);
  const [suggested, setSuggested] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    setLoading(true);

    const requests = isCompanion
      ? [
          bookingApi.received(),
          connectionApi.received(),
          Promise.resolve({ data: { data: [] } }),
        ]
      : [bookingApi.my(), Promise.resolve({ data: { data: [] } }), profileApi.list({ limit: 3, sort: 'newest' })];

    Promise.allSettled(requests).then((results) => {
      if (!alive) return;
      const pick = (r) => (r.status === 'fulfilled' ? r.value?.data?.data || [] : []);
      setBookings(pick(results[0]));
      if (isCompanion) setConnections(pick(results[1]));
      else setSuggested(pick(results[2]));

      if (!isCompanion) {
        profileApi
          .favorites()
          .then(({ data }) => alive && setFavorites(data.data))
          .catch(() => {});
      }
      setLoading(false);
    });

    return () => {
      alive = false;
    };
  }, [isCompanion]);

  const pending = bookings.filter((b) => b.status === 'pending');
  const accepted = bookings.filter((b) => b.status === 'accepted');
  const completed = bookings.filter((b) => b.status === 'completed');
  const pendingConnections = connections.filter((c) => c.status === 'pending');

  const completion = [
    { label: 'Profile photo', done: Boolean(user.profileImage) },
    { label: 'Bio written', done: (user.bio || '').length > 40 },
    { label: 'At least 3 interests', done: (user.interests || []).length >= 3 },
    { label: 'Availability set', done: (user.availability || []).length > 0 },
    { label: 'Email verified', done: user.emailVerified },
    { label: 'Profile verified', done: user.isVerified },
  ];
  const completionPct = Math.round((completion.filter((c) => c.done).length / completion.length) * 100);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-navy-500">Dashboard</p>
          <h1 className="mt-1 font-display text-2xl font-extrabold text-navy-800 sm:text-3xl">
            Hello, {user.name.split(' ')[0]} 👋
          </h1>
          <p className="mt-1 text-sm text-navy-500">
            {isCompanion
              ? 'Here is what is happening with your profile and requests.'
              : 'Your requests, chats and saved companions in one place.'}
          </p>
        </div>
        <Link to={isCompanion ? '/dashboard/profile' : '/explore'} className="btn-primary btn-sm">
          {isCompanion ? 'Edit my profile' : 'Explore companions'} <FiArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {isCompanion ? (
          <>
            <StatCard icon={FiClock} label="Pending requests" value={pending.length} tone="amber" hint="Awaiting your reply" />
            <StatCard icon={FiCheckCircle} label="Upcoming meetups" value={accepted.length} tone="green" hint="Accepted plans" />
            <StatCard icon={FiUsers} label="New connections" value={pendingConnections.length} tone="brand" hint="Chat requests" />
            <StatCard icon={FiMessageCircle} label="Unread messages" value={unread} tone="pink" hint="Open your inbox" />
          </>
        ) : (
          <>
            <StatCard icon={FiClock} label="Pending requests" value={pending.length} tone="amber" hint="Waiting for a reply" />
            <StatCard icon={FiCheckCircle} label="Accepted meetups" value={accepted.length} tone="green" hint="Confirmed plans" />
            <StatCard icon={FiHeart} label="Saved companions" value={favorites.length} tone="pink" hint="Your favourites" />
            <StatCard icon={FiMessageCircle} label="Unread messages" value={unread} tone="brand" hint="Open your inbox" />
          </>
        )}
      </div>

      {isCompanion && (
        <div className="card p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-navy-800">Profile strength</h2>
              <p className="mt-1 text-sm text-navy-500">
                Complete profiles get more requests and appear higher in search.
              </p>
            </div>
            <span className="font-display text-2xl font-extrabold text-brand-600">{completionPct}%</span>
          </div>
          <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-navy-800/5">
            <div
              className="h-full rounded-full bg-brand-gradient transition-all duration-700"
              style={{ width: `${completionPct}%` }}
            />
          </div>
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            {completion.map((c) => (
              <p key={c.label} className={`flex items-center gap-2 text-sm ${c.done ? 'text-emerald-700' : 'text-navy-500'}`}>
                <FiCheckCircle className={`h-4 w-4 ${c.done ? 'text-emerald-500' : 'text-navy-300'}`} /> {c.label}
              </p>
            ))}
          </div>
          <Link to="/dashboard/profile" className="btn-outline btn-sm mt-5">
            Improve my profile
          </Link>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-navy-800">
              {isCompanion ? 'Latest requests' : 'Your recent requests'}
            </h2>
            <Link to={isCompanion ? '/dashboard/received' : '/dashboard/bookings'} className="text-xs font-semibold text-brand-600 hover:underline">
              View all
            </Link>
          </div>

          {loading ? (
            <ListSkeleton rows={2} />
          ) : bookings.length ? (
            bookings.slice(0, 3).map((b) => <BookingCard key={b.id} booking={b} />)
          ) : (
            <EmptyState
              icon={FiCalendar}
              title={isCompanion ? 'No requests yet' : 'No requests yet'}
              description={
                isCompanion
                  ? 'When members send you meetup requests they will appear here for you to accept or decline.'
                  : 'Find a companion you like and send your first meetup request.'
              }
              action={
                !isCompanion && (
                  <Link to="/explore" className="btn-primary btn-sm">
                    Explore companions
                  </Link>
                )
              }
            />
          )}
        </div>

        <div className="space-y-4">
          {isCompanion ? (
            <>
              <div className="card p-5">
                <h2 className="font-display text-base font-bold text-navy-800">Quick settings</h2>
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between rounded-2xl bg-mist px-3.5 py-2.5">
                    <span className="text-sm text-navy-600">Profile visible</span>
                    <span className={`text-xs font-bold ${user.profileVisible ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {user.profileVisible ? 'Visible' : 'Hidden'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-2xl bg-mist px-3.5 py-2.5">
                    <span className="text-sm text-navy-600">Accepting requests</span>
                    <span className={`text-xs font-bold ${user.acceptingBookings ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {user.acceptingBookings ? 'Open' : 'Paused'}
                    </span>
                  </div>
                  <Link to="/dashboard/settings" className="btn-outline btn-sm mt-2 w-full">
                    Manage privacy
                  </Link>
                </div>
              </div>

              <div className="rounded-3xl bg-navy-gradient p-5 text-white">
                <FiShield className="h-5 w-5 text-accent-400" />
                <p className="mt-2 text-sm font-bold">Verification boosts trust</p>
                <p className="mt-1 text-xs leading-relaxed text-white/60">
                  Verified companions appear with a badge and rank higher in search results.
                </p>
                <Link to="/dashboard/settings" className="mt-3 inline-block text-xs font-semibold text-white/90 underline-offset-4 hover:underline">
                  Check verification status →
                </Link>
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-bold text-navy-800">Suggested for you</h2>
                <Link to="/explore" className="text-xs font-semibold text-brand-600 hover:underline">
                  See more
                </Link>
              </div>
              {loading ? (
                <CardsSkeleton count={2} />
              ) : suggested.length ? (
                <div className="space-y-4">
                  {suggested.slice(0, 2).map((p, i) => (
                    <ProfileCard key={p.id} profile={p} index={i} favorited={ids.has(p.id)} onFavorite={toggle} />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={FiUsers}
                  title="No suggestions yet"
                  description="Check back soon — new companions join every week."
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
