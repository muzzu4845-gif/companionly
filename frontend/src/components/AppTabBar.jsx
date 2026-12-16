import { Link, useLocation } from 'react-router-dom';
import { FiCompass, FiHeart, FiHome, FiMessageCircle, FiUser } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';

const HIDDEN_ON = ['/login', '/register', '/forgot-password', '/reset-password', '/verify-email'];

export default function AppTabBar() {
  const { pathname } = useLocation();
  const { user, isAdmin, isCompanion } = useAuth();
  const { unread } = useSocket();

  if (HIDDEN_ON.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;

  const likesTo = user ? (isCompanion ? '/dashboard/received' : '/dashboard/connections') : '/register';
  const meTo = user ? (isAdmin ? '/admin' : '/dashboard') : '/login';

  const activityTabs = [
    {
      label: 'Discover',
      to: '/explore',
      icon: FiCompass,
      active: pathname.startsWith('/explore') || pathname.startsWith('/profiles'),
    },
    {
      label: 'Likes',
      to: likesTo,
      icon: FiHeart,
      active: pathname.startsWith('/dashboard/received') || pathname.startsWith('/dashboard/connections'),
    },
    {
      label: 'Messages',
      to: '/dashboard/messages',
      icon: FiMessageCircle,
      active: pathname.startsWith('/dashboard/messages'),
      badge: unread,
    },
    {
      label: 'Profile',
      to: meTo,
      icon: FiUser,
      active:
        pathname === meTo ||
        (pathname.startsWith('/dashboard') &&
          !pathname.startsWith('/dashboard/messages') &&
          !pathname.startsWith('/dashboard/received') &&
          !pathname.startsWith('/dashboard/connections')) ||
        pathname.startsWith('/admin'),
    },
  ];

  const tabs = user
    ? activityTabs
    : [
        { label: 'Home', to: '/', icon: FiHome, active: pathname === '/' },
        ...activityTabs.slice(0, 3),
        { ...activityTabs[3], label: 'Me' },
      ];

  return (
    <nav
      aria-label="Primary app navigation"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 px-3 pb-[max(0.65rem,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-0.5 rounded-[1.9rem] border border-navy-800/10 bg-white/95 px-2 py-1.5 shadow-card backdrop-blur-xl">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          return (
            <Link
              key={tab.label}
              to={tab.to}
              className={`relative flex min-h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-3xl px-1 py-1 text-[10px] font-semibold transition ${
                tab.active ? 'text-brand-700' : 'text-navy-500 hover:text-navy-800'
              }`}
              aria-current={tab.active ? 'page' : undefined}
            >
              <span
                className={`relative grid h-8 w-11 place-items-center rounded-full transition ${
                  tab.active ? 'bg-brand-600 text-white shadow-glow' : 'bg-transparent'
                }`}
              >
                <Icon className="h-[19px] w-[19px]" />
                {tab.badge > 0 && (
                  <span className="absolute -right-0.5 -top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent-500 px-1 text-[9px] font-bold text-white ring-2 ring-white">
                    {tab.badge > 9 ? '9+' : tab.badge}
                  </span>
                )}
              </span>
              <span className="leading-none">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
