import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FiChevronDown,
  FiHeart,
  FiLayout,
  FiLogOut,
  FiMenu,
  FiMessageCircle,
  FiSettings,
  FiShield,
  FiUser,
  FiX,
} from 'react-icons/fi';
import Logo from './Logo.jsx';
import Avatar from './Avatar.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const navLinkClass = ({ isActive }) => `nav-link ${isActive ? 'nav-link-active' : ''}`;

export default function Navbar() {
  const { user, logout, isAdmin, isCompanion } = useAuth();
  const { unread } = useSocket();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setOpen(false);
    setMenuOpen(false);
  }, [location.pathname, location.hash]);

  useEffect(() => {
    if (!open) return undefined;
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previous;
    };
  }, [open]);

  const handleLogout = async () => {
    await logout();
    toast.success('You have been logged out.');
    navigate('/');
  };

  return (
    <header
      className={`safe-top sticky top-0 z-50 transition-all duration-300 ${
        scrolled || open
          ? 'border-b border-navy-800/5 bg-white/95 shadow-soft backdrop-blur-xl'
          : 'bg-white/70 backdrop-blur-md lg:bg-transparent'
      }`}
    >
      <div className="container-page flex h-[68px] items-center justify-between gap-3 sm:h-20">
        <Logo className="shrink-0" />

        <nav className="hidden items-center gap-1 lg:flex">
          <NavLink to="/" className={navLinkClass} end>
            Home
          </NavLink>
          <NavLink to="/explore" className={navLinkClass}>
            Explore
          </NavLink>
          <a href="/#how-it-works" className="nav-link">
            How it works
          </a>
          <a href="/#safety" className="nav-link">
            Safety
          </a>
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          {user ? (
            <Link
              to="/dashboard/messages"
              className="relative grid h-11 w-11 place-items-center rounded-full text-navy-700 transition hover:bg-brand-50 hover:text-brand-600 sm:hidden"
              aria-label="Messages"
            >
              <FiMessageCircle className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent-500 px-1 text-[9px] font-bold text-white">
                  {unread > 9 ? '9+' : unread}
                </span>
              )}
            </Link>
          ) : null}

          {user ? (
            <>
              <Link
                to="/dashboard/messages"
                className="relative hidden h-11 w-11 place-items-center rounded-full text-navy-700 transition hover:bg-brand-50 hover:text-brand-600 sm:grid"
                aria-label="Messages"
              >
                <FiMessageCircle className="h-5 w-5" />
                {unread > 0 && (
                  <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-accent-500 px-1 text-[9px] font-bold text-white">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((v) => !v)}
                  className="flex min-h-[44px] items-center gap-2 rounded-full border border-navy-800/10 bg-white/90 py-1 pl-1 pr-2.5 transition hover:border-brand-300"
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                >
                  <Avatar src={user.profileImage} name={user.name} size="xs" />
                  <span className="hidden max-w-[7rem] truncate text-sm font-semibold text-navy-800 md:block">
                    {user.name.split(' ')[0]}
                  </span>
                  <FiChevronDown className={`h-4 w-4 text-navy-500 transition ${menuOpen ? 'rotate-180' : ''}`} />
                </button>

                <AnimatePresence>
                  {menuOpen && (
                    <>
                      <button
                        type="button"
                        className="fixed inset-0 z-10 cursor-default"
                        aria-label="Close menu"
                        onClick={() => setMenuOpen(false)}
                      />
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.97 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 6, scale: 0.97 }}
                        className="absolute right-0 z-20 mt-2 w-[min(16rem,calc(100vw-2rem))] overflow-hidden rounded-3xl border border-navy-800/5 bg-white p-2 shadow-card"
                        role="menu"
                      >
                        <div className="px-3 py-2">
                          <p className="truncate text-sm font-bold text-navy-800">{user.name}</p>
                          <p className="truncate text-xs text-navy-500">{user.email}</p>
                          <span className="chip mt-2 capitalize">
                            {user.role === 'companion' ? 'Companion' : user.role === 'admin' ? 'Administrator' : 'Member'}
                          </span>
                        </div>
                        <div className="my-1 h-px bg-navy-800/5" />
                        {isAdmin ? (
                          <Link to="/admin" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm font-medium text-navy-700 hover:bg-brand-50 hover:text-brand-600">
                            <FiShield className="h-4 w-4" /> Admin panel
                          </Link>
                        ) : (
                          <>
                            <Link to="/dashboard" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm font-medium text-navy-700 hover:bg-brand-50 hover:text-brand-600">
                              <FiLayout className="h-4 w-4" /> Dashboard
                            </Link>
                            <Link to="/dashboard/profile" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm font-medium text-navy-700 hover:bg-brand-50 hover:text-brand-600">
                              <FiUser className="h-4 w-4" /> My profile
                            </Link>
                            {!isCompanion && (
                              <Link to="/dashboard/favorites" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm font-medium text-navy-700 hover:bg-brand-50 hover:text-brand-600">
                                <FiHeart className="h-4 w-4" /> Favorites
                              </Link>
                            )}
                            <Link to="/dashboard/settings" className="flex items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm font-medium text-navy-700 hover:bg-brand-50 hover:text-brand-600">
                              <FiSettings className="h-4 w-4" /> Settings
                            </Link>
                          </>
                        )}
                        <div className="my-1 h-px bg-navy-800/5" />
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2.5 rounded-2xl px-3 py-2.5 text-sm font-medium text-rose-600 hover:bg-rose-50"
                        >
                          <FiLogOut className="h-4 w-4" /> Log out
                        </button>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            </>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link to="/login" className="btn-ghost">
                Log in
              </Link>
              <Link to="/register" className="btn-primary">
                Create account
              </Link>
            </div>
          )}

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="grid h-11 w-11 place-items-center rounded-full text-navy-800 transition hover:bg-brand-50 lg:hidden"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            aria-expanded={open}
            aria-controls="mobile-nav"
          >
            {open ? <FiX className="h-6 w-6" /> : <FiMenu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            id="mobile-nav"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-t border-navy-800/5 bg-white shadow-soft lg:hidden"
          >
            <div className="container-page space-y-1 py-4">
              <NavLink to="/" className={({ isActive }) => `nav-link block w-full justify-start ${isActive ? 'nav-link-active' : ''}`} end>
                Home
              </NavLink>
              <NavLink to="/explore" className={({ isActive }) => `nav-link block w-full justify-start ${isActive ? 'nav-link-active' : ''}`}>
                Explore
              </NavLink>
              <a href="/#how-it-works" className="nav-link block w-full justify-start">
                How it works
              </a>
              <a href="/#safety" className="nav-link block w-full justify-start">
                Safety
              </a>
              {user ? (
                <div className="grid gap-2 pt-3">
                  <Link to={isAdmin ? '/admin' : '/dashboard'} className="btn-primary w-full">
                    {isAdmin ? 'Admin panel' : 'Go to dashboard'}
                  </Link>
                  <button type="button" onClick={handleLogout} className="btn-outline w-full text-rose-600 hover:border-rose-200 hover:text-rose-600">
                    Log out
                  </button>
                </div>
              ) : (
                <div className="grid gap-2 pt-3">
                  <Link to="/login" className="btn-outline w-full">
                    Log in
                  </Link>
                  <Link to="/register" className="btn-primary w-full">
                    Create account
                  </Link>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
