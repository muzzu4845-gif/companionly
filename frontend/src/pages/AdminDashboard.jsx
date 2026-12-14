import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FiAlertTriangle,
  FiCalendar,
  FiCheckCircle,
  FiClock,
  FiFlag,
  FiMapPin,
  FiShield,
  FiUsers,
} from 'react-icons/fi';
import StatCard from '../components/StatCard.jsx';
import Avatar from '../components/Avatar.jsx';
import { StatusBadge } from '../components/Badges.jsx';
import { ListSkeleton, SkeletonLine } from '../components/Skeleton.jsx';
import EmptyState from '../components/EmptyState.jsx';
import { adminApi } from '../services/endpoints.js';
import { errorMessage } from '../services/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { timeAgo } from '../utils/constants.js';
import { useDocumentTitle } from '../hooks/index.js';

function BarChart({ title, data = [], tone = 'brand' }) {
  const max = Math.max(...data.map((d) => d.count), 1);
  return (
    <div className="card p-6">
      <h3 className="font-display text-sm font-bold text-navy-800">{title}</h3>
      <div className="mt-5 flex items-end gap-3" style={{ height: 170 }}>
        {data.map((d) => (
          <div key={d.label} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className="text-[11px] font-semibold text-navy-500">{d.count}</span>
            <div
              className={`w-full rounded-t-xl transition-all duration-700 ${
                tone === 'brand' ? 'bg-brand-gradient' : 'bg-gradient-to-t from-accent-500 to-accent-400'
              }`}
              style={{ height: Math.max((d.count / max) * 125, 5) }}
              title={`${d.label}: ${d.count}`}
            />
            <span className="text-[11px] text-navy-400">{d.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function AdminDashboard() {
  useDocumentTitle('Admin dashboard');
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi
      .dashboard()
      .then(({ data: res }) => setData(res.data))
      .catch((err) => toast.error(errorMessage(err)))
      .finally(() => setLoading(false));
  }, [toast]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="card p-5">
              <SkeletonLine className="h-3 w-1/3" />
              <SkeletonLine className="mt-3 h-8 w-1/2" />
            </div>
          ))}
        </div>
        <ListSkeleton rows={3} />
      </div>
    );
  }

  if (!data) return <EmptyState title="Dashboard unavailable" description="Could not load platform analytics." />;

  const { stats } = data;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={FiUsers} label="Total users" value={stats.totalUsers} hint={`${stats.maleUsers} male · ${stats.femaleUsers} female`} />
        <StatCard icon={FiShield} label="Companions" value={stats.companions} hint={`${stats.verifiedCompanions} verified`} tone="pink" />
        <StatCard icon={FiCalendar} label="Bookings" value={stats.totalBookings} hint={`${stats.pendingBookings} awaiting reply`} tone="navy" />
        <StatCard icon={FiFlag} label="Open reports" value={stats.openReports} hint={`${stats.suspended} suspended accounts`} tone="rose" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={FiClock} label="Pending reviews" value={stats.pendingVerifications} hint="Companion verification" tone="amber" />
        <StatCard icon={FiCheckCircle} label="Accepted meetups" value={stats.acceptedBookings} tone="green" hint="Confirmed plans" />
        <StatCard icon={FiCheckCircle} label="Completed" value={stats.completedBookings} tone="brand" hint="Meetups completed" />
        <StatCard icon={FiUsers} label="Messages" value={stats.totalMessages} tone="navy" hint="Total sent" />
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <BarChart title="New signups (last 6 months)" data={data.signups} />
        <BarChart title="Bookings created (last 6 months)" data={data.bookingsTrend} tone="pink" />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-navy-800/5 px-5 py-4">
            <h3 className="font-display text-sm font-bold text-navy-800">Newest accounts</h3>
            <Link to="/admin/users" className="text-xs font-semibold text-brand-600 hover:underline">
              Manage users
            </Link>
          </div>
          <ul className="divide-y divide-navy-800/5">
            {data.recentUsers.map((u) => (
              <li key={u.id} className="flex items-center gap-3 px-5 py-3.5">
                <Avatar src={u.profileImage} name={u.name} size="sm" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-navy-800">{u.name}</p>
                  <p className="truncate text-xs text-navy-500">
                    {u.role === 'companion' ? 'Companion' : 'Member'} · {u.location?.city || 'No city'} · {timeAgo(u.createdAt)}
                  </p>
                </div>
                {u.isVerified && (
                  <span className="hidden shrink-0 rounded-full bg-emerald-50 px-2 py-1 text-[10px] font-bold text-emerald-700 sm:inline">
                    Verified
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-navy-800">Reports to review</h3>
              <Link to="/admin/reports" className="text-xs font-semibold text-brand-600 hover:underline">
                View all
              </Link>
            </div>
            {data.recentReports.length ? (
              <ul className="mt-3 space-y-2.5">
                {data.recentReports.map((r) => (
                  <li key={r.id} className="rounded-2xl bg-mist p-3">
                    <p className="flex items-center gap-2 text-xs font-semibold text-navy-800">
                      <FiAlertTriangle className="h-3.5 w-3.5 text-amber-500" /> {r.reason}
                    </p>
                    <p className="mt-1 text-[11px] text-navy-500">
                      {r.reporter} reported {r.reported} · {timeAgo(r.createdAt)}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-xs text-navy-400">No pending reports. Nice work!</p>
            )}
          </div>

          <div className="card p-5">
            <h3 className="inline-flex items-center gap-2 font-display text-sm font-bold text-navy-800">
              <FiMapPin className="h-4 w-4 text-brand-500" /> Top cities
            </h3>
            <ul className="mt-3 space-y-2">
              {data.topCities.map((c) => (
                <li key={c.city} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-navy-700">{c.city}</span>
                  <span className="rounded-full bg-brand-50 px-2 py-0.5 font-semibold text-brand-600">{c.count}</span>
                </li>
              ))}
              {!data.topCities.length && <li className="text-xs text-navy-400">No city data yet.</li>}
            </ul>
          </div>
        </div>
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h3 className="font-display text-sm font-bold text-navy-800">Community health</h3>
          <p className="mt-1 text-xs text-navy-500">
            {stats.verifiedCompanions} of {stats.companions} companions verified · {stats.pendingVerifications} awaiting review
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/users?role=companion&verified=false" className="btn-outline btn-sm">
            Review verifications
          </Link>
          <Link to="/admin/reports" className="btn-primary btn-sm">
            Handle reports
          </Link>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-navy-800/5 px-5 py-4">
          <h3 className="font-display text-sm font-bold text-navy-800">Recent bookings</h3>
          <Link to="/admin/bookings" className="text-xs font-semibold text-brand-600 hover:underline">
            View all
          </Link>
        </div>
        <RecentBookings />
      </div>
    </div>
  );
}

function RecentBookings() {
  const [rows, setRows] = useState([]);
  useEffect(() => {
    adminApi.bookings().then(({ data }) => setRows(data.data.slice(0, 5))).catch(() => {});
  }, []);

  if (!rows.length) return <p className="px-5 py-6 text-xs text-navy-400">No bookings yet.</p>;

  return (
    <ul className="divide-y divide-navy-800/5">
      {rows.map((b) => (
        <li key={b.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-navy-800">
              {b.user?.name} → {b.companion?.name}
            </p>
            <p className="truncate text-xs text-navy-500">
              {b.activity} · {b.date} at {b.time}
            </p>
          </div>
          <StatusBadge status={b.status} />
        </li>
      ))}
    </ul>
  );
}
