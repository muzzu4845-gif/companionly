import { Link, NavLink, Outlet } from 'react-router-dom';
import {
  FiCalendar,
  FiCheckSquare,
  FiClock,
  FiGrid,
  FiHeart,
  FiMail,
  FiMessageCircle,
  FiSettings,
  FiShield,
  FiUser,
  FiUsers,
} from 'react-icons/fi';
import Avatar from './Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { authApi } from '../services/endpoints.js';
import { useToast } from '../context/ToastContext.jsx';
import { useState } from 'react';

const MEMBER_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: FiGrid, end: true },
  { to: '/dashboard/profile', label: 'My profile', icon: FiUser },
  { to: '/dashboard/bookings', label: 'My bookings', icon: FiCalendar },
  { to: '/dashboard/messages', label: 'Messages', icon: FiMessageCircle, badge: true },
  { to: '/dashboard/favorites', label: 'Favorites', icon: FiHeart },
  { to: '/dashboard/settings', label: 'Settings', icon: FiSettings },
];

const COMPANION_ITEMS = [
  { to: '/dashboard', label: 'Overview', icon: FiGrid, end: true },
  { to: '/dashboard/profile', label: 'My profile', icon: FiUser },
  { to: '/dashboard/received', label: 'Booking requests', icon: FiCheckSquare },
  { to: '/dashboard/connections', label: 'Connections', icon: FiUsers },
  { to: '/dashboard/upcoming', label: 'Upcoming meetups', icon: FiClock },
  { to: '/dashboard/messages', label: 'Messages', icon: FiMessageCircle, badge: true },
  { to: '/dashboard/settings', label: 'Settings', icon: FiSettings },
];

export default function DashboardLayout() {
  const { user, isCompanion } = useAuth();
  const { unread } = useSocket();
  const toast = useToast();
  const [sending, setSending] = useState(false);
  const items = isCompanion ? COMPANION_ITEMS : MEMBER_ITEMS;

  const resend = async () => {
    setSending(true);
    try {
      const { data } = await authApi.resendVerification();
      toast.success(data.devCode ? `A new code was sent. Dev code: ${data.devCode}` : data.message);
    } catch {
      toast.error('Could not resend the verification email.');
    } finally {
      setSending(false);
    }
  };

  const linkClass = ({ isActive }) =>
    `flex min-h-[44px] shrink-0 items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive
        ? 'bg-brand-500 text-white shadow-glow'
        : 'bg-white text-navy-600 ring-1 ring-inset ring-navy-800/5 hover:bg-brand-50 hover:text-brand-600 lg:bg-transparent lg:ring-0'
    }`;

  return (
    <div className="container-page py-6 sm:py-8 lg:py-12">
      <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-8">
        <aside className="min-w-0 lg:sticky lg:top-28 lg:self-start">
          <div className="card mb-4 p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <Avatar src={user.profileImage} name={user.name} size="md" online={user.isOnline} />
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-bold text-navy-800 sm:text-base">{user.name}</p>
                <p className="truncate text-xs text-navy-500">
                  {isCompanion ? 'Companion account' : 'Member account'}
                </p>
              </div>
            </div>
            {isCompanion && (
              <div className="mt-3 flex items-center justify-between gap-3 rounded-2xl bg-mist px-3 py-2.5">
                <span className="text-xs font-medium text-navy-500">Profile status</span>
                <span className={`text-xs font-bold ${user.isVerified ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {user.isVerified ? 'Verified' : user.verificationStatus === 'pending' ? 'In review' : 'Unverified'}
                </span>
              </div>
            )}
          </div>

          <nav
            aria-label="Dashboard navigation"
            className="no-scrollbar -mx-4 flex min-w-0 gap-2 overflow-x-auto px-4 pb-1 sm:-mx-1 sm:px-1 lg:mx-0 lg:block lg:space-y-1.5 lg:overflow-visible lg:px-0"
          >
            {items.map(({ to, label, icon: Icon, end, badge }) => (
              <NavLink key={to} to={to} end={end} className={linkClass}>
                <Icon className="h-4 w-4 shrink-0" />
                <span className="whitespace-nowrap">{label}</span>
                {badge && unread > 0 && (
                  <span className="ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-accent-500 px-1 text-[10px] font-bold text-white">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="mt-4 hidden rounded-3xl bg-navy-gradient p-5 text-white lg:block">
            <FiShield className="h-5 w-5 text-accent-400" />
            <p className="mt-2 text-sm font-bold">Meet safely</p>
            <p className="mt-1 text-xs leading-relaxed text-white/65">
              Always meet in public places and tell a friend where you are going. Never share financial details.
            </p>
            <Link to="/#safety" className="mt-3 inline-block text-xs font-semibold text-white/90 underline-offset-4 hover:underline">
              <Link to="/#safety" className="mt-3 inline-block text-xs font-semibold text-white/90 underline-offset-4 hover:underline">
                Read safety guidelines →
              </Link>
            </Link>
          </div>
        </aside>

        <div className="min-w-0">
          {!user.emailVerified && (
            <div className="mb-6 flex flex-col gap-3 rounded-3xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-amber-100 text-amber-700">
                  <FiMail className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-bold text-amber-900">Verify your email address</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-amber-800/80">
                    Sending requests and messages requires a verified email. Check your inbox for the 6-digit code.
                  </p>
                </div>
              </div>
              <div className="flex w-full shrink-0 gap-2 sm:w-auto">
                <Link to="/verify-email" className="btn-sm flex-1 bg-amber-600 text-center text-white hover:bg-amber-700 sm:flex-none">
                  Verify now
                </Link>
                <button type="button" onClick={resend} disabled={sending} className="btn-sm flex-1 bg-white text-amber-800 ring-1 ring-amber-200 sm:flex-none">
                  {sending ? 'Sending…' : 'Resend'}
                </button>
              </div>
            </div>
          )}
          <Outlet />
        </div>
      </div>
    </div>
  );
}
