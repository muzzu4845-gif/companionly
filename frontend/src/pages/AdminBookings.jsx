import { useEffect, useRef, useState } from 'react';
import { FiCalendar } from 'react-icons/fi';
import { StatusBadge } from '../components/Badges.jsx';
import EmptyState from '../components/EmptyState.jsx';
import Pagination from '../components/Pagination.jsx';
import { ListSkeleton } from '../components/Skeleton.jsx';
import { adminApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { formatDate, formatTime } from '../utils/constants.js';
import { useDocumentTitle } from '../hooks/index.js';

const STATUSES = ['', 'pending', 'accepted', 'completed', 'rejected', 'cancelled'];

export default function AdminBookings() {
  useDocumentTitle('All bookings');
  const toast = useToast();
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const requestRef = useRef(0);

  useEffect(() => {
    const req = ++requestRef.current;
    setLoading(true);
    adminApi
      .bookings({ ...(status ? { status } : {}), page, limit: 20 })
      .then(({ data }) => {
        if (req !== requestRef.current) return;
        setRows(data.data);
        if (data.pagination) setPagination(data.pagination);
      })
      .catch((err) => {
        if (req === requestRef.current) toast.error(errorMessage(err));
      })
      .finally(() => {
        if (req === requestRef.current) setLoading(false);
      });
  }, [status, page, toast]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-navy-800">Bookings</h1>
        <p className="mt-1 text-sm text-navy-500">Every meetup request across the platform.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {STATUSES.map((s) => (
          <button
            key={s || 'all'}
            type="button"
            onClick={() => {
              setStatus(s);
              setPage(1);
            }}
            className={`rounded-full px-4 py-2 text-xs font-semibold capitalize transition ${
              status === s ? 'bg-navy-800 text-white' : 'bg-white text-navy-600 hover:bg-brand-50'
            }`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {loading ? (
        <ListSkeleton rows={5} />
      ) : rows.length ? (
        <>
          <div className="card overflow-hidden">
            <div className="hidden grid-cols-[1.4fr_1fr_1fr_0.8fr_auto] gap-4 border-b border-navy-800/5 px-5 py-3 text-[11px] font-bold uppercase tracking-wide text-navy-400 lg:grid">
              <span>Members</span>
              <span>Activity</span>
              <span>When & where</span>
              <span>Status</span>
              <span className="text-right">Created</span>
            </div>
            <ul className="divide-y divide-navy-800/5">
              {rows.map((b) => (
                <li key={b.id} className="grid gap-2 px-5 py-4 lg:grid-cols-[1.4fr_1fr_1fr_0.8fr_auto] lg:items-center lg:gap-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-navy-800">
                      {b.user?.name} <span className="text-navy-400">→</span> {b.companion?.name}
                    </p>
                    <p className="truncate text-[11px] text-navy-500">
                      {b.user?.email} · {b.companion?.email}
                    </p>
                  </div>
                  <p className="text-xs font-medium text-navy-600">{b.activity}</p>
                  <p className="text-xs text-navy-500">
                    {formatDate(`${b.date}T00:00:00`)} · {formatTime(b.time)}
                    <span className="block truncate text-[11px] text-navy-400">{b.location}</span>
                  </p>
                  <StatusBadge status={b.status} />
                  <p className="text-[11px] text-navy-400 lg:text-right">{formatDate(b.createdAt, { weekday: undefined })}</p>
                </li>
              ))}
            </ul>
          </div>
          <Pagination page={pagination.page} pages={pagination.pages} onChange={setPage} />
        </>
      ) : (
        <EmptyState
          icon={FiCalendar}
          title="No bookings in this view"
          description="Try a different status filter."
          action={
            <button
              type="button"
              onClick={() => {
                setStatus('');
                setPage(1);
              }}
              className="btn-primary btn-sm"
            >
              Show all bookings
            </button>
          }
        />
      )}
    </div>
  );
}
