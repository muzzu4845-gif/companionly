import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCalendar, FiRefreshCw } from 'react-icons/fi';
import BookingCard from '../components/BookingCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import { bookingApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { useDocumentTitle } from '../hooks/index.js';

const TABS = [
  { key: '', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'rejected', label: 'Declined' },
];

export default function MyBookings() {
  useDocumentTitle('My bookings');
  const toast = useToast();
  const [tab, setTab] = useState('');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const requestRef = useRef(0);

  const load = (status = tab) => {
    const req = ++requestRef.current;
    setLoading(true);
    bookingApi
      .my(status ? { status } : undefined)
      .then(({ data }) => {
        if (req === requestRef.current) setBookings(data.data);
      })
      .catch((err) => {
        if (req === requestRef.current) toast.error(errorMessage(err));
      })
      .finally(() => {
        if (req === requestRef.current) setLoading(false);
      });
  };

  useEffect(() => {
    load(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const cancel = async (booking) => {
    if (!window.confirm('Cancel this meetup request?')) return;
    setBusyId(booking.id);
    try {
      const { data } = await bookingApi.cancel(booking.id, 'Cancelled by member');
      toast.success(data.message);
      setBookings((list) => {
        if (tab && data.data.status !== tab) return list.filter((b) => b.id !== booking.id);
        return list.map((b) => (b.id === booking.id ? data.data : b));
      });
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-navy-800">My bookings</h1>
          <p className="mt-1 text-sm text-navy-500">Every request you have sent, with live status updates.</p>
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={() => load()} className="btn-outline btn-sm">
            <FiRefreshCw className="h-4 w-4" /> Refresh
          </button>
          <Link to="/explore" className="btn-primary btn-sm">
            New request
          </Link>
        </div>
      </div>

      <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key)}
            className={`whitespace-nowrap rounded-full px-4 py-2 text-xs font-semibold transition ${
              tab === t.key ? 'bg-navy-800 text-white' : 'bg-white text-navy-600 hover:bg-brand-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <ListSkeleton rows={3} />
      ) : bookings.length ? (
        <div className="space-y-3">
          {bookings.map((b) => (
            <BookingCard key={b.id} booking={b} onCancel={cancel} busy={busyId === b.id} />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FiCalendar}
          title="Nothing here yet"
          description="When you send a meetup request it will appear here so you can track the response."
          action={
            <Link to="/explore" className="btn-primary btn-sm">
              Explore companions
            </Link>
          }
        />
      )}
    </div>
  );
}
