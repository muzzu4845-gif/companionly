import { Outlet, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import AppTabBar from './AppTabBar.jsx';
import InstallBanner from './InstallBanner.jsx';

export function ScrollToHash() {
  const { hash, pathname } = useLocation();

  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.replace('#', ''));
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
        return;
      }
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [hash, pathname]);

  return null;
}

export default function Layout() {
  return (
    <div className="app-dock-space flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <div className="hidden sm:block">
        <Footer />
      </div>
      <InstallBanner />
      <AppTabBar />
    </div>
  );
}
