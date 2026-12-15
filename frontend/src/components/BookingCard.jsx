import { Link } from 'react-router-dom';
import { FiCalendar, FiClock, FiMapPin, FiMessageCircle } from 'react-icons/fi';
import Avatar from './Avatar.jsx';
import { StatusBadge } from './Badges.jsx';
import { ACTIVITY_ICONS, formatDate, formatTime } from '../utils/constants.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function BookingCard({ booking, onAccept, onReject, onCancel, onComplete, busy, showActions = true }) {
  const { user } = useAuth();
  const isCompanion = String(booking.companion?.id) === String(user?.id);
  const partner = isCompanion ? booking.user : booking.companion;
  const canAccept = isCompanion && booking.status === 'pending';
  const canCancel = booking.status === 'pending' || booking.status === 'accepted';
  const canComplete = isCompanion && booking.status === 'accepted';

  return (
    <article className="card p-4 sm:p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
        <Avatar src={partner?.profileImage} name={partner?.name} size="md" online={partner?.isOnline} />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Link to={`/profiles/${partner?.id}`} className="truncate font-display text-base font-bold text-navy-800 hover:text-brand-600">
              {partner?.name || 'Member'}
            </Link>
            <StatusBadge status={booking.status} />
            <span className="chip-neutral">{ACTIVITY_ICONS[booking.activity] || '✨'} {booking.activity}</span>
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-medium text-navy-500">
            <span className="inline-flex items-center gap-1.5">
              <FiCalendar className="h-3.5 w-3.5" /> {formatDate(`${booking.date}T00:00:00`)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FiClock className="h-3.5 w-3.5" /> {formatTime(booking.time)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FiMapPin className="h-3.5 w-3.5" /> {booking.location}
            </span>
          </div>

          {booking.message && (
            <p className="mt-3 rounded-2xl bg-mist px-3.5 py-2.5 text-xs leading-relaxed text-navy-600">
              “{booking.message}”
            </p>
          )}
          {booking.responseMessage && (
            <p className="mt-2 rounded-2xl bg-brand-50 px-3.5 py-2.5 text-xs leading-relaxed text-brand-700">
              Response: {booking.responseMessage}
            </p>
          )}
        </div>

        {showActions && (
          <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
            {canAccept && (onAccept || onReject) && (
              <>
                {onAccept && (
                  <button type="button" onClick={() => onAccept(booking)} disabled={busy} className="btn-primary btn-sm">
                    Accept
                  </button>
                )}
                {onReject && (
                  <button type="button" onClick={() => onReject(booking)} disabled={busy} className="btn-outline btn-sm">
                    Decline
                  </button>
                )}
              </>
            )}
            {canComplete && onComplete && (
              <button type="button" onClick={() => onComplete(booking)} disabled={busy} className="btn-secondary btn-sm">
                Mark completed
              </button>
            )}
            {canCancel && onCancel && (
              <button
                type="button"
                onClick={() => onCancel(booking)}
                disabled={busy}
                className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
              >
                Cancel
              </button>
            )}
            {(booking.status === 'accepted' || booking.status === 'pending') && (
              <Link
                to={`/dashboard/messages/${partner?.id}`}
                className="btn-outline btn-sm"
                aria-label="Open conversation"
              >
                <FiMessageCircle className="h-4 w-4" /> Message
              </Link>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
