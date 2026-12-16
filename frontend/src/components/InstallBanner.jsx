import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { FiDownload, FiX } from 'react-icons/fi';
import { isStandalone, promptInstall, subscribeInstall } from '../utils/pwa.js';

const DISMISS_KEY = 'companionly_install_dismissed';

export default function InstallBanner() {
  const { pathname } = useLocation();
  const [available, setAvailable] = useState(false);
  const [dismissed, setDismissed] = useState(() => {
    try {
      return sessionStorage.getItem(DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => subscribeInstall((prompt) => setAvailable(Boolean(prompt))), []);

  if (!available || dismissed || isStandalone()) return null;
  if (!['/', '/explore'].includes(pathname)) return null;

  const dismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem(DISMISS_KEY, '1');
    } catch {
      setDismissed(true);
    }
  };

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(86px+env(safe-area-inset-bottom))] z-40 px-4">
      <div className="pointer-events-auto mx-auto flex max-w-md items-center gap-3 rounded-3xl border border-navy-800/10 bg-white p-3 pr-2 shadow-card">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-gradient text-white">
          <FiDownload className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-bold text-navy-900">Install Companionly app</p>
          <p className="truncate text-xs text-navy-500">Faster, full-screen, on your home screen.</p>
        </div>
        <button
          type="button"
          onClick={() => promptInstall()}
          className="btn-primary btn-sm min-h-[40px] shrink-0 px-4"
        >
          Install
        </button>
        <button
          type="button"
          onClick={dismiss}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full text-navy-500 hover:bg-mist"
          aria-label="Dismiss install banner"
        >
          <FiX className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
