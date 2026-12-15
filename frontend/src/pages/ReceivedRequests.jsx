import { useEffect, useRef, useState } from 'react';
import { FiCheck, FiClock, FiRefreshCw, FiX } from 'react-icons/fi';
import BookingCard from '../components/BookingCard.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Modal from '../components/Modal.jsx';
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
  { key: 'rejected', label: 'Declined' },
  { key: 'cancelled', label: 'Cancelled' },
];

export default function ReceivedRequests() {
  useDocumentTitle('Booking requests');
  const toast = useToast();
  const [tab, setTab] = useState('pending');
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [dialog, setDialog] = useState(null); // { booking, action }
  const [note, setNote] = useState('');
  const requestRef = useRef(0);

  const load = (status = tab) => {
    const req = ++requestRef.current;
    setLoading(true);
    bookingApi
      .received(status ? { status } : undefined)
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

  const applyUpdated = (updated) => {
    setBookings((list) => {
      // Drop the row when it no longer belongs to the active tab.
      if (tab && updated.status !== tab) return list.filter((b) => b.id !== updated.id);
      return list.map((b) => (b.id === updated.id ? updated : b));
    });
  };

  useEffect(() => {
    load(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const openDialog = (booking, action) => {
    setNote('');
    setDialog({ booking, action });
  };

  const confirm = async () => {
    if (!dialog) return;
    const { booking, action } = dialog;
    setBusyId(booking.id);
    try {
      const call = action === 'accept' ? bookingApi.accept : bookingApi.reject;
      const { data } = await call(booking.id, note);
      toast.success(data.message);
      applyUpdated(data.data);
      setDialog(null);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const complete = async (booking) => {
    setBusyId(booking.id);
    try {
      const { data } = await bookingApi.complete(booking.id);
      toast.success('Marked as completed. Thanks for meeting safely!');
      applyUpdated(data.data);
    } catch (err) {
      toast.error(errorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const cancel = async (booking) => {
    if (!window.confirm('Cancel this accepted meetup?')) return;
    setBusyId(booking.id);
    try {
      const { data } = await bookingApi.cancel(booking.id, 'Cancelled by companion');
      toast.success(data.message);
      applyUpdated(data.data);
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
          <h1 className="font-display text-2xl font-extrabold text-navy-800">Booking requests</h1>
          <p className="mt-1 text-sm text-navy-500">
            You decide who you meet. Accept, decline or cancel — nothing is ever auto-confirmed.
          </p>
        </div>
        <button type="button" onClick={() => load()} className="btn-outline btn-sm">
          <FiRefreshCw className="h-4 w-4" /> Refresh
        </button>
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
            <BookingCard
              key={b.id}
              booking={b}
              busy={busyId === b.id}
              onAccept={(booking) => openDialog(booking, 'accept')}
              onReject={(booking) => openDialog(booking, 'reject')}
              onComplete={complete}
              onCancel={cancel}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={FiClock}
          title={tab === 'pending' ? 'No pending requests' : 'Nothing in this tab'}
          description="New meetup requests from members will appear here. You can reply with a short note."
        />
      )}

      <Modal
        open={Boolean(dialog)}
        onClose={() => setDialog(null)}
        title={dialog?.action === 'accept' ? 'Accept this request' : 'Decline this request'}
        description={
          dialog
            ? `${dialog.booking.user?.name} · ${dialog.booking.activity} · ${dialog.booking.date} at ${dialog.booking.time}`
            : ''
        }
      >
        <div className="space-y-4">
          <div>
            <label className="label" htmlFor="response-note">
              Add a note (optional)
            </label>
            <textarea
              id="response-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder={
                dialog?.action === 'accept'
                  ? 'Looking forward to it! Let us meet at the entrance at 6.'
                  : 'Sorry, I am not available that evening.'
              }
              className="input resize-y"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setDialog(null)} className="btn-outline">
              Back
            </button>
            <button
              type="button"
              onClick={confirm}
              disabled={busyId === dialog?.booking?.id}
              className={dialog?.action === 'accept' ? 'btn-primary' : 'btn-danger'}
            >
              {dialog?.action === 'accept' ? <FiCheck className="h-4 w-4" /> : <FiX className="h-4 w-4" />}
              {busyId === dialog?.booking?.id
                ? 'Saving…'
                : dialog?.action === 'accept'
                  ? 'Accept request'
                  : 'Decline request'}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
