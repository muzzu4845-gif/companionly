import { NavLink, Outlet } from 'react-router-dom';
import { FiActivity, FiCalendar, FiFlag, FiGrid, FiShield, FiUsers } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext.jsx';

const ITEMS = [
  { to: '/admin', label: 'Overview', icon: FiGrid, end: true },
  { to: '/admin/users', label: 'Users', icon: FiUsers },
  { to: '/admin/reports', label: 'Reports', icon: FiFlag },
  { to: '/admin/bookings', label: 'Bookings', icon: FiCalendar },
];

export default function AdminLayout() {
  const { user } = useAuth();

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition ${
      isActive ? 'bg-brand-500 text-white shadow-glow' : 'text-navy-600 hover:bg-brand-50 hover:text-brand-600'
    }`;

  return (
    <div className="container-page py-8 lg:py-12">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="chip">
            <FiShield className="h-3 w-3" /> Admin
          </span>
          <h1 className="mt-3 font-display text-3xl font-extrabold text-navy-800">Platform control centre</h1>
          <p className="mt-1 text-sm text-navy-500">
            Signed in as {user.name} · moderation, verification and analytics
          </p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
          <FiActivity className="h-3.5 w-3.5" /> Systems operational
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-[230px_1fr]">
        <nav className="no-scrollbar -mx-1 flex w-full min-w-0 gap-1.5 overflow-x-auto px-1 pb-1 lg:block lg:space-y-1 lg:overflow-visible">
          {ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} className={linkClass}>
              <Icon className="h-4 w-4 shrink-0" />
              <span className="whitespace-nowrap">{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
