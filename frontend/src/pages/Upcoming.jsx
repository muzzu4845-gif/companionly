import { useEffect, useState } from 'react';
import { FiCheckCircle, FiClock, FiMapPin } from 'react-icons/fi';
import Avatar from '../components/Avatar.jsx';
import { StatusBadge } from '../components/Badges.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import { bookingApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ACTIVITY_ICONS, formatDate, formatTime } from '../utils/constants.js';
import { useDocumentTitle } from '../hooks/index.js';

export default function Upcoming() {
  useDocumentTitle('Upcoming meetups');
  const toast = useToast();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const load = () => {
    setLoading(true);
    bookingApi
      .upcoming()
      .then(({ data }) => setBookings(data.data))
      .catch((err) => toast.error(errorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const complete = async (booking) => {
    if (!window.confirm('Mark this meetup as completed?')) return;
    setBusyId(booking.id);
    try {
      const { data } = await bookingApi.complete(booking.id);
      toast.success('Meetup marked as completed.');
      setBookings((list) => list.filter((b) => b.id !== booking.id));
      return data;
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-800">Upcoming meetups</h1>
        <p className="mt-1 text-sm text-navy-500">Confirmed plans only. Meet in public and arrive on time.</p>
      </div>

      {loading ? (
        <ListSkeleton rows={2} />
      ) : bookings.length ? (
        <div className="grid gap-4 sm:grid-cols-2">
          {bookings.map((b) => (
            <article key={b.id} className="card overflow-hidden">
              <div className="flex items-center gap-3 border-b border-navy-800/5 p-4">
                <Avatar src={b.user?.profileImage} name={b.user?.name} size="sm" online={b.user?.isOnline} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-navy-800">{b.user?.name}</p>
                  <p className="text-xs text-navy-500">{formatDate(`${b.date}T00:00:00`)}</p>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <div className="space-y-2 p-4 text-sm text-navy-600">
                <p className="flex items-center gap-2">
                  <FiClock className="h-4 w-4 text-brand-500" /> {formatTime(b.time)}
                </p>
                <p className="flex items-center gap-2">
                  <FiMapPin className="h-4 w-4 text-brand-500" /> {b.location}
                </p>
                <p className="text-xs text-navy-500">
                  {ACTIVITY_ICONS[b.activity] || '✨'} {b.activity}
                </p>
                {b.message && <p className="rounded-xl bg-mist px-3 py-2 text-xs italic text-navy-500">“{b.message}”</p>}
              </div>
              <div className="flex gap-2 border-t border-navy-800/5 p-4">
                <button
                  type="button"
                  onClick={() => complete(b)}
                  disabled={busyId === b.id}
                  className="btn-primary btn-sm flex-1"
                >
                  <FiCheckCircle className="h-4 w-4" /> {busyId === b.id ? 'Saving…' : 'Mark completed'}
                </button>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FiClock}
          title="No upcoming meetups"
          description="Accepted requests with a future date will appear here so you always know what is next."
        />
      )}
    </div>
  );
}
